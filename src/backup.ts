import { parseProgress, STORAGE_KEY } from './core.ts';
import { ATLAS_KEY, parseAtlas } from './atlas-model.ts';
import { parseWeek, WEEK_KEY } from './week/model.ts';
import { parseDeck, REVIEW_KEY } from './learning/engine.ts';

export const BACKUP_SNAPSHOT_KEY = 'devops-quest.backup.before-import.v1';
export const BACKUP_LIMIT = 12_000_000;
export const backupSections = ['library', 'practicum', 'course', 'english'] as const;
export type BackupSection = (typeof backupSections)[number];
type Records = Record<BackupSection, string | null>;
export type AllBackup = {
  format: 'devops-practice-all-progress';
  version: 1;
  exportedAt: string;
  sections: Record<BackupSection, unknown | null>;
};
export type BackupStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const keys = {
  library: STORAGE_KEY,
  practicum: ATLAS_KEY,
  course: WEEK_KEY,
  english: REVIEW_KEY,
};
const parsers = {
  library: parseProgress,
  practicum: parseAtlas,
  course: parseWeek,
  english: parseDeck,
};
export class BackupTransactionError extends Error {
  rollbackFailed: boolean;
  constructor(message: string, rollbackFailed = false) {
    super(message);
    this.name = 'BackupTransactionError';
    this.rollbackFailed = rollbackFailed;
  }
}
function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function exactSections(value: unknown): value is Record<BackupSection, unknown> {
  return (
    isObject(value) &&
    Object.keys(value).length === backupSections.length &&
    backupSections.every((section) => Object.hasOwn(value, section))
  );
}
function readRecords(storage: BackupStorage): Records {
  return Object.fromEntries(backupSections.map((s) => [s, storage.getItem(keys[s])])) as Records;
}
function canonicalSections(input: Record<BackupSection, unknown>): AllBackup['sections'] {
  return Object.fromEntries(
    backupSections.map((s) => {
      if (input[s] === null) return [s, null];
      try {
        return [s, JSON.parse(JSON.stringify(parsers[s](JSON.stringify(input[s]))))];
      } catch {
        throw new Error(`Повреждён раздел «${s}». Данные не заменены.`);
      }
    }),
  ) as AllBackup['sections'];
}
export function parseAllBackup(raw: string): AllBackup {
  if (raw.length > BACKUP_LIMIT) throw new Error('Файл больше 12 МБ.');
  const data: unknown = JSON.parse(raw);
  if (
    !isObject(data) ||
    data.format !== 'devops-practice-all-progress' ||
    data.version !== 1 ||
    typeof data.exportedAt !== 'string' ||
    !Number.isFinite(+new Date(data.exportedAt)) ||
    !exactSections(data.sections)
  )
    throw new Error('Это не поддерживаемая общая резервная копия версии 1.');
  return {
    format: 'devops-practice-all-progress',
    version: 1,
    exportedAt: data.exportedAt,
    sections: canonicalSections(data.sections),
  };
}
export function exportAllProgress(storage: BackupStorage, now = new Date()): AllBackup {
  const records = readRecords(storage);
  const sections = Object.fromEntries(
    backupSections.map((s) => [s, records[s] === null ? null : JSON.parse(records[s]!)]),
  );
  return parseAllBackup(
    JSON.stringify({
      format: 'devops-practice-all-progress',
      version: 1,
      exportedAt: now.toISOString(),
      sections,
    }),
  );
}
function snapshot(records: Records): string {
  return JSON.stringify({ format: 'devops-practice-raw-snapshot', version: 1, records });
}
function parseSnapshot(raw: string): Records {
  if (raw.length > BACKUP_LIMIT * 2) throw new Error('Слишком большая резервная запись.');
  const data: unknown = JSON.parse(raw);
  if (
    !isObject(data) ||
    data.format !== 'devops-practice-raw-snapshot' ||
    data.version !== 1 ||
    !exactSections(data.records)
  )
    throw new Error('Повреждена резервная запись перед восстановлением.');
  const records = data.records;
  if (!backupSections.every((s) => records[s] === null || typeof records[s] === 'string'))
    throw new Error('Повреждена резервная запись перед восстановлением.');
  return data.records as Records;
}
function writeRecord(storage: BackupStorage, section: BackupSection, raw: string | null) {
  if (raw === null) storage.removeItem(keys[section]);
  else storage.setItem(keys[section], raw);
  if (storage.getItem(keys[section]) !== raw) throw new Error('Хранилище не подтвердило запись.');
}
function rollback(storage: BackupStorage, records: Records): boolean {
  let ok = true;
  for (const section of backupSections) {
    try {
      writeRecord(storage, section, records[section]);
    } catch {
      ok = false;
    }
  }
  return ok;
}
function applyRecords(storage: BackupStorage, target: Records, before: Records) {
  try {
    for (const section of backupSections) writeRecord(storage, section, target[section]);
  } catch {
    const restored = rollback(storage, before);
    throw new BackupTransactionError(
      restored
        ? 'Восстановление отменено: запись не удалась. Все прежние данные возвращены.'
        : 'Запись и возврат прежних данных не удались. Часть данных могла измениться. Не продолжай обучение: скачай резервную запись и перезагрузи страницу.',
      !restored,
    );
  }
}
export function restoreAllProgress(storage: BackupStorage, input: AllBackup): void {
  // Validate all four sections before even reading or writing the persistent snapshot.
  const backup = parseAllBackup(JSON.stringify(input));
  const before = readRecords(storage);
  const rawSnapshot = snapshot(before);
  parseSnapshot(rawSnapshot);
  try {
    storage.setItem(BACKUP_SNAPSHOT_KEY, rawSnapshot);
    if (storage.getItem(BACKUP_SNAPSHOT_KEY) !== rawSnapshot) throw new Error('Snapshot failed');
  } catch {
    throw new BackupTransactionError(
      'Замена отменена: не удалось сохранить резервную копию всех текущих данных. Освободи место или скачай данные перед новой попыткой.',
    );
  }
  const target = Object.fromEntries(
    backupSections.map((s) => [
      s,
      backup.sections[s] === null ? null : JSON.stringify(backup.sections[s]),
    ]),
  ) as Records;
  applyRecords(storage, target, before);
}
export function hasUndoSnapshot(storage: BackupStorage): boolean {
  const raw = storage.getItem(BACKUP_SNAPSHOT_KEY);
  if (raw === null) return false;
  parseSnapshot(raw);
  return true;
}
export function exportPreImportSnapshot(storage: BackupStorage): string {
  const raw = storage.getItem(BACKUP_SNAPSHOT_KEY);
  if (raw === null) throw new Error('Резервная запись не найдена.');
  parseSnapshot(raw);
  return raw;
}
export function undoAllRestore(storage: BackupStorage): void {
  const raw = exportPreImportSnapshot(storage);
  const target = parseSnapshot(raw);
  const before = readRecords(storage);
  applyRecords(storage, target, before);
  try {
    storage.removeItem(BACKUP_SNAPSHOT_KEY);
    if (storage.getItem(BACKUP_SNAPSHOT_KEY) !== null) throw new Error('Snapshot not removed');
  } catch {
    // Keep undo atomic as well: an unsuccessful cleanup must not silently swap datasets.
    const restored = rollback(storage, before);
    let snapshotKept = false;
    try {
      storage.setItem(BACKUP_SNAPSHOT_KEY, raw);
      snapshotKept = storage.getItem(BACKUP_SNAPSHOT_KEY) === raw;
    } catch {}
    throw new BackupTransactionError(
      restored && snapshotKept
        ? 'Отмена восстановления не завершена. Текущие данные возвращены, резервная запись сохранена.'
        : 'Не удалось завершить отмену и безопасный возврат. Скачай резервную запись и перезагрузи страницу.',
      !restored || !snapshotKept,
    );
  }
}
