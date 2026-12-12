import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
test('adapted questions have bilingual review, source credit and valid course references', () => {
  const book = read('../src/content.json');
  const course = read('../src/course.json');
  const additions = book.questions.filter((q) => q.chapter === 14);
  assert.equal(additions.length, 6);
  for (const q of additions) {
    assert.ok(q.attribution.includes('Priyanka Gupta') && q.attribution.includes('CC BY 4.0'));
    assert.ok(q.sourceIds.includes('GQB'));
    for (const source of q.sourceIds) assert.ok(book.sources[source]?.url.startsWith('https://'));
    assert.equal(q.followups.length, 2);
    assert.ok(q.task.length > 100 && q.solution.length > 80);
    assert.ok(course.lessons.some((l) => l.questionIds.includes(q.id)));
  }
  for (const id of ['Q048', 'Q051', 'Q058', 'Q075']) {
    const q = book.questions.find((q) => q.id === id);
    assert.ok(q.extra?.length > 100 && q.reviewedAt && q.sourceIds.length);
  }
});
test('external catalog distinguishes indexing from individually adapted questions', () => {
  const catalog = read('../docs/references/github-question-catalog.json');
  const book = read('../src/content.json');
  assert.equal(catalog.questions.length, 529);
  const keys = catalog.questions.map((q) => q.source_file + ':' + q.number);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(
    catalog.questions.filter((q) => q.review_status === 'adapted_and_checked').length,
    6,
  );
  for (const q of catalog.questions.filter((q) => q.course_card))
    assert.ok(book.questions.some((x) => x.id === q.course_card));
});
