export type Grade = 'again' | 'hint' | 'good';
export type Review = {
  stage: number;
  due: string;
  last: string;
  successes: string[];
  grade: Grade;
  attempts: number;
};
export type Attempt = {
  id: string;
  date: string;
  grade: Grade;
  technical?: number;
  english?: number;
};
export type Progress = {
  schema: 1;
  reviews: Record<string, Review>;
  drafts: Record<string, string>;
  attempts: Attempt[];
  activity: Record<string, number>;
  bookmarks: string[];
  goal: number;
  lessonSteps: Record<string, number[]>;
};
export const STORAGE_KEY = 'devops-quest.progress.v1';
export const intervals = [1, 3, 7, 14, 30];
export function blankProgress(): Progress {
  return {
    schema: 1,
    reviews: {},
    drafts: {},
    attempts: [],
    activity: {},
    bookmarks: [],
    goal: 3,
    lessonSteps: {},
  };
}
export function dayKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days, 12));
}
function isDay(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d, 12)) === s;
}
export function selectSession(
  ids: string[],
  state: Progress,
  limit = state.goal,
  today = dayKey(),
): string[] {
  const due = ids
    .filter((id) => state.reviews[id]?.due <= today)
    .sort(
      (a, b) =>
        state.reviews[a].due.localeCompare(state.reviews[b].due) ||
        state.reviews[a].stage - state.reviews[b].stage,
    );
  const fresh = ids.filter((id) => !state.reviews[id]);
  return [...due, ...fresh].slice(0, limit);
}
export function rate(
  state: Progress,
  id: string,
  grade: Grade,
  today = dayKey(),
  scores: { technical?: number; english?: number } = {},
): Progress {
  const prev = state.reviews[id];
  const successes = [...(prev?.successes ?? [])];
  const firstGoodToday = grade === 'good' && !successes.includes(today);
  if (firstGoodToday) successes.push(today);
  // Stages require distinct days. Repeated clicks today cannot manufacture durable recall.
  const stage =
    grade === 'again'
      ? 0
      : grade === 'hint'
        ? (prev?.stage ?? 0)
        : Math.min(5, (prev?.stage ?? 0) + (firstGoodToday ? 1 : 0));
  const due =
    grade === 'again'
      ? today
      : shiftDay(today, grade === 'hint' ? 1 : intervals[Math.max(0, stage - 1)]);
  const review: Review = {
    stage,
    due,
    last: today,
    successes: successes.slice(-40),
    grade,
    attempts: (prev?.attempts ?? 0) + 1,
  };
  const sameDay = state.attempts.some((a) => a.id === id && a.date === today);
  return {
    ...state,
    reviews: { ...state.reviews, [id]: review },
    attempts: [...state.attempts, { id, date: today, grade, ...scores }].slice(-4000),
    activity: { ...state.activity, [today]: (state.activity[today] ?? 0) + (sameDay ? 0 : 1) },
  };
}
export function streak(state: Progress, today = dayKey()): number {
  let key = state.activity[today] ? today : shiftDay(today, -1),
    count = 0;
  while (state.activity[key]) {
    count++;
    key = shiftDay(key, -1);
    if (count > 10000) break;
  }
  return count;
}
export function isEstablished(r?: Review): boolean {
  return !!r && r.stage >= 3 && r.successes.length >= 3;
}
export function parseProgress(raw: string): Progress {
  if (raw.length > 2_000_000) throw new Error('Файл слишком большой. Максимум — 2 МБ.');
  const d = JSON.parse(raw);
  if (!d || d.schema !== 1 || ![3, 5, 8].includes(d.goal))
    throw new Error('Неподдерживаемый формат прогресса.');
  const out = blankProgress();
  out.goal = d.goal;
  const idOk = (id: string) => /^(Q\d{3}|B\d{3}|W\d{3}|E\d{2}|K\d{2}|L\d{3}|M\d)$/.test(id);
  for (const key of ['reviews', 'drafts', 'activity']) {
    if (
      !d[key] ||
      typeof d[key] !== 'object' ||
      Array.isArray(d[key]) ||
      Object.keys(d[key]).length > 10000
    )
      throw new Error('Некорректные записи прогресса.');
  }
  for (const [id, value] of Object.entries(d.reviews)) {
    const r = value as Review;
    if (
      !idOk(id) ||
      !r ||
      !Number.isInteger(r.stage) ||
      r.stage < 0 ||
      r.stage > 5 ||
      !isDay(r.due) ||
      !isDay(r.last) ||
      !['again', 'hint', 'good'].includes(r.grade) ||
      !Number.isInteger(r.attempts) ||
      r.attempts < 1 ||
      r.attempts > 1_000_000 ||
      !Array.isArray(r.successes) ||
      r.successes.length > 40 ||
      !r.successes.every(isDay)
    )
      throw new Error('Некорректная карточка повторения.');
    out.reviews[id] = {
      stage: r.stage,
      due: r.due,
      last: r.last,
      grade: r.grade,
      attempts: r.attempts,
      successes: [...new Set(r.successes)],
    };
  }
  for (const [id, value] of Object.entries(d.drafts)) {
    if (!idOk(id) || typeof value !== 'string' || value.length > 12000)
      throw new Error('Некорректный черновик.');
    out.drafts[id] = value;
  }
  for (const [key, value] of Object.entries(d.activity)) {
    if (!isDay(key) || !Number.isInteger(value) || Number(value) < 0 || Number(value) > 10000)
      throw new Error('Некорректная история активности.');
    out.activity[key] = Number(value);
  }
  if (
    !Array.isArray(d.attempts) ||
    d.attempts.length > 4000 ||
    !Array.isArray(d.bookmarks) ||
    d.bookmarks.length > 1000
  )
    throw new Error('Некорректная история.');
  out.attempts = d.attempts.map((a: Attempt) => {
    if (
      !a ||
      !idOk(a.id) ||
      !isDay(a.date) ||
      !['again', 'hint', 'good'].includes(a.grade) ||
      [a.technical, a.english].some((v) => v !== undefined && ![0, 1, 2].includes(v))
    )
      throw new Error('Некорректная оценка.');
    return {
      id: a.id,
      date: a.date,
      grade: a.grade,
      ...(a.technical !== undefined ? { technical: a.technical } : {}),
      ...(a.english !== undefined ? { english: a.english } : {}),
    };
  });
  if (!d.bookmarks.every((id: unknown) => typeof id === 'string' && idOk(id)))
    throw new Error('Некорректные закладки.');
  out.bookmarks = [...new Set(d.bookmarks)] as string[];
  if (d.lessonSteps !== undefined) {
    if (
      !d.lessonSteps ||
      typeof d.lessonSteps !== 'object' ||
      Array.isArray(d.lessonSteps) ||
      Object.keys(d.lessonSteps).length > 1000
    )
      throw new Error('Некорректный маршрут курса.');
    for (const [id, steps] of Object.entries(d.lessonSteps)) {
      if (
        !/^L\d{3}$/.test(id) ||
        !Array.isArray(steps) ||
        steps.length > 4 ||
        !steps.every((n) => [0, 1, 2, 3].includes(n))
      )
        throw new Error('Некорректный шаг модуля.');
      out.lessonSteps[id] = [...new Set(steps)];
    }
  }
  return out;
}
