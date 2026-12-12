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
