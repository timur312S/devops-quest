import test from 'node:test';
import assert from 'node:assert/strict';
import { rm, writeFile, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { startLab } from '../practice/network/lab.mjs';
import { configure, readSession } from '../practice/network/session.mjs';
import { request, runCheck } from '../practice/network/check.mjs';
import { fixtures, verifyFixture } from '../practice/network/fixtures.mjs';
import { newWeek, parseWeek, gradeDay } from '../src/week/model.ts';

test('real loopback HTTP returns expected status/body, limits input and handles invalid JSON', async (t) => {
  const lab = await startLab({ appPort: 0, proxyPort: 0 });
  t.after(async () => {
    await lab.stop();
    await rm(lab.root, { recursive: true, force: true });
  });
  assert.ok((await runCheck(lab.sessionFile, 11)).every((c) => c.pass));
  assert.ok((await runCheck(lab.sessionFile, 14)).every((c) => c.pass));
  assert.equal(
    (
      await request(lab.appPort, '/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{bad',
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(lab.appPort, '/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'x'.repeat(5000) }),
      })
    ).status,
    413,
  );
  assert.equal((await request(lab.appPort, '/healthz', { method: 'DELETE' })).status, 405);
  assert.equal(
    (await request(lab.appPort, '/items', { method: 'POST', body: 'not-json' })).status,
    415,
  );
});
test('proxy repair uses only its own upstream and fresh checks separate HTTP access', async (t) => {
  const lab = await startLab({ appPort: 0, proxyPort: 0 });
  t.after(async () => {
    await lab.stop();
    await rm(lab.root, { recursive: true, force: true });
  });
  assert.equal((await request(lab.proxyPort, '/healthz')).status, 502);
  assert.ok((await runCheck(lab.sessionFile, 16)).some((c) => !c.pass));
  await configure(lab.sessionFile);
  assert.ok((await runCheck(lab.sessionFile, 16)).every((c) => c.pass));
  assert.ok((await runCheck(lab.sessionFile, 18)).every((c) => c.pass));
  await writeFile(
    join(lab.root, 'config.json'),
    JSON.stringify({ upstreamPort: 80, hostname: 'external.example' }),
  );
  assert.equal((await request(lab.proxyPort, '/healthz')).status, 500);
  await assert.rejects(() => readSession('package.json'));
  const link = lab.root + '-link';
  await symlink(lab.root, link, 'dir');
  try {
    await assert.rejects(() => readSession(join(link, 'session.json')));
  } finally {
    await rm(link);
  }
  await assert.rejects(() => runCheck(lab.sessionFile, 15));
});
test('reserved hostname override reaches loopback without public DNS or external proxy', async (t) => {
  const lab = await startLab({ appPort: 0, proxyPort: 0 });
  t.after(async () => {
    await lab.stop();
    await rm(lab.root, { recursive: true, force: true });
  });
  // Asynchronous child allows the Node HTTP listener to keep serving.
  const { execFile } = await import('node:child_process');
  const text = await new Promise((resolve, reject) =>
    execFile(
      'curl',
      [
        '--noproxy',
        '*',
        '--silent',
        '--show-error',
        '--max-time',
        '4',
        '--resolve',
        `api.training.test:${lab.appPort}:127.0.0.1`,
        `http://api.training.test:${lab.appPort}/healthz`,
      ],
      (err, stdout) => (err ? reject(err) : resolve(stdout)),
    ),
  );
  assert.equal(JSON.parse(text).service, 'training-app');
});
test('route, DNS, TLS and SSH fixtures reject wrong or incomplete classifications', () => {
  for (const [day, f] of Object.entries(fixtures)) {
    assert.equal(verifyFixture(day, f.answers), true);
    assert.equal(verifyFixture(day, []), false);
    assert.equal(verifyFixture(day, ['random']), false);
  }
  const output = execFileSync('ssh', ['-F', '/dev/null', '-G', 'student@127.0.0.1'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.match(output, /^user student$/m);
  assert.match(output, /^port 22$/m);
});
test('ten-day backups extend to 90 without losing work and new reviews use L018', () => {
  const old = newWeek();
  old.days = old.days.slice(0, 10);
  old.day = 10;
  old.days[9].english = 'My previous answer must be retained.';
  const restored = parseWeek(JSON.stringify(old));
  assert.equal(restored.days.length, 90);
  assert.equal(restored.days[9].english, old.days[9].english);
  restored.day = 18;
  restored.days[17].checked = true;
  restored.days[17].checkedOn = '2026-12-10';
  restored.days[17].answers = [0, 1, 2, 0, 1];
  const graded = gradeDay(restored, [0, 1, 2, 0, 1], 'good', '2026-12-10');
  assert.ok(graded.progress.reviews.L018);
  assert.deepEqual(parseWeek(JSON.stringify(graded)), graded);
});
