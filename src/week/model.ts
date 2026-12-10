import { blankProgress, parseProgress, rate, dayKey } from '../core.ts';
import type { Progress, Grade } from '../core.ts';
export const DAY_COUNT = 90;
export const lessonId = (day: number) => `L${String(day).padStart(3, '0')}`;
export const WEEK_KEY = 'devops-quest.week-one.v1';
export const sections = ['read', 'practice', 'check', 'english', 'review'] as const;
export type WeekSection = (typeof sections)[number];
export type DayWork = {
  answers: number[];
  checked: boolean;
  checkedOn: string;
  helped: boolean;
  notes: string;
  english: string;
  practice: boolean;
};
export type WeekState = {
  schema: 1;
  day: number;
  section: WeekSection;
  days: DayWork[];
  progress: Progress;
};
export function emptyDay(): DayWork {
  return {
    answers: [-1, -1, -1, -1, -1],
    checked: false,
    checkedOn: '',
    helped: false,
    notes: '',
    english: '',
    practice: false,
  };
}
export function newWeek(): WeekState {
  return {
    schema: 1,
    day: 1,
    section: 'read',
    days: Array.from({ length: DAY_COUNT }, emptyDay),
    progress: blankProgress(),
  };
}
export function passed(work: DayWork, correct: number[]): boolean {
  return work.checked && work.answers.every((a, i) => a === correct[i]);
}
export function gradeDay(
  state: WeekState,
  correct: number[],
  grade: Grade,
  today = dayKey(),
): WeekState {
  const work = state.days[state.day - 1];
  if (grade === 'good' && (!passed(work, correct) || work.checkedOn !== today))
    throw new Error('Для самостоятельного повторения нужен верный тест за сегодня.');
  const effective = grade === 'good' && work.helped ? 'hint' : grade;
  return { ...state, progress: rate(state.progress, lessonId(state.day), effective, today) };
}
export function parseWeek(raw: string): WeekState {
  if (raw.length > 5000000) throw new Error('Файл больше 5 МБ.');
  const d = JSON.parse(raw);
  if (
    !d ||
    d.schema !== 1 ||
    !Number.isInteger(d.day) ||
    d.day < 1 ||
    d.day > DAY_COUNT ||
    !sections.includes(d.section) ||
    !Array.isArray(d.days) ||
    ![7, 10, 18, DAY_COUNT].includes(d.days.length) ||
    d.day > d.days.length
  )
    throw new Error('Неверный формат курса.');
  const out = newWeek();
  out.day = d.day;
  out.section = d.section;
  out.progress = parseProgress(JSON.stringify(d.progress));
  for (const k of Object.keys(out.progress.reviews))
    if (!/^L\d{3}$/.test(k) || Number(k.slice(1)) < 1 || Number(k.slice(1)) > DAY_COUNT)
      throw new Error('Неизвестное повторение.');
  out.days = d.days.map((x: DayWork) => {
    if (
      !x ||
      !Array.isArray(x.answers) ||
      x.answers.length !== 5 ||
      !x.answers.every((a) => Number.isInteger(a) && a >= -1 && a <= 2) ||
      typeof x.checked !== 'boolean' ||
      (x.checkedOn !== undefined && typeof x.checkedOn !== 'string') ||
      (x.checkedOn &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(x.checkedOn) ||
          dayKey(new Date(x.checkedOn + 'T12:00:00')) !== x.checkedOn)) ||
      typeof x.helped !== 'boolean' ||
      typeof x.practice !== 'boolean' ||
      typeof x.notes !== 'string' ||
      typeof x.english !== 'string' ||
      x.notes.length > 6000 ||
      x.english.length > 4000
    )
      throw new Error('Повреждённые ответы или записи.');
    return {
      answers: [...x.answers],
      checked: x.checked,
      checkedOn: x.checkedOn || '',
      helped: x.helped,
      notes: x.notes,
      english: x.english,
      practice: x.practice && x.notes.trim().length >= 40,
    };
  });
  while (out.days.length < DAY_COUNT) out.days.push(emptyDay());
  return out;
}
