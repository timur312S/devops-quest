import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
let child, root, url;
before(async () => {
  root = await mkdtemp(join(tmpdir(), 'quest-server-'));
  await mkdir(join(root, 'assets'));
  await writeFile(join(root, 'index.html'), '<h1>Quest</h1>');
  await writeFile(join(root, 'assets', 'test.js'), 'console.log("ok")');
  child = spawn(process.execPath, ['scripts/serve.mjs'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', STATIC_DIR: root },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server did not start')), 5000);
    let buffer = '';
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      for (const line of buffer.split('\n')) {
        try {
          const msg = JSON.parse(line);
          if (msg.event === 'listening') {
            clearTimeout(timer);
            resolve(msg.url);
          }
        } catch {}
      }
    });
    child.once('error', reject);
  });
});
after(async () => {
  if (child && child.exitCode === null) {
    const stopped = new Promise((r) => child.once('exit', r));
    child.kill('SIGTERM');
    await stopped;
  }
  if (root) await rm(root, { recursive: true, force: true });
});
test('health and static pages have security headers', async () => {
  const r = await fetch(url);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('cache-control'), 'no-cache');
  assert.equal(await r.text(), '<h1>Quest</h1>');
  const health = await fetch(url + '/healthz');
  assert.deepEqual(await health.json(), { status: 'ok', service: 'devops-quest' });
});
test('fingerprinted assets are immutable and HEAD is bodyless', async () => {
  const r = await fetch(url + '/assets/test.js', { method: 'HEAD' });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control'), /immutable/);
  assert.equal(await r.text(), '');
});
test('unknown assets are not silently rewritten to HTML', async () => {
  const r = await fetch(url + '/missing.js');
  assert.equal(r.status, 404);
});
test('write methods and malformed paths are refused', async () => {
  assert.equal((await fetch(url, { method: 'POST', body: 'test' })).status, 405);
  assert.equal((await fetch(url + '/%ZZ')).status, 400);
  assert.equal((await fetch(url + '/%2e%2e%2fpackage.json')).status, 403);
});
