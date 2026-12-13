/** Optional, explicit local install. No cloud resources or API keys. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { access, mkdir, readFile, rename, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cache = resolve(root, '.cache/voice');
const source = resolve(cache, 'whisper.cpp');
const revision = '96ec4d9823e9d0211944172da35f9f29134af990';
const checksum = 'a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002';
async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
function run(command, args, capture = false) {
  return new Promise((done, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      shell: false,
      stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    });
    let output = '';
    if (capture)
      child.stdout.on('data', (chunk) => {
        output += chunk;
      });
    child.once('error', reject);
    child.once('close', (code) =>
      code === 0 ? done(output.trim()) : reject(new Error(`${command} exited ${code}`)),
    );
  });
}
try {
  await mkdir(cache, { recursive: true });
  const venv = resolve(cache, 'tools');
  if (!(await exists(resolve(venv, 'bin/python')))) await run('python3', ['-m', 'venv', venv]);
  await run(resolve(venv, 'bin/python'), [
    '-m',
    'pip',
    'install',
    '--no-cache-dir',
    'cmake==4.5.1',
  ]);
  if (!(await exists(source)))
    await run('git', [
      'clone',
      '--depth',
      '1',
      '--branch',
      'v1.9.6',
      'https://github.com/ggml-org/whisper.cpp.git',
      source,
    ]);
  if ((await run('git', ['-C', source, 'rev-parse', 'HEAD'], true)) !== revision)
    throw new Error('Unexpected whisper.cpp revision. Move your custom source aside before setup.');
  if (await run('git', ['-C', source, 'status', '--porcelain'], true))
    throw new Error('whisper.cpp source has local changes. Setup will not overwrite them.');
  const cmake = resolve(venv, 'bin/cmake');
  const build = resolve(source, 'build');
  await run(cmake, [
    '-S',
    source,
    '-B',
    build,
    '-DCMAKE_BUILD_TYPE=Release',
    '-DWHISPER_BUILD_TESTS=OFF',
    '-DWHISPER_BUILD_SERVER=OFF',
  ]);
  await run(cmake, ['--build', build, '--config', 'Release', '--target', 'whisper-cli', '-j', '4']);
  const models = resolve(cache, 'models');
  await mkdir(models, { recursive: true });
  const model = resolve(models, 'ggml-base.en.bin');
  const hash = async (path) =>
    createHash('sha256')
      .update(await readFile(path))
      .digest('hex');
  if (!(await exists(model)) || (await hash(model)) !== checksum) {
    const temporary = model + '.download';
    try {
      console.log('Downloading official English base.en model (~148 MB)…');
      const response = await fetch(
        'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin',
        { signal: AbortSignal.timeout(180000) },
      );
      if (!response.ok || !response.body) throw new Error(`Model download HTTP ${response.status}`);
      await pipeline(
        Readable.fromWeb(response.body),
        createWriteStream(temporary, { mode: 0o600 }),
      );
      if ((await hash(temporary)) !== checksum)
        throw new Error('Model checksum mismatch; downloaded file was not installed.');
      await rename(temporary, model);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  console.log(
    'Local speech installed. Run npm ci, npm run build, then npm run serve. Open http://127.0.0.1:8080/.',
  );
} catch (error) {
  console.error('Local speech setup failed:', error.message);
  console.error(
    'Requires Node 24–26, Python 3, Git and C/C++ build tools. See docs/speech-runtime.md.',
  );
  process.exitCode = 1;
}
