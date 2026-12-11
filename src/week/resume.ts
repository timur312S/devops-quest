import { parseWeek, WEEK_KEY } from './model.ts';
import type { WeekSection } from './model.ts';

export type CourseResume =
  { kind: 'new' } | { kind: 'saved'; day: number; section: WeekSection } | { kind: 'unavailable' };

// Read only: damaged or inaccessible storage must never be replaced by this preview.
export function readCourseResume(storage: { getItem(key: string): string | null }): CourseResume {
  try {
    const raw = storage.getItem(WEEK_KEY);
    if (raw === null) return { kind: 'new' };
    const { day, section } = parseWeek(raw);
    return { kind: 'saved', day, section };
  } catch {
    return { kind: 'unavailable' };
  }
}
export const courseStepLabels: Record<WeekSection, string> = {
  read: 'Понять',
  practice: 'Сделать',
  check: 'Проверить',
  english: 'Объяснить',
  review: 'Повторить',
};
