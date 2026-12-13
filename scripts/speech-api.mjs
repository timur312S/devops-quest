import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';

const MAX_AUDIO = 120 * 16000 * 2 + 65536;
const MAX_TEXT = 8000;
const loopback = (host) => ['127.0.0.1', '::1', 'localhost', '::ffff:127.0.0.1'].includes(host);
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new ApiError(status, message);
};
function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}
async function body(req, limit) {
  if (Number(req.headers['content-length']) > limit) {
    req.resume();
    fail(413, 'Request is too large.');
  }
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    const cleanup = () => {
      req.off('data', onData);
      req.off('end', onEnd);
      req.off('error', onError);
      req.off('aborted', onAborted);
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const onAborted = () => onError(new ApiError(400, 'Request was interrupted.'));
    const onData = (chunk) => {
      size += chunk.length;
      if (size > limit) {
        cleanup();
        req.resume();
        reject(new ApiError(413, 'Request is too large.'));
      } else chunks.push(chunk);
    };
    const onEnd = () => {
      cleanup();
      resolveBody(Buffer.concat(chunks));
    };
    req.on('data', onData);
    req.once('end', onEnd);
    req.once('error', onError);
    req.once('aborted', onAborted);
  });
}
function validateWav(wav) {
  if (
    wav.length < 44 ||
    wav.toString('ascii', 0, 4) !== 'RIFF' ||
    wav.toString('ascii', 8, 12) !== 'WAVE' ||
    wav.readUInt32LE(4) + 8 !== wav.length
  )
    fail(400, 'Expected a complete PCM16 mono 16 kHz WAV file.');
  let format = false,
    data = false;
  for (let offset = 12; offset < wav.length;) {
    if (offset + 8 > wav.length) fail(400, 'Truncated WAV chunk.');
    const id = wav.toString('ascii', offset, offset + 4),
      size = wav.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + size > wav.length) fail(400, 'Truncated WAV data.');
    if (id === 'fmt ') {
      if (
        format ||
        size < 16 ||
        wav.readUInt16LE(start) !== 1 ||
        wav.readUInt16LE(start + 2) !== 1 ||
        wav.readUInt32LE(start + 4) !== 16000 ||
        wav.readUInt32LE(start + 8) !== 32000 ||
        wav.readUInt16LE(start + 12) !== 2 ||
        wav.readUInt16LE(start + 14) !== 16
      )
        fail(400, 'WAV must use PCM16, mono, 16 kHz.');
      format = true;
    }
    if (id === 'data') {
      if (data || !size || size % 2) fail(400, 'WAV audio data is invalid.');
      if (size > 120 * 32000) fail(413, 'Audio must be no longer than 120 seconds.');
      data = true;
    }
    offset = start + size + (size % 2);
    if (offset > wav.length) fail(400, 'Truncated WAV padding.');
  }
  if (!format || !data) fail(400, 'WAV format or audio data is missing.');
}
// Explain only findings emitted by Harper; these mappings do not create findings.
const russianMessages = new Map([
  [
    'Incorrect indefinite article.',
    'Выберите артикль по первому звуку следующего слова: a перед согласным звуком, an перед гласным. Важен звук, а не буква.',
  ],
  [
    'Did you mean to repeat this word?',
    'Похоже, слово повторено подряд случайно. Если повтор не нужен по смыслу, оставьте одно слово.',
  ],
  [
    'This sentence does not start with a capital letter',
    'Обычно первое слово английского предложения начинается с заглавной буквы. Проверьте начало предложения.',
  ],
  [
    'Horizontal ellipsis must have 3 dots.',
    'В английском многоточие состоит из трёх точек. Проверьте число точек и нужен ли здесь этот знак.',
  ],
]);
function explainInRussian(message, category) {
  if (russianMessages.has(message)) return russianMessages.get(message);
  if (category === 'Spelling')
    return 'Возможно, слово написано с ошибкой. Сравните варианты замены; технический термин или имя могут быть написаны верно.';
  if (category === 'Capitalization')
    return 'Проверьте заглавные и строчные буквы: например, местоимение I и имена собственные пишутся с заглавной буквы. Учитывайте контекст подсказки.';
  if (category === 'Punctuation')
    return 'Проверьте знак препинания в указанном месте и сравните предложенный вариант с контекстом.';
  return 'Возможная ошибка в английской фразе. Сравните предложение с подсказкой и проверьте смысл.';
}

