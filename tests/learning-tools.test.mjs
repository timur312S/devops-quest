import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  emptyDeck,
  rateTerm,
  parseDeck,
  dueTerms,
  terms,
  findMaterials,
  Rating,
} from '../src/learning/engine.ts';

test('FSRS stores actual schedule, survives export and leaves previous state untouched', () => {
  const initial = emptyDeck(),
    now = new Date('2026-12-11T18:00:00Z'),
    id = terms[0].id;
  const next = rateTerm(initial, id, Rating.Again, now);
  assert.equal(Object.keys(initial.cards).length, 0);
  assert.ok(+next.cards[id].due > +now);
  const restored = parseDeck(JSON.stringify(next));
  assert.equal(+restored.cards[id].due, +next.cards[id].due);
  assert.equal(dueTerms(restored, now).length, 0);
  assert.equal(dueTerms(restored, new Date(+next.cards[id].due + 1))[0].id, id);
  const again = rateTerm(restored, id, Rating.Good, new Date(+next.cards[id].due + 1));
  assert.equal(again.introduced[id], next.introduced[id]);
  assert.equal(again.cards[id].reps, 2);
});
test('invalid review imports and grades are rejected without overwriting input', () => {
  const id = terms[0].id,
    d = rateTerm(emptyDeck(), id, Rating.Good, new Date());
  for (const raw of [
    '{}',
    'null',
    '[]',
    JSON.stringify({ ...d, cards: { unknown: d.cards[id] } }),
    JSON.stringify({ ...d, cards: { [id]: { ...d.cards[id], due: 'not-a-date' } } }),
    JSON.stringify({ ...d, cards: { [id]: { ...d.cards[id], reps: -1 } } }),
    JSON.stringify({ ...d, introduced: {} }),
  ])
    assert.throws(() => parseDeck(raw));
  assert.throws(() => rateTerm(d, 'unknown', Rating.Good));
  assert.throws(() => rateTerm(d, id, 0));
});
test('catalog covers every lesson and question and deduplicates English term spelling', () => {
  const catalog = JSON.parse(readFileSync('src/learning/catalog.json', 'utf8'));
  assert.equal(catalog.filter((r) => r.kind === 'lesson').length, 90);
  assert.equal(catalog.filter((r) => r.kind === 'question').length, 146);
  assert.equal(new Set(catalog.map((r) => r.id)).size, catalog.length);
  assert.equal(new Set(terms.map((t) => t.title.toLowerCase())).size, terms.length);
});
test('Orama returns Russian and English results with section filtering', async () => {
  const english = await findMaterials('readiness');
  assert.ok(english.items.length > 0);
  const russian = await findMaterials('процесс', 'lesson');
  assert.ok(russian.items.length > 0);
  assert.ok(russian.items.every((r) => r.kind === 'lesson'));
  assert.equal((await findMaterials('zzzzzzzzzzzzzzzz')).count, 0);
});

test('lesson vocabulary stays in its selected scope and global new-word limit survives repeated reviews', async () => {
  const { reviewSelection } = await import('../src/learning/engine.ts');
  const now = new Date('2026-12-11T18:00:00Z');
  let deck = emptyDeck();
  const ids = terms.slice(2, 5).map((t) => t.id);
  assert.equal(reviewSelection(deck, now, ids).next.id, ids[0]);
  for (const word of terms.slice(0, 10)) deck = rateTerm(deck, word.id, Rating.Good, now);
  const nextTime = new Date('2026-12-11T18:01:00Z');
  deck = rateTerm(deck, terms[0].id, Rating.Good, nextTime);
  assert.equal(reviewSelection(deck, nextTime).introduced, 10);
  assert.equal(reviewSelection(deck, nextTime).next, undefined);
  const tomorrow = new Date('2026-12-12T18:00:00Z');
  assert.ok(reviewSelection(deck, tomorrow).next);
  assert.ok(reviewSelection(deck, nextTime).upcoming);
  const dueAt = new Date(+deck.cards[terms[0].id].due + 1);
  assert.ok(reviewSelection(deck, dueAt, [terms[0].id]).due.every((t) => t.id === terms[0].id));
  assert.equal(reviewSelection(deck, nextTime, []).next, undefined);
});

test('every lesson term resolves to a stable vocabulary card for the lesson-to-review action', async () => {
  const { readdirSync } = await import('node:fs');
  const { termId } = await import('../src/learning/entry.ts');
  const known = new Set(terms.map((t) => t.id));
  for (const file of readdirSync('src/week/chapters').filter((f) => f.endsWith('.json'))) {
    for (const lesson of JSON.parse(readFileSync(`src/week/chapters/${file}`, 'utf8'))) {
      assert.ok(lesson.words.length > 0);
      for (const word of lesson.words)
        assert.ok(known.has(termId(word.en)), `day ${lesson.day}: ${word.en}`);
    }
  }
});

test('saving after corrupted storage retains the original recovery record across later ratings', async () => {
  const { persistDeck, REVIEW_KEY } = await import('../src/learning/engine.ts');
  const data = new Map([[REVIEW_KEY, '{broken original']]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const first = rateTerm(emptyDeck(), terms[0].id, Rating.Good, new Date());
  persistDeck(storage, first);
  assert.equal(data.get(REVIEW_KEY + '.recovery'), '{broken original');
  const second = rateTerm(first, terms[1].id, Rating.Good, new Date());
  persistDeck(storage, second);
  assert.equal(data.get(REVIEW_KEY + '.recovery'), '{broken original');
  assert.equal(Object.keys(parseDeck(data.get(REVIEW_KEY)).cards).length, 2);
});
test('failure to preserve damaged storage prevents its replacement', async () => {
  const { persistDeck, REVIEW_KEY } = await import('../src/learning/engine.ts');
  const data = new Map([[REVIEW_KEY, 'original damaged data']]);
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (k.endsWith('.recovery')) throw new Error('quota');
      data.set(k, v);
    },
  };
  assert.throws(() => persistDeck(storage, emptyDeck()));
  assert.equal(data.get(REVIEW_KEY), 'original damaged data');
});
