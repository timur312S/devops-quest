export type LearningEntry = { tab?: 'search' | 'review'; day?: number; words?: string[] };
export const termId = (word: string) => `term:${word.trim().toLowerCase()}`;
