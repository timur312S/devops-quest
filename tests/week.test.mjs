import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  mkdirSync,
  symlinkSync,
  unlinkSync,
  chmodSync,
  existsSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';
import { newWeek, parseWeek, passed, gradeDay } from '../src/week/model.ts';
const lessons = JSON.parse(
  readFileSync(new URL('../src/week/content.json', import.meta.url), 'utf8'),
);
test('ninety authored lessons align with the Linux and networking blocks and contain complete teaching elements', () => {
  const blueprint = JSON.parse(
    readFileSync(new URL('../docs/curriculum/90-day-blueprint.json', import.meta.url), 'utf8'),
  );
  assert.equal(lessons.length, 90);
  lessons.forEach((l, i) => {
    assert.equal(l.day, i + 1);
    assert.equal(
      l.title,
      blueprint.lessons[i].title
        .replace('Файлы, каталоги и конфигурация', 'Файлы, конфигурация и ссылки')
        .replace('Потоки, перенаправления и поиск', 'Потоки, перенаправления и поиск')
        .replace('Права, пользователи и sudo', 'Права, пользователи и минимальный доступ'),
    );
    assert.ok(l.sections.length >= 3);
    assert.ok(
      l.sections.every(
        (s) =>
          s.title &&
          s.body.length > 0 &&
          s.body.every((p) => typeof p === 'string' && p.length > 0),
      ),
    );
    assert.equal(l.questions.length, 5);
    assert.equal(l.words.length, 6);
    assert.equal(l.diagram.nodes.length, 4);
    for (const q of l.questions) {
      assert.equal(q.options.length, 3);
      assert.ok(q.answer >= 0 && q.answer < 3);
      assert.ok(q.why.trim().length > 0);
    }
    for (const c of l.commands)
      for (const key of ['code', 'purpose', 'flags', 'expect', 'verify'])
        assert.ok(c[key]?.length > 5);
    for (const key of ['en', 'ru', 'answer', 'translation', 'logic'])
      assert.ok(l.english[key].length > 20);
    assert.ok(
      l.english.follow.length >= 2 && l.english.follow.length <= 3,
      `day ${l.day}: 2–3 follow-up questions`,
    );
    assert.ok(
      l.english.follow.every(
        (pair) =>
          pair.length === 2 && pair.every((text) => typeof text === 'string' && text.length > 0),
      ),
    );
    assert.ok(l.solution.length > 70);
    assert.ok(l.sources.every((u) => u.startsWith('https://')));
  });
});
test('week backups preserve answers and reject malformed records without prototype keys', () => {
  const s = newWeek();
  s.days[0].notes = 'My observations from the training environment.';
  s.days[0].practice = true;
  assert.deepEqual(parseWeek(JSON.stringify(s)), s);
  for (const raw of [
    'null',
    '{}',
    JSON.stringify({ ...s, day: 91 }),
    JSON.stringify({ ...s, section: 'admin' }),
    JSON.stringify({ ...s, days: [] }),
  ])
    assert.throws(() => parseWeek(raw));
  s.days[0].answers = [0, 1, 2, 0, 8];
  assert.throws(() => parseWeek(JSON.stringify(s)));
  const n = newWeek();
  n.days[0].practice = true;
  assert.equal(parseWeek(JSON.stringify(n)).days[0].practice, false);
});
test('reviews require passed checks, respect help, distinct days, errors and calendar intervals', () => {
  const correct = lessons[0].questions.map((q) => q.answer);
  let s = newWeek();
  assert.throws(() => gradeDay(s, correct, 'good', '2026-12-10'));
  s.days[0].answers = correct;
  s.days[0].checked = true;
  s.days[0].checkedOn = '2026-12-10';
  assert.equal(passed(s.days[0], correct), true);
  s = gradeDay(s, correct, 'good', '2026-12-10');
  assert.equal(s.progress.reviews.L001.due, '2026-12-11');
  s = gradeDay(s, correct, 'good', '2026-12-10');
  assert.equal(s.progress.reviews.L001.stage, 1);
  assert.throws(() => gradeDay(s, correct, 'good', '2026-12-11'));
  s.days[0].checkedOn = '2026-12-11';
  s = gradeDay(s, correct, 'good', '2026-12-11');
  assert.equal(s.progress.reviews.L001.due, '2026-12-14');
  s.days[0].checkedOn = '2026-12-14';
  s = gradeDay(s, correct, 'good', '2026-12-14');
  assert.equal(s.progress.reviews.L001.due, '2026-12-21');
  s.days[0].helped = true;
  s.days[0].checkedOn = '2026-12-21';
  s = gradeDay(s, correct, 'good', '2026-12-21');
  assert.equal(s.progress.reviews.L001.grade, 'hint');
  assert.equal(s.progress.reviews.L001.due, '2026-12-22');
  s = gradeDay(s, correct, 'again', '2026-12-22');
  assert.equal(s.progress.reviews.L001.stage, 0);
  assert.equal(s.progress.reviews.L001.due, '2026-12-22');
});
test('real shell artifact checks reject mistakes, preserve originals and accept repaired work', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'quest-week-test-'));
  const scripts = resolve('practice/week-one');
  const env = { ...process.env, QUEST_WORK: folder };
  const run = (name, args = []) =>
    spawnSync('bash', [join(scripts, name), ...args], {
      env,
      cwd: folder,
      encoding: 'utf8',
      timeout: 10000,
    });
  const check = (d) => run('check.sh', [String(d)]);
  let worker;
  try {
    assert.equal(run('init.sh', ['--prepare-only']).status, 0);
    for (let d = 1; d <= 7; d++) assert.equal(check(d).status, 1, `day ${d} starts incomplete`);
    writeFileSync(
      join(folder, 'inventory.txt'),
      spawnSync('uname', ['-s'], { encoding: 'utf8' }).stdout,
    );
    assert.equal(check(1).status, 0);
    mkdirSync(join(folder, 'project/config'), { recursive: true });
    mkdirSync(join(folder, 'project/logs'));
    writeFileSync(join(folder, 'project/config/ready.txt'), 'ready\n');
    assert.equal(check(2).status, 0);
    mkdirSync(join(folder, 'day3/config'), { recursive: true });
    writeFileSync(join(folder, 'day3/config/app.conf'), 'MODE=training\n');
    symlinkSync('app.conf', join(folder, 'day3/current.conf'));
    assert.equal(check(3).status, 1);
    unlinkSync(join(folder, 'day3/current.conf'));
    symlinkSync('config/app.conf', join(folder, 'day3/current.conf'));
    assert.equal(check(3).status, 0);
    writeFileSync(join(folder, 'errors.txt'), 'ERROR config missing\nERROR worker stopped\n');
    writeFileSync(join(folder, 'infos.txt'), 'INFO boot\nINFO retry\n');
    assert.equal(check(4).status, 0);
    writeFileSync(join(folder, 'app.log'), 'changed\n');
    assert.equal(check(4).status, 1);
    writeFileSync(
      join(folder, 'app.log'),
      'INFO boot\nERROR config missing\nINFO retry\nERROR worker stopped\n',
    );
    chmodSync(join(folder, 'config/private.conf'), 0o777);
    assert.equal(check(5).status, 1);
    chmodSync(join(folder, 'config/private.conf'), 0o600);
    assert.equal(check(5).status, 0);
    writeFileSync(join(folder, 'exit-status.txt'), '0\n');
    assert.equal(check(6).status, 1);
    const stopped = spawnSync(
      'bash',
      [
        '-c',
        'sleep 300 &\njob_pid=$!\nkill -TERM "$job_pid"\nwait "$job_pid"\njob_status=$?\nprintf "%s\\n" "$job_status" > exit-status.txt',
      ],
      { cwd: folder, env, encoding: 'utf8', timeout: 5000 },
    );
    assert.equal(stopped.status, 0);
    assert.equal(check(6).status, 0);
    assert.equal(run('worker.sh').status, 2);
    assert.match(readFileSync(join(folder, 'worker.log'), 'utf8'), /ERROR invalid interval/);
    writeFileSync(join(folder, 'worker.conf'), 'INTERVAL=1\n');
    worker = spawn('bash', [join(scripts, 'worker.sh')], { env, cwd: folder, stdio: 'ignore' });
    for (let i = 0; i < 50 && !existsSync(join(folder, 'heartbeat.txt')); i++) await setTimeout(20);
    assert.ok(existsSync(join(folder, 'heartbeat.txt')));
    const ended = once(worker, 'exit');
    worker.kill('SIGTERM');
    await ended;
    worker = null;
    assert.equal(check(7).status, 0);
    assert.equal(check(11).status, 2);
    assert.equal(run('init.sh', ['--prepare-only']).status, 0);
    assert.equal(readFileSync(join(folder, 'worker.conf'), 'utf8'), 'INTERVAL=1\n');
  } finally {
    if (worker) worker.kill('SIGKILL');
    chmodSync(join(folder, 'config/private.conf'), 0o600);
    rmSync(folder, { recursive: true, force: true });
  }
});

