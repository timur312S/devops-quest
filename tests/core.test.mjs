import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  blankProgress,
  dayKey,
  shiftDay,
  rate,
  selectSession,
  streak,
  isEstablished,
  parseProgress,
} from '../src/core.ts';
import { loadProgress, RECOVERY_KEY } from '../src/storage.ts';
test('local calendar and DST-safe day shifts', () => {
  assert.equal(dayKey(new Date(2026, 11, 10, 1)), '2026-12-10');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2026-03-08', 1), '2026-03-09');
});
test('session prioritizes due cards, then new cards, excluding future reviews', () => {
  let p = rate(blankProgress(), 'B001', 'good', '2026-12-09');
  p = rate(p, 'B002', 'good', '2026-12-10');
  assert.deepEqual(selectSession(['B001', 'B002', 'B003'], p, 3, '2026-12-10'), ['B001', 'B003']);
});
test('repeated good ratings in one day do not advance retention stages or activity', () => {
  let p = rate(blankProgress(), 'B001', 'good', '2026-12-10');
  p = rate(p, 'B001', 'good', '2026-12-10');
  assert.equal(p.reviews.B001.stage, 1);
  assert.equal(p.activity['2026-12-10'], 1);
  assert.equal(isEstablished(p.reviews.B001), false);
  p = rate(p, 'B001', 'good', '2026-12-11');
  p = rate(p, 'B001', 'good', '2026-12-14');
  assert.equal(p.reviews.B001.due, '2026-12-21');
  assert.equal(isEstablished(p.reviews.B001), true);
});
test('failure and hinted answer reschedule without pretending independent recall', () => {
  let p = rate(blankProgress(), 'Q001', 'good', '2026-12-10');
  p = rate(p, 'Q001', 'again', '2026-12-11');
  assert.equal(p.reviews.Q001.stage, 0);
  assert.equal(p.reviews.Q001.due, '2026-12-11');
  p = rate(p, 'Q001', 'hint', '2026-12-11');
  assert.equal(p.reviews.Q001.stage, 0);
  assert.equal(p.reviews.Q001.due, '2026-12-12');
});
test('streak permits today not yet studied and crosses year boundaries', () => {
  const p = blankProgress();
  p.activity = { '2026-12-31': 1, '2027-01-01': 2 };
  assert.equal(streak(p, '2027-01-02'), 2);
  assert.equal(streak(p, '2027-01-03'), 0);
});
test('backup roundtrip keeps drafts, reviews and separate ratings', () => {
  let p = rate(blankProgress(), 'Q001', 'hint', '2026-12-10', { technical: 1, english: 0 });
  p.drafts.Q001 = 'I would check the endpoint.';
  assert.deepEqual(parseProgress(JSON.stringify(p)), p);
});
test('invalid backups and prototype keys are rejected', () => {
  for (const raw of [
    '{}',
    'null',
    '{bad}',
    JSON.stringify({ ...blankProgress(), goal: 999 }),
    JSON.stringify({ ...blankProgress(), activity: { '2026-02-31': 1 } }),
    JSON.stringify({ ...blankProgress(), drafts: { constructor: 'x' } }),
  ])
    assert.throws(() => parseProgress(raw));
  assert.throws(() => parseProgress('a'.repeat(2_000_001)));
});
test('content has unique IDs, complete bilingual questions and correct source/asset references', () => {
  const book = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url)));
  const basics = JSON.parse(readFileSync(new URL('../src/foundations.json', import.meta.url)));
  const words = JSON.parse(readFileSync(new URL('../src/vocabulary.json', import.meta.url)));
  const ids = [
    ...book.questions,
    ...basics.questions,
    ...words,
    ...book.phrases,
    ...book.cases,
    ...book.mocks,
  ].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(book.questions.length, 104);
  assert.equal(basics.questions.length, 36);
  for (const q of [...book.questions, ...basics.questions])
    for (const key of ['en', 'ru', 'answer', 'translation', 'mechanism', 'task', 'solution'])
      assert.ok(q[key].length > 8, `${q.id}.${key}`);
  for (const c of [...book.chapters, ...basics.chapters]) {
    for (const id of c.questionIds) assert.ok(ids.includes(id));
    for (const id of c.sources) assert.ok(book.sources[id]);
    for (const figure of c.figures)
      assert.ok(
        readFileSync(new URL(`../public/illustrations/${figure}.svg`, import.meta.url)).length,
      );
  }
});
test('course covers 30 modules with valid readings, terms, practice and ordered prerequisites', () => {
  const course = JSON.parse(readFileSync(new URL('../src/course.json', import.meta.url)));
  const book = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url)));
  const basics = JSON.parse(readFileSync(new URL('../src/foundations.json', import.meta.url)));
  const words = JSON.parse(readFileSync(new URL('../src/vocabulary.json', import.meta.url)));
  const qids = new Set([...book.questions, ...basics.questions].map((q) => q.id));
  const terms = new Set(words.map((w) => w.term));
  assert.equal(course.lessons.length, 30);
  assert.equal(course.stages.length, 4);
  assert.equal(words.length, 200);
  assert.equal(new Set(words.map((w) => w.term)).size, 200);
  for (const [i, l] of course.lessons.entries()) {
    assert.equal(l.id, `L${String(i + 1).padStart(3, '0')}`);
    assert.ok(l.explain.length > 100);
    assert.ok(l.task.length > 20);
    assert.ok(l.environment.length > 20);
    assert.ok(l.command.length > 10);
    assert.ok(l.solution.length >= 3);
    for (const id of l.questionIds) assert.ok(qids.has(id), `${l.id}: ${id}`);
    for (const term of l.terms) assert.ok(terms.has(term), `${l.id}: ${term}`);
    assert.deepEqual(l.prerequisites, i ? [course.lessons[i - 1].id] : []);
  }
});
test('course step backups remain compatible and reject impossible step numbers', () => {
  const p = blankProgress();
  p.lessonSteps.L001 = [0, 1];
  assert.deepEqual(parseProgress(JSON.stringify(p)), p);
  const old = { ...p };
  delete old.lessonSteps;
  assert.deepEqual(parseProgress(JSON.stringify(old)).lessonSteps, {});
  p.lessonSteps.L001 = [9];
  assert.throws(() => parseProgress(JSON.stringify(p)));
});
test('corrupted stored progress is preserved for recovery', () => {
  const data = new Map([['devops-quest.progress.v1', '{broken original']]);
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.deepEqual(loadProgress(store), blankProgress());
  assert.equal(data.get(RECOVERY_KEY), '{broken original');
});
