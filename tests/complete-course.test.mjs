import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkScenario, repaired } from '../src/curriculum/case-core.ts';
import { newWeek, parseWeek, gradeDay, DAY_COUNT } from '../src/week/model.ts';
const read = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const scenarios = read('src/curriculum/scenarios.json'),
  lessons = read('src/week/content.json'),
  index = read('src/curriculum/lesson-index.json');
test('every authored case rejects initial and partial repair and accepts all stated conditions', () => {
  assert.equal(scenarios.length, 72);
  for (const s of scenarios) {
    assert.ok(
      checkScenario(s, JSON.stringify(s.initial)).some((c) => !c.pass),
      'initial ' + s.day,
    );
    const fixed = repaired(s);
    assert.ok(
      checkScenario(s, JSON.stringify(fixed)).every((c) => c.pass),
      'fixed ' + s.day,
    );
    const key = Object.keys(s.patch)[0],
      parts = key.split('.');
    let at = fixed;
    for (const p of parts.slice(0, -1)) at = at[p];
    delete at[parts.at(-1)];
    assert.ok(
      checkScenario(s, JSON.stringify(fixed)).some((c) => !c.pass),
      'missing condition ' + s.day,
    );
  }
  assert.throws(() => checkScenario(scenarios[0], '{bad'));
  assert.throws(() => checkScenario(scenarios[0], '[]'));
  const attack = JSON.stringify({
    ...repaired(scenarios[0]),
    constructor: { prototype: { polluted: true } },
  });
  checkScenario(scenarios[0], attack);
  assert.equal({}.polluted, undefined);
});
test('all phase files and answer indexes correspond to all 90 authored lessons without gaps', () => {
  assert.equal(DAY_COUNT, 90);
  assert.equal(index.length, 90);
  const phases = read('docs/curriculum/90-day-blueprint.json').phases;
  const combined = phases.flatMap((p) => read(`src/week/chapters/${p.id}.json`));
  assert.deepEqual(combined, lessons);
  assert.deepEqual(
    index.map((i) => i.day),
    Array.from({ length: 90 }, (_, i) => i + 1),
  );
  lessons.forEach((l, i) =>
    assert.deepEqual(
      index[i].answers,
      l.questions.map((q) => q.answer),
    ),
  );
  const models = read('src/curriculum/models.json');
  assert.equal(models.length, 72);
  assert.ok(models.every((m) => m.choices.length === m.results.length));
});
test('all prior 7/10/18 record formats migrate, retain notes and support L090', () => {
  for (const count of [7, 10, 18]) {
    const s = newWeek();
    s.days = s.days.slice(0, count);
    s.day = count;
    s.days[0].notes = 'existing record';
    const out = parseWeek(JSON.stringify(s));
    assert.equal(out.days.length, 90);
    assert.equal(out.days[0].notes, 'existing record');
  }
  const s = newWeek();
  s.day = 90;
  s.days[89].answers = index[89].answers;
  s.days[89].checked = true;
  s.days[89].checkedOn = '2026-12-10';
  const rated = gradeDay(s, index[89].answers, 'good', '2026-12-10');
  assert.ok(rated.progress.reviews.L090);
  assert.deepEqual(parseWeek(JSON.stringify(rated)), rated);
});
test('case CLI creates an isolated editable artifact and returns a real failing/passing exit status', () => {
  const made = spawnSync(process.execPath, ['practice/cases/cli.mjs', 'create', '75'], {
    encoding: 'utf8',
  });
  assert.equal(made.status, 0, made.stderr);
  const path = made.stdout.split('\n')[0],
    folder = path.slice(0, path.lastIndexOf('/'));
  try {
    const s = scenarios.find((s) => s.day === 75);
    let r = spawnSync(process.execPath, ['practice/cases/cli.mjs', 'check', '75', path], {
      encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    writeFileSync(path, JSON.stringify(repaired(s)));
    r = spawnSync(process.execPath, ['practice/cases/cli.mjs', 'check', '75', path], {
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
test('real Git Bash Python SQLite training verifier passes and cleans its temporary workspace', () => {
  const r = spawnSync('python3', ['practice/automation/lab.py', 'verify'], {
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /real Git commit\/branch\/conflict\/revert/);
});
test('local capstone verifies release regression, rollback and restored data through real HTTP', () => {
  const r = spawnSync('python3', ['practice/capstone/app.py', 'verify'], {
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /post-restore write/);
});
