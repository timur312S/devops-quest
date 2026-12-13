import content from './role-interviews.json' with { type: 'json' };

export const ROLE_IDS = ['devops', 'developer', 'manager'] as const;
export type RoleId = (typeof ROLE_IDS)[number];
export type InterviewMode = 'practice' | 'mock';
export type SelfRating = -1 | 0 | 1 | 2;
export type Bilingual = { ru: string; en: string };
export type RoleQuestion = {
  id: string;
  question: Bilingual;
  sample: Bilingual;
  followup: Bilingual;
  criterion: Bilingual;
};
export const roleInterviews = content as {
  id: RoleId;
  title: Bilingual;
  questions: RoleQuestion[];
}[];
export const ROLE_ANSWER_LIMIT = 1500;
export const ROLE_FOLLOWUP_LIMIT = 1000;
export const ROLE_NOTE_LIMIT = 300;
export const ROLE_HISTORY_LIMIT = 5;
export type RoleResponse = {
  questionId: string;
  answer: string;
  followup: string;
  revealed: boolean;
  technical: SelfRating;
  english: SelfRating;
  technicalNote: string;
  englishNote: string;
};
export type RoleSession = {
  role: RoleId;
  mode: InterviewMode;
  started: boolean;
  index: number;
  stage: 'question' | 'followup' | 'review';
  responses: RoleResponse[];
  complete: boolean;
  finishedAt: string | null;
};
export type RoleInterviewsState = {
  selected: RoleId | 'network';
  sessions: Record<RoleId, RoleSession>;
  history: RoleSession[];
};
export function newRoleSession(role: RoleId, mode: InterviewMode = 'practice'): RoleSession {
  return {
    role,
    mode,
    started: false,
    index: 0,
    stage: 'question',
    complete: false,
    finishedAt: null,
    responses: roleInterviews
      .find((r) => r.id === role)!
      .questions.map((q) => ({
        questionId: q.id,
        answer: '',
        followup: '',
        revealed: false,
        technical: -1,
        english: -1,
        technicalNote: '',
        englishNote: '',
      })),
  };
}
export function newRoleInterviews(): RoleInterviewsState {
  return {
    selected: 'devops',
    sessions: {
      devops: newRoleSession('devops'),
      developer: newRoleSession('developer'),
      manager: newRoleSession('manager'),
    },
    history: [],
  };
}
export type RoleAction =
  | { type: 'start'; mode: InterviewMode }
  | { type: 'answer'; text: string }
  | { type: 'followup'; text: string }
  | { type: 'reveal' }
  | { type: 'rate'; kind: 'technical' | 'english'; rating: SelfRating }
  | { type: 'note'; kind: 'technicalNote' | 'englishNote'; text: string }
  | { type: 'next'; now: string };
