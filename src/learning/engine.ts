import { create, insertMultiple, search } from '@orama/orama';
import { createEmptyCard, fsrs, Rating } from 'ts-fsrs';
import type { Card, Grade } from 'ts-fsrs';
import catalog from './catalog.json' with { type: 'json' };
import englishCatalog from './catalog.en.json' with { type: 'json' };
export const getCatalog = (locale: 'ru' | 'en' = 'ru') =>
  locale === 'en' ? englishCatalog : catalog;
export const getTerms = (locale: 'ru' | 'en' = 'ru') =>
  getCatalog(locale).filter((row) => row.kind === 'word');
export const REVIEW_KEY = 'devops-quest.fsrs.v1';
export const terms = catalog.filter((r) => r.kind === 'word');
export type Deck = { version: 1; introduced: Record<string, string>; cards: Record<string, Card> };
export const emptyDeck = (): Deck => ({ version: 1, introduced: {}, cards: {} });
const scheduler = fsrs({ enable_fuzz: false });
export function rateTerm(deck: Deck, id: string, grade: Grade, now = new Date()): Deck {
  if (!terms.some((t) => t.id === id) || ![1, 2, 3, 4].includes(grade))
    throw new Error('Неизвестная карточка или оценка.');
  const result = scheduler.next(deck.cards[id] ?? createEmptyCard(now), now, grade);
  return {
    version: 1,
    introduced: { ...deck.introduced, [id]: deck.introduced[id] ?? now.toISOString() },
    cards: { ...deck.cards, [id]: result.card },
  };
}
export function parseDeck(raw: string): Deck {
  if (raw.length > 1000000) throw new Error('Слишком большой файл.');
  const data = JSON.parse(raw);
  if (
    data?.version !== 1 ||
    !data.cards ||
    typeof data.cards !== 'object' ||
    Array.isArray(data.cards)
  )
    throw new Error('Неверный формат повторений.');
  const cards: Record<string, Card> = {};
  for (const [id, value] of Object.entries(data.cards)) {
    if (!terms.some((t) => t.id === id)) throw new Error('Неизвестная карточка.');
    const c = value as Card;
    if (!c || typeof c !== 'object') throw new Error('Повреждена карточка.');
    for (const k of [
      'stability',
      'difficulty',
      'scheduled_days',
      'learning_steps',
      'reps',
      'lapses',
    ] as const) {
      if (typeof c[k] !== 'number' || !Number.isFinite(c[k]) || c[k] < 0 || c[k] > 1e7)
        throw new Error('Повреждена статистика.');
    }
    if (c.difficulty > 10 || ![c.reps, c.lapses, c.learning_steps].every(Number.isInteger))
      throw new Error('Неверные параметры карточки.');
    if (![0, 1, 2, 3].includes(c.state) || !Number.isInteger(c.state))
      throw new Error('Неверное состояние.');
    const due = new Date(c.due),
      last = c.last_review === undefined ? undefined : new Date(c.last_review);
    if (!Number.isFinite(+due) || (last && !Number.isFinite(+last)))
      throw new Error('Неверная дата.');
    cards[id] = { ...c, due, last_review: last };
  }
  const introduced: Record<string, string> = {};
  if (!data.introduced || typeof data.introduced !== 'object' || Array.isArray(data.introduced))
    throw new Error('Неверная история новых слов.');
  for (const id of Object.keys(cards)) {
    const stamp = data.introduced[id];
    if (typeof stamp !== 'string' || !Number.isFinite(+new Date(stamp)))
      throw new Error('Неверная дата начала.');
    introduced[id] = stamp;
  }
  return { version: 1, introduced, cards };
}
export function persistDeck(
  storage: { getItem(key: string): string | null; setItem(key: string, value: string): void },
  deck: Deck,
) {
  const encoded = JSON.stringify(deck);
  parseDeck(encoded);
  const previous = storage.getItem(REVIEW_KEY);
  if (previous !== null) {
    let valid = true;
    try {
      parseDeck(previous);
    } catch {
      valid = false;
    }
    if (valid) storage.setItem(REVIEW_KEY + '.before-change', previous);
    else if (storage.getItem(REVIEW_KEY + '.recovery') === null)
      storage.setItem(REVIEW_KEY + '.recovery', previous);
  }
  storage.setItem(REVIEW_KEY, encoded);
}
export function reviewSelection(deck: Deck, now = new Date(), ids?: string[]) {
  const pool = ids ? terms.filter((t) => ids.includes(t.id)) : terms;
  const due = dueTerms(deck, now).filter((t) => !ids || ids.includes(t.id));
  const introduced = Object.values(deck.introduced).filter(
    (stamp) => new Date(stamp).toLocaleDateString() === now.toLocaleDateString(),
  ).length;
  const next = due[0] ?? (introduced < 10 ? pool.find((t) => !deck.cards[t.id]) : undefined);
  const upcoming = pool
    .filter((t) => deck.cards[t.id] && +deck.cards[t.id].due > +now)
    .sort((a, b) => +deck.cards[a.id].due - +deck.cards[b.id].due)[0];
  return { pool, due, introduced, next, upcoming };
}
export function dueTerms(deck: Deck, now = new Date()) {
  return terms
    .filter((t) => deck.cards[t.id] && +deck.cards[t.id].due <= +now)
    .sort((a, b) => +deck.cards[a.id].due - +deck.cards[b.id].due);
}
const indexes = new Map<'ru' | 'en', ReturnType<typeof buildIndex>>();
async function buildIndex(locale: 'ru' | 'en') {
  const db = await create({
    schema: { id: 'string', kind: 'string', day: 'number', title: 'string', body: 'string' },
    components: {
      tokenizer: { language: locale === 'en' ? 'english' : 'russian', stemming: false },
    },
  });
  await insertMultiple(
    db,
    getCatalog(locale).map(({ id, kind, day, title, body }) => ({ id, kind, day, title, body })),
  );
  return db;
}
export async function findMaterials(query: string, kind = 'all', locale: 'ru' | 'en' = 'ru') {
  if (!indexes.has(locale)) indexes.set(locale, buildIndex(locale));
  const result = await search(await indexes.get(locale)!, {
    term: query.trim(),
    properties: ['title', 'body'],
    boost: { title: 3 },
    limit: 30,
    tolerance: query.length > 3 ? 1 : 0,
    ...(kind === 'all' ? {} : { where: { kind } }),
  });
  return {
    count: result.count,
    items: result.hits.map((h) => getCatalog(locale).find((r) => r.id === h.id)!),
  };
}
export { Rating };