async function loadHarper() {
  const harper = await import('harper.js');
  const { binary } = await import('harper.js/binary');
  const linter = new harper.LocalLinter({ binary, dialect: harper.Dialect.American });
  await linter.setup();
  return { linter, removeKind: harper.SuggestionKind.Remove };
}
function runWhisper(binary, args, { timeoutMs, signal }) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(binary, args, { stdio: 'ignore', shell: false });
    let timedOut = false;
    const kill = () => child.kill('SIGKILL');
    const timer = setTimeout(() => {
      timedOut = true;
      kill();
    }, timeoutMs);
    signal.addEventListener('abort', kill, { once: true });
    if (signal.aborted) kill();
    child.once('error', reject);
    child.once('close', (code) => {
      clearTimeout(timer);
      signal.removeEventListener('abort', kill);
      if (timedOut)
        reject(new ApiError(504, 'Local transcription timed out. Try a shorter recording.'));
      else if (signal.aborted) reject(new ApiError(499, 'Request was cancelled.'));
      else if (code !== 0)
        reject(
          new ApiError(
            503,
            'Local transcription failed. Check the local model and whisper.cpp installation.',
          ),
        );
      else resolveRun();
    });
  });
}

// Dependency injection is confined to local module callers, never HTTP input.
export function createSpeechHandler(deps = {}) {
  const run = deps.runWhisper ?? runWhisper;
  const getHarper = deps.loadHarper ?? loadHarper;
  let harperPromise;
  let busy = false;
  const harper = () =>
    (harperPromise ??= getHarper().catch(() => {
      harperPromise = undefined;
      fail(503, 'Local grammar engine is unavailable. Run npm ci.');
    }));
  const paths = () => ({
    binary: resolve(process.env.WHISPER_CLI || '.cache/voice/whisper.cpp/build/bin/whisper-cli'),
    model: resolve(process.env.WHISPER_MODEL || '.cache/voice/models/ggml-base.en.bin'),
  });
  async function whisperReady() {
    const { binary, model } = paths();
    try {
      await access(binary, constants.X_OK);
      await access(model, constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }
  return async function handle(req, res, { host, port }) {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (!pathname.startsWith('/api/speech/')) return false;
    try {
      const authority = `${host.includes(':') && !host.startsWith('[') ? `[${host}]` : host}:${port}`;
      const origin = `http://${authority}`;
      if (
        !loopback(host) ||
        !loopback(req.socket.localAddress) ||
        !loopback(req.socket.remoteAddress) ||
        req.headers.host !== authority ||
        (req.headers.origin && req.headers.origin !== origin) ||
        (req.method === 'POST' && req.headers.origin !== origin) ||
        (req.headers['sec-fetch-site'] &&
          !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))
      )
        fail(403, 'Speech tools require the exact local app origin and a loopback listener.');
      const expected = pathname === '/api/speech/status' ? 'GET' : 'POST';
      if (!['/api/speech/status', '/api/speech/check', '/api/speech/transcribe'].includes(pathname))
        fail(404, 'Unknown speech endpoint.');
      if (req.method !== expected) {
        res.setHeader('Allow', expected);
        fail(405, 'Method not allowed.');
      }
      if (pathname.endsWith('/status')) {
        let grammarReady = true;
        try {
          await harper();
        } catch {
          grammarReady = false;
        }
        const transcriptionReady = await whisperReady();
        json(res, 200, {
          local: true,
          transcription: {
            engine: 'whisper.cpp',
            ready: transcriptionReady,
            ...(!transcriptionReady && {
              reason:
                'Install whisper.cpp and the local base.en model; see docs/speech-runtime.md.',
            }),
          },
          grammar: {
            engine: 'harper.js',
            ready: grammarReady,
            ...(!grammarReady && { reason: 'Run npm ci to install the local grammar engine.' }),
          },
          limits: { maxSeconds: 120, maxTextCharacters: MAX_TEXT },
          busy,
        });
      } else if (pathname.endsWith('/check')) {
        if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
          fail(415, 'Expected application/json.');
        let parsed;
        try {
          parsed = JSON.parse((await body(req, 40000)).toString('utf8'));
        } catch (error) {
          if (error instanceof ApiError) throw error;
          fail(400, 'Invalid JSON.');
        }
        if (typeof parsed?.text !== 'string' || !parsed.text.trim())
          fail(400, 'Provide non-empty English text.');
        if (parsed.text.length > MAX_TEXT)
          fail(413, 'Text must be no longer than 8000 characters.');
        const text = parsed.text;
        const { linter, removeKind } = await harper();
        const lints = await linter.lint(text);
        const suggestions = lints.map((lint) => {
          const span = lint.span();
          // harper.js 3.2 returns JavaScript UTF16 spans (verified against get_problem_text).
          const start = span.start,
            end = span.end;
          if (
            !Number.isInteger(start) ||
            !Number.isInteger(end) ||
            start < 0 ||
            end < start ||
            end > text.length ||
            text.slice(start, end) !== lint.get_problem_text()
          )
            throw new Error('Invalid lint span');
          const category = lint.lint_kind();
          const message = lint.message();
          const friendlyRU = explainInRussian(message, category);
          return {
            start,
            end,
            original: text.slice(start, end),
            replacements: lint
              .suggestions()
              .map((suggestion) =>
                suggestion.kind() === removeKind ? '' : suggestion.get_replacement_text(),
              ),
            message,
            category,
            friendlyRU,
          };
        });
        json(res, 200, {
          engine: 'harper.js',
          language: 'en-US',
          offsetEncoding: 'utf-16',
          suggestions,
        });
      } else {
        if (busy) fail(429, 'A local transcription is already running.');
        if (req.headers['content-type']?.split(';')[0].trim() !== 'audio/wav')
          fail(415, 'Expected audio/wav.');
        busy = true;
        let directory;
        const controller = new AbortController();
        const onClose = () => {
          if (!res.writableEnded) controller.abort();
        };
        res.once('close', onClose);
        try {
          const wav = await body(req, MAX_AUDIO);
          validateWav(wav);
          if (!(await whisperReady()))
            fail(503, 'Local whisper.cpp or base.en model is missing. See docs/speech-runtime.md.');
          directory = await mkdtemp(join(tmpdir(), 'devops-voice-'));
          const input = join(directory, 'input.wav'),
            output = join(directory, 'result');
          await writeFile(input, wav, { mode: 0o600 });
          const { binary, model } = paths();
          await run(
            binary,
            [
              '-m',
              model,
              '-f',
              input,
              '-l',
              'en',
              '-oj',
              '-of',
              output,
              ...(process.env.WHISPER_GPU === '1' ? [] : ['--no-gpu']),
              '-t',
              '2',
            ],
            {
              timeoutMs: deps.timeoutMs ?? 180000,
              signal: controller.signal,
            },
          );
          const result = JSON.parse(await readFile(`${output}.json`, 'utf8'));
          if (
            !Array.isArray(result.transcription) ||
            result.transcription.some((segment) => typeof segment.text !== 'string')
          )
            fail(503, 'Local whisper.cpp returned invalid transcription output.');
          json(res, 200, {
            text: result.transcription
              .map((segment) => segment.text)
              .join('')
              .trim(),
            engine: 'whisper.cpp',
            language: 'en',
          });
        } finally {
          res.off('close', onClose);
          if (directory) await rm(directory, { recursive: true, force: true });
          busy = false;
        }
      }
    } catch (error) {
      if (!res.destroyed && !res.writableEnded)
        json(res, error instanceof ApiError ? error.status : 503, {
          error:
            error instanceof ApiError
              ? error.message
              : 'Local speech tool failed. Check the local installation.',
        });
    }
    return true;
  };
}
export const handleSpeech = createSpeechHandler();
