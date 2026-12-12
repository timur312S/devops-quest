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

export class ProgressImportError extends Error {
  readonly rollbackFailed = true;
}

export const BEFORE_IMPORT_KEY = STORAGE_KEY + '.before-import';
type ImportStore = Store & Pick<Storage, 'removeItem'>;

function restoreRaw(storage: ImportStore, key: string, raw: string | null) {
  if (storage.getItem(key) === raw) return;
  if (raw === null) storage.removeItem(key);
  else storage.setItem(key, raw);
  if (storage.getItem(key) !== raw) throw new Error('Хранилище не подтвердило запись.');
}
function rollbackImport(storage: ImportStore, before: [string | null, string | null]): boolean {
  let restored = true;
  for (const [index, key] of [STORAGE_KEY, BEFORE_IMPORT_KEY].entries()) {
    try {
      restoreRaw(storage, key, before[index]);
    } catch {
      restored = false;
    }
  }
  return restored;
}
function importFailure(
  storage: ImportStore,
  before: [string | null, string | null],
  error: unknown,
): never {
  const reason = error instanceof Error ? error.message : String(error);
  if (rollbackImport(storage, before))
    throw new Error(
      `Действие отменено. Прежний прогресс и предыдущая точка отмены сохранены. ${reason}`,
    );
  throw new ProgressImportError(
    `Не удалось безопасно вернуть все записи после ошибки. Не продолжай редактирование: скачай текущие данные и исходную резервную запись, затем перезагрузи приложение. ${reason}`,
  );
}

/** Write both backup and replacement before updating React state. Never erase recovery. */
export function replaceProgress(
  storage: ImportStore,
  current: Progress,
  incoming: Progress,
): Progress {
  const next = parseProgress(JSON.stringify(incoming));
  const previous = JSON.stringify(parseProgress(JSON.stringify(current)));
  const before: [string | null, string | null] = [
    storage.getItem(STORAGE_KEY),
    storage.getItem(BEFORE_IMPORT_KEY),
  ];
  try {
    restoreRaw(storage, BEFORE_IMPORT_KEY, previous);
    restoreRaw(storage, STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    importFailure(storage, before, error);
  }
  return next;
}

export function undoProgressImport(storage: ImportStore): Progress {
  const raw = storage.getItem(BEFORE_IMPORT_KEY);
  if (!raw) throw new Error('Резервная запись перед импортом не найдена.');
  const previous = parseProgress(raw);
  const before: [string | null, string | null] = [storage.getItem(STORAGE_KEY), raw];
  try {
    restoreRaw(storage, STORAGE_KEY, JSON.stringify(previous));
    // Consume the undo persistently: a reload must not resurrect an old reset point.
    restoreRaw(storage, BEFORE_IMPORT_KEY, null);
  } catch (error) {
    importFailure(storage, before, error);
  }
  return previous;
}
