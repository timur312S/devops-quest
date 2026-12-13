import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, writeFile, chmod, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSpeechHandler } from '../scripts/speech-api.mjs';

function wav(samples = 160) {
  const result = Buffer.alloc(44 + samples * 2);
  result.write('RIFF');
  result.writeUInt32LE(result.length - 8, 4);
  result.write('WAVEfmt ', 8);
  result.writeUInt32LE(16, 16);
  result.writeUInt16LE(1, 20);
  result.writeUInt16LE(1, 22);
  result.writeUInt32LE(16000, 24);
  result.writeUInt32LE(32000, 28);
  result.writeUInt16LE(2, 32);
  result.writeUInt16LE(16, 34);
  result.write('data', 36);
  result.writeUInt32LE(samples * 2, 40);
  return result;
}
async function serve(t, deps = {}) {
  const handler = createSpeechHandler(deps);
  const server = http.createServer(async (req, res) => {
    if (!(await handler(req, res, { host: '127.0.0.1', port: server.address().port }))) {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(
    () =>
      new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
  );
  const origin = `http://127.0.0.1:${server.address().port}`;
  return {
    origin,
    request: (path, options = {}) =>
      fetch(`${origin}${path}`, { ...options, headers: { origin, ...options.headers } }),
  };
}
async function fixture(t, source) {
  const directory = await mkdtemp(join(tmpdir(), 'speech-test-'));
  const binary = join(directory, 'whisper-cli'),
    model = join(directory, 'model.bin');
  await writeFile(binary, `#!${process.execPath}\n${source}`);
  await chmod(binary, 0o700);
  await writeFile(model, 'fixture');
  const previous = { binary: process.env.WHISPER_CLI, model: process.env.WHISPER_MODEL };
  process.env.WHISPER_CLI = binary;
  process.env.WHISPER_MODEL = model;
  t.after(async () => {
    for (const [key, value] of [
      ['WHISPER_CLI', previous.binary],
      ['WHISPER_MODEL', previous.model],
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(directory, { recursive: true, force: true });
  });
}
const postAudio = (audio = wav()) => ({
  method: 'POST',
  headers: { 'content-type': 'audio/wav' },
  body: audio,
});

test('speech API rejects hostile origins and hosts, accepts only known methods', async (t) => {
  const { request } = await serve(t, { loadHarper: async () => ({ linter: {} }) });
  assert.equal(
    (await request('/api/speech/status', { headers: { origin: 'https://evil.example' } })).status,
    403,
  );
  const { origin } = await serve(t, { loadHarper: async () => ({ linter: {} }) });
  const hostile = await new Promise((resolve, reject) => {
    const req = http.get(
      origin + '/api/speech/status',
      { headers: { Host: 'evil.example' } },
      (res) => {
        res.resume();
        resolve(res.statusCode);
      },
    );
    req.on('error', reject);
  });
  assert.equal(hostile, 403);
  assert.equal(
    (await request('/api/speech/status', { headers: { 'sec-fetch-site': 'cross-site' } })).status,
    403,
  );
  assert.equal((await request('/api/speech/check', { method: 'GET' })).status, 405);
  assert.equal((await request('/api/speech/unknown')).status, 404);
  assert.equal((await request('/other')).status, 404);
});
test('speech API validates audio and JSON before running engines', async (t) => {
  const { request } = await serve(t);
  assert.equal(
    (await request('/api/speech/transcribe', postAudio(Buffer.from('not WAV')))).status,
    400,
  );
  const stereo = wav();
  stereo.writeUInt16LE(2, 22);
  assert.equal((await request('/api/speech/transcribe', postAudio(stereo))).status, 400);
  assert.equal(
    (await request('/api/speech/transcribe', postAudio(wav(120 * 16000 + 1)))).status,
    413,
  );
  assert.equal(
    (
      await request('/api/speech/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{',
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request('/api/speech/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'x'.repeat(8001) }),
      })
    ).status,
    413,
  );
});
test('native whisper process uses fixed arguments, parses segments, deletes private files', async (t) => {
  await fixture(
    t,
    `const fs = require('node:fs'); const a=process.argv.slice(2); if(a[4]!=='-l'||a[5]!=='en'||a[6]!=='-oj')process.exit(2); fs.writeFileSync(a[8]+'.json',JSON.stringify({transcription:[{text:' Hello'},{text:' world.'}]}));`,
  );
  const { request } = await serve(t);
  const response = await request('/api/speech/transcribe', postAudio());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    text: 'Hello world.',
    engine: 'whisper.cpp',
    language: 'en',
  });
});
test('mocked native boundary observes cleanup and single-inflight lock', async (t) => {
  await fixture(t, '');
  let release, entered;
  const started = new Promise((resolve) => {
    entered = resolve;
  });
  const blocked = new Promise((resolve) => {
    release = resolve;
  });
  let inputPath;
  const { request } = await serve(t, {
    runWhisper: async (_binary, args) => {
      inputPath = args[3];
      await access(inputPath);
      entered();
      await blocked;
      await writeFile(`${args[8]}.json`, JSON.stringify({ transcription: [{ text: 'Done.' }] }));
    },
  });
  const first = request('/api/speech/transcribe', postAudio());
  await started;
  assert.equal((await request('/api/speech/transcribe', postAudio())).status, 429);
  release();
  assert.equal((await first).status, 200);
  // The response can flush just before finally removes the temporary directory.
  for (let tries = 0; tries < 100; tries++) {
    try {
      await access(inputPath);
      await new Promise((resolve) => setTimeout(resolve, 2));
    } catch {
      return;
    }
  }
  assert.fail('Temporary audio was retained');
});
test('failed native output is cleaned and a later request can run', async (t) => {
  await fixture(t, '');
  let inputPath;
  const { request } = await serve(t, {
    runWhisper: async (_binary, args) => {
      inputPath = args[3];
      throw new Error('private native error must not be returned');
    },
  });
  const response = await request('/api/speech/transcribe', postAudio());
  assert.equal(response.status, 503);
  assert.ok(!(await response.text()).includes('private native error'));
  await assert.rejects(access(inputPath));
  assert.equal((await request('/api/speech/transcribe', postAudio())).status, 503);
});
test('native whisper timeout kills child and releases lock', async (t) => {
  await fixture(t, 'setInterval(() => {},1000);');
  const { request } = await serve(t, { timeoutMs: 40 });
  assert.equal((await request('/api/speech/transcribe', postAudio())).status, 504);
  assert.equal((await request('/api/speech/transcribe', postAudio())).status, 504);
});
test('real local Harper gives suggestions with correct UTF16 spans after emoji', async (t) => {
  const { request } = await serve(t);
  const text = '😀 This is a example. I havv a server.';
  const response = await request('/api/speech/check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.engine, 'harper.js');
  assert.equal(result.offsetEncoding, 'utf-16');
  assert.ok(result.suggestions.length > 0);
  assert.ok(result.suggestions.some((suggestion) => suggestion.original.includes('havv')));
  const article = result.suggestions.find(
    (suggestion) => suggestion.message === 'Incorrect indefinite article.',
  );
  assert.ok(article, 'real Harper should flag a example');
  assert.equal(article.original, 'a');
  assert.ok(article.replacements.includes('an'));
  assert.match(article.friendlyRU, /a перед согласным звуком, an перед гласным/);
  assert.match(article.friendlyRU, /звук, а не буква/);
  for (const suggestion of result.suggestions) {
    assert.equal(text.slice(suggestion.start, suggestion.end), suggestion.original);
    assert.equal(typeof suggestion.category, 'string');
    assert.ok(suggestion.friendlyRU);
    assert.ok(Array.isArray(suggestion.replacements));
  }
});

test('real Harper findings receive specific Russian repetition, capitalization and ellipsis guidance', async (t) => {
  const { request } = await serve(t);
  const response = await request('/api/speech/check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'We need to to deploy. another server is ready....' }),
  });
  assert.equal(response.status, 200);
  const { suggestions } = await response.json();
  const explanations = new Map(
    suggestions.map((suggestion) => [suggestion.message, suggestion.friendlyRU]),
  );
  assert.match(explanations.get('Did you mean to repeat this word?'), /оставьте одно слово/);
  assert.match(
    explanations.get('This sentence does not start with a capital letter'),
    /первое слово.*заглавной буквы/,
  );
  assert.match(explanations.get('Horizontal ellipsis must have 3 dots.'), /трёх точек/);
});
