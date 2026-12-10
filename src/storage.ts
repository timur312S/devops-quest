import { blankProgress, parseProgress, STORAGE_KEY } from './core.ts';
import type { Progress } from './core.ts';
export const RECOVERY_KEY = STORAGE_KEY + '.recovery';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export function loadProgress(storage: Store): Progress {
  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
    return raw ? parseProgress(raw) : blankProgress();
  } catch {
    // Preserve a damaged or incompatible record before a fresh state can replace it.
    if (raw)
      try {
        if (!storage.getItem(RECOVERY_KEY)) storage.setItem(RECOVERY_KEY, raw);
      } catch {}
    return blankProgress();
  }
}