test('seven-day backups migrate without dropping notes or review history, and day ten uses L010', () => {
  const legacy = newWeek();
  legacy.days = legacy.days.slice(0, 7);
  legacy.day = 7;
  legacy.days[0].notes = 'Saved before the Linux block expanded.';
  legacy.days[0].answers = lessons[0].questions.map((q) => q.answer);
  legacy.days[0].checked = true;
  legacy.days[0].checkedOn = '2026-12-10';
  legacy.day = 1;
  const saved = gradeDay(
    legacy,
    lessons[0].questions.map((q) => q.answer),
    'good',
    '2026-12-10',
  );
  const migrated = parseWeek(JSON.stringify(saved));
  assert.equal(migrated.days.length, 90);
  assert.equal(migrated.days[0].notes, legacy.days[0].notes);
  assert.deepEqual(migrated.progress, saved.progress);
  migrated.day = 10;
  migrated.days[9].answers = lessons[9].questions.map((q) => q.answer);
  migrated.days[9].checked = true;
  migrated.days[9].checkedOn = '2026-12-10';
  const rated = gradeDay(
    migrated,
    lessons[9].questions.map((q) => q.answer),
    'good',
    '2026-12-10',
  );
  assert.ok(rated.progress.reviews.L010);
  assert.equal(rated.progress.reviews.L0010, undefined);
  assert.deepEqual(parseWeek(JSON.stringify(rated)), rated);
});
test(
  'new labs distinguish environment errors and two-stage incident recovery',
  { skip: process.getuid?.() === 0 ? 'Permission case needs a non-root learner' : false },
  async () => {
    const folder = mkdtempSync(join(tmpdir(), 'quest-linux-extension-'));
    const scripts = resolve('practice/week-one');
    const env = { ...process.env, QUEST_WORK: folder, APP_MODE: '' };
    let worker;
    const run = (name, args = [], extra = {}) =>
      spawnSync('bash', [join(scripts, name), ...args], {
        env: { ...env, ...extra },
        cwd: folder,
        encoding: 'utf8',
        timeout: 8000,
      });
    const check = (n) => run('check.sh', [String(n)]);
    try {
      assert.equal(run('init.sh', ['--prepare-only']).status, 0);
      for (const n of [8, 9, 10]) assert.equal(check(n).status, 1);
      writeFileSync(join(folder, 'diagnosis8.txt'), 'CASE_A=memory\nCASE_B=inodes\n');
      assert.equal(check(8).status, 1);
      writeFileSync(join(folder, 'diagnosis8.txt'), 'CASE_A=inodes\nCASE_B=memory\n');
      assert.equal(check(8).status, 0);
      const wrong = spawnSync(join(folder, 'bin/quest-greet'), [], {
        env,
        cwd: folder,
        encoding: 'utf8',
      });
      assert.equal(wrong.status, 4);
      assert.match(wrong.stderr, /APP_MODE/);
      const correct = spawnSync(
        'bash',
        ['-c', 'PATH="$PWD/bin:$PATH" APP_MODE=training quest-greet > greeting.txt'],
        { env, cwd: folder, encoding: 'utf8' },
      );
      assert.equal(correct.status, 0);
      assert.equal(check(9).status, 0);
      const incident = join(folder, 'incident');
      assert.equal(run('worker.sh', [], { QUEST_WORK: incident }).status, 3);
      chmodSync(join(incident, 'worker.conf'), 0o600);
      assert.equal(run('worker.sh', [], { QUEST_WORK: incident }).status, 2);
      writeFileSync(join(incident, 'worker.conf'), 'INTERVAL=1\n');
      assert.equal(check(10).status, 1);
      worker = spawn('bash', [join(scripts, 'worker.sh')], {
        env: { ...env, QUEST_WORK: incident },
        cwd: folder,
        stdio: 'ignore',
      });
      for (let i = 0; i < 50 && !existsSync(join(incident, 'heartbeat.txt')); i++)
        await setTimeout(20);
      assert.ok(existsSync(join(incident, 'heartbeat.txt')));
      const ended = once(worker, 'exit');
      worker.kill('SIGTERM');
      await ended;
      worker = null;
      assert.equal(check(10).status, 0);
      chmodSync(join(incident, 'worker.conf'), 0o777);
      assert.equal(check(10).status, 1);
    } finally {
      if (worker) worker.kill('SIGKILL');
      rmSync(folder, { recursive: true, force: true });
    }
  },
);