const answered = (r: RoleResponse) => !!r.answer.trim() && !!r.followup.trim();
const rated = (r: RoleResponse) => r.technical >= 0 && r.english >= 0;
/** Explicit learner actions only. Ratings never infer competence or qualification. */
export function transitionRoleSession(session: RoleSession, action: RoleAction): RoleSession {
  if (session.complete) return session;
  if (action.type === 'start')
    return session.started ? session : { ...session, started: true, mode: action.mode };
  if (!session.started) return session;
  const current = session.responses[session.index];
  const change = (patch: Partial<RoleResponse>) => ({
    ...session,
    responses: session.responses.map((r, i) => (i === session.index ? { ...r, ...patch } : r)),
  });
  if (action.type === 'answer' && session.stage === 'question') {
    const answer = action.text.slice(0, ROLE_ANSWER_LIMIT);
    return change({ answer, revealed: !!answer.trim() && current.revealed });
  }
  if (action.type === 'followup' && session.stage === 'followup')
    return change({ followup: action.text.slice(0, ROLE_FOLLOWUP_LIMIT) });
  if (action.type === 'reveal' && current.answer.trim() && session.mode === 'practice')
    return change({ revealed: true });
  if (action.type === 'rate' && session.stage === 'review' && [-1, 0, 1, 2].includes(action.rating))
    return change({ [action.kind]: action.rating });
  if (action.type === 'note' && session.stage === 'review')
    return change({ [action.kind]: action.text.slice(0, ROLE_NOTE_LIMIT) });
  if (action.type !== 'next') return session;
  if (session.stage === 'question')
    return current.answer.trim() ? { ...session, stage: 'followup' } : session;
  if (session.stage === 'followup')
    return current.followup.trim() ? { ...session, stage: 'review' } : session;
  if (!answered(current) || !rated(current)) return session;
  if (session.index < 4) return { ...session, index: session.index + 1, stage: 'question' };
  if (!Number.isFinite(Date.parse(action.now)) || action.now.length > 40) return session;
  return { ...session, complete: true, finishedAt: action.now };
}
export function restartRoleInterview(
  state: RoleInterviewsState,
  role: RoleId,
): RoleInterviewsState {
  const session = state.sessions[role];
  return {
    ...state,
    sessions: { ...state.sessions, [role]: newRoleSession(role, session.mode) },
    history: session.complete
      ? [...state.history, session].slice(-ROLE_HISTORY_LIMIT)
      : state.history,
  };
}
/** Missing field migrates old Atlas backups; malformed new data is rejected. */
export function parseRoleInterviews(value: unknown): RoleInterviewsState {
  if (value === undefined) return newRoleInterviews();
  const fail = (): never => {
    throw new Error('Неверные данные ролевого интервью / Invalid role interview data.');
  };
  const object = (v: unknown): Record<string, unknown> =>
    v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : fail();
  const text = (v: unknown, max: number): string =>
    typeof v === 'string' && v.length <= max ? v : fail();
  const boolean = (v: unknown): boolean => (typeof v === 'boolean' ? v : fail());
  const rating = (v: unknown): SelfRating =>
    typeof v === 'number' && [-1, 0, 1, 2].includes(v) ? (v as SelfRating) : fail();
  function session(raw: unknown, expectedRole?: RoleId): RoleSession {
    const v = object(raw);
    const role = ROLE_IDS.includes(v.role as RoleId) ? (v.role as RoleId) : fail();
    if (expectedRole && role !== expectedRole) fail();
    if (
      (v.mode !== 'practice' && v.mode !== 'mock') ||
      (v.stage !== 'question' && v.stage !== 'followup' && v.stage !== 'review')
    )
      fail();
    if (typeof v.index !== 'number' || !Number.isInteger(v.index) || v.index < 0 || v.index > 4)
      fail();
    if (!Array.isArray(v.responses) || v.responses.length !== 5) fail();
    const template = newRoleSession(role);
    const responses = (v.responses as unknown[]).map((raw, i) => {
      const r = object(raw);
      if (r.questionId !== template.responses[i].questionId) fail();
      return {
        questionId: template.responses[i].questionId,
        answer: text(r.answer, ROLE_ANSWER_LIMIT),
        followup: text(r.followup, ROLE_FOLLOWUP_LIMIT),
        revealed: boolean(r.revealed),
        technical: rating(r.technical),
        english: rating(r.english),
        technicalNote: text(r.technicalNote, ROLE_NOTE_LIMIT),
        englishNote: text(r.englishNote, ROLE_NOTE_LIMIT),
      };
    });
    const result: RoleSession = {
      role,
      mode: v.mode as InterviewMode,
      stage: v.stage as RoleSession['stage'],
      index: v.index as number,
      started: boolean(v.started),
      complete: boolean(v.complete),
      responses,
      finishedAt: v.finishedAt === null ? null : text(v.finishedAt, 40),
    };
    if (result.finishedAt !== null && !Number.isFinite(Date.parse(result.finishedAt))) fail();
    const current = responses[result.index];
    if (responses.some((r) => r.revealed && !r.answer.trim())) fail();
    if (responses.slice(0, result.index).some((r) => !answered(r) || !rated(r))) fail();
    if (result.stage === 'question' && current.followup) fail();
    if (
      result.stage !== 'review' &&
      (current.technical !== -1 ||
        current.english !== -1 ||
        current.technicalNote ||
        current.englishNote)
    )
      fail();
    if (result.stage !== 'question' && !current.answer.trim()) fail();
    if (result.stage === 'review' && !current.followup.trim()) fail();
    if (
      result.complete &&
      (!result.started ||
        result.index !== 4 ||
        result.stage !== 'review' ||
        responses.some((r) => !answered(r) || !rated(r)))
    )
      fail();
    if (result.complete !== (result.finishedAt !== null)) fail();
    if (
      !result.started &&
      (result.index !== 0 ||
        result.stage !== 'question' ||
        responses.some(
          (r) =>
            r.answer ||
            r.followup ||
            r.revealed ||
            r.technical !== -1 ||
            r.english !== -1 ||
            r.technicalNote ||
            r.englishNote,
        ))
    )
      fail();
    if (
      responses
        .slice(result.index + 1)
        .some(
          (r) =>
            r.answer ||
            r.followup ||
            r.revealed ||
            r.technical !== -1 ||
            r.english !== -1 ||
            r.technicalNote ||
            r.englishNote,
        )
    )
      fail();
    if (result.mode === 'mock' && responses.some((r) => r.revealed)) fail();
    return result;
  }
  const v = object(value);
  if (![...ROLE_IDS, 'network'].includes(v.selected as RoleId)) fail();
  const sessions = object(v.sessions);
  if (!Array.isArray(v.history) || v.history.length > ROLE_HISTORY_LIMIT) fail();
  const history = (v.history as unknown[]).map((raw) => session(raw));
  if (history.some((s) => !s.complete)) fail();
  return {
    selected: v.selected as RoleInterviewsState['selected'],
    sessions: {
      devops: session(sessions.devops, 'devops'),
      developer: session(sessions.developer, 'developer'),
      manager: session(sessions.manager, 'manager'),
    },
    history,
  };
}
