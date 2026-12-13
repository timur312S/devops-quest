import bookRu from '../content.json';
import bookEn from './book.en.json';
import foundationsRu from '../foundations.json';
import foundationsEn from './foundations.en.json';
import vocabularyRu from '../vocabulary.json';
import vocabularyEn from './vocabulary.en.json';
import courseRu from '../course.json';
import courseEn from './course.en.json';
import type { Question, Chapter } from '../data';
function make(locale: 'ru' | 'en') {
  const book = locale === 'en' ? bookEn : bookRu;
  const foundations = locale === 'en' ? foundationsEn : foundationsRu;
  const course = locale === 'en' ? courseEn : courseRu;
  const questions: Question[] = [...foundations.questions, ...book.questions];
  const chapters: Chapter[] = [...foundations.chapters, ...book.chapters];
  const byId = Object.fromEntries(questions.map((q) => [q.id, q]));
  const vocabulary = vocabularyRu.map((word, index) => ({
    ...word,
    ...(locale === 'en' ? vocabularyEn[index] : {}),
    definition: vocabularyEn[index].definition,
  }));
  const chapterFor = (id: string) => chapters.find((c) => c.number === byId[id]?.chapter);
  const itemTitle = (id: string) =>
    course.lessons.find((l) => l.id === id)?.title ??
    byId[id]?.title ??
    vocabulary.find((w) => w.id === id)?.term ??
    book.phrases.find((p) => p.id === id)?.en ??
    book.cases.find((c) => c.id === id)?.title ??
    book.mocks.find((m) => m.id === id)?.title ??
    id;
  const types: Record<string, [string, string]> = {
    L: ['Модуль курса', 'Course module'],
    W: ['Слово', 'Word'],
    E: ['Фраза', 'Phrase'],
    K: ['Кейс', 'Case'],
    M: ['Интервью', 'Interview'],
    B: ['Основа', 'Foundation'],
  };
  const itemType = (id: string) => types[id[0]]?.[locale === 'en' ? 1 : 0] ?? 'Middle';
  return {
    questions,
    chapters,
    byId,
    vocabulary,
    phrases: book.phrases,
    cases: book.cases,
    mocks: book.mocks,
    practices: book.practices,
    sources: book.sources as Record<string, { title: string; url: string }>,
    lessons: course.lessons,
    courseStages: course.stages,
    chapterFor,
    itemTitle,
    itemType,
  };
}
const cache = new Map<'ru' | 'en', ReturnType<typeof make>>();
export function libraryFor(locale: 'ru' | 'en') {
  if (!cache.has(locale)) cache.set(locale, make(locale));
  return cache.get(locale)!;
}
