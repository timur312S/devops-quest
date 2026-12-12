/** Old in-memory state must never write over records restored in another tab. */
export const SHARED_PROGRESS_KEYS = [
  'devops-quest.progress.v1',
  'devops-quest.atlas.v1',
  'devops-quest.week-one.v1',
  'devops-quest.fsrs.v1',
  'devops-quest.backup.before-import.v1',
] as const;
export function needsProgressReload(
  key: string | null,
  previous: string | null,
  next: string | null,
): boolean {
  return key === null || (previous !== next && SHARED_PROGRESS_KEYS.some((item) => item === key));
}
