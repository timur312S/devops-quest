import { DAY_COUNT, sections } from './model.ts';
import type { WeekState, WeekSection } from './model.ts';
export type CourseEntry = { day: number; section?: WeekSection };
export function enterCourse(state: WeekState, entry: CourseEntry): WeekState {
  if (
    !Number.isInteger(entry.day) ||
    entry.day < 1 ||
    entry.day > DAY_COUNT ||
    (entry.section !== undefined && !sections.includes(entry.section))
  ) {
    throw new Error('Неизвестное занятие или этап курса.');
  }
  return { ...state, day: entry.day, section: entry.section ?? 'read' };
}
