import book from './content.json';
import foundations from './foundations.json';
import words from './vocabulary.json';
import course from './course.json';
export type Question = {
  id: string;
  chapter: number;
  level?: string;
  title: string;
  en: string;
  ru: string;
  check: string;
  mechanism: string;
  answer: string;
  translation: string;
  logic: string;
  weak: string;
  followups: string[][];
  task: string;
  solution: string;
  extra: string | null;
  sourceIds?: string[];
  attribution?: string;
  sourceQuestion?: string;
  reviewedAt?: string;
};
export type Chapter = {
  number: number;
  title: string;
  level?: string;
  goal: string;
  outcome: string;
  prereq: string;
  intro: string[];
  sources: string[];
  figures: string[];
  questionIds: string[];
};
export const questions: Question[] = [...foundations.questions, ...book.questions];
export const chapters: Chapter[] = [...foundations.chapters, ...book.chapters];
export const byId = Object.fromEntries(questions.map((q) => [q.id, q]));
export const vocabulary = words;
export const phrases = book.phrases;
export const cases = book.cases;
export const mocks = book.mocks;
export const practices = book.practices;
export const sources: Record<string, { title: string; url: string }> = book.sources;
export const allIds = [
  ...questions.map((q) => q.id),
  ...words.map((w) => w.id),
  ...phrases.map((p) => p.id),
  ...cases.map((c) => c.id),
  ...mocks.map((m) => m.id),
  ...course.lessons.map((l) => l.id),
];
export function chapterFor(id: string) {
  return chapters.find((c) => c.number === byId[id]?.chapter);
}
export function itemTitle(id: string): string {
  return (
    course.lessons.find((l) => l.id === id)?.title ??
    byId[id]?.title ??
    vocabulary.find((w) => w.id === id)?.term ??
    phrases.find((p) => p.id === id)?.en ??
    cases.find((c) => c.id === id)?.title ??
    mocks.find((m) => m.id === id)?.title ??
    id
  );
}
export function itemType(id: string): string {
  return id[0] === 'L'
    ? 'Модуль курса'
    : id[0] === 'W'
      ? 'Слово'
      : id[0] === 'E'
        ? 'Фраза'
        : id[0] === 'K'
          ? 'Кейс'
          : id[0] === 'M'
            ? 'Интервью'
            : id[0] === 'B'
              ? 'Основа'
              : 'Middle';
}
