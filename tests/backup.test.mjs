import test from 'node:test';
import assert from 'node:assert/strict';
import { blankProgress, STORAGE_KEY } from '../src/core.ts';
import { newAtlas, ATLAS_KEY } from '../src/atlas-model.ts';
import { newWeek, WEEK_KEY } from '../src/week/model.ts';
import { emptyDeck, rateTerm, terms, Rating, REVIEW_KEY } from '../src/learning/engine.ts';
import {
  BACKUP_SNAPSHOT_KEY,
  BackupTransactionError,
  exportAllProgress,
  parseAllBackup,
  restoreAllProgress,
  undoAllRestore,
  hasUndoSnapshot,
  exportPreImportSnapshot,
} from '../src/backup.ts';

const keys = [STORAGE_KEY, ATLAS_KEY, WEEK_KEY, REVIEW_KEY];
function memory(entries = []) {
  const values = new Map(entries);
  const writes = [];
  return {
    values,
    writes,
    hook: undefined,
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      this.hook?.('set', key, value);
      writes.push(['set', key]);
      values.set(key, value);
    },
    removeItem(key) {
      this.hook?.('remove', key);
      writes.push(['remove', key]);
      values.delete(key);
    },
  };
}
function sample() {
  const course = newWeek();
  course.day = 73;
  course.section = 'english';
  course.days[72].english = 'In my training project, I checked the endpoints.';
  const library = blankProgress();
  library.drafts.Q105 = 'My own explanation';
  const atlas = newAtlas();
  atlas.interview.answers[0] = 'I would check the published port first.';
  const english = rateTerm(emptyDeck(), terms[0].id, Rating.Good, new Date('2026-12-12T12:00:00Z'));
  return memory([
    [STORAGE_KEY, JSON.stringify(library)],
    [ATLAS_KEY, JSON.stringify(atlas)],
    [WEEK_KEY, JSON.stringify(course)],
    [REVIEW_KEY, JSON.stringify(english)],
  ]);
}
function records(store) {
  return keys.map((key) => store.getItem(key));
}

test('one backup validates and restores four sections, stable IDs and actual FSRS dates', () => {
  const source = sample();
  const before = records(source);
  const backup = exportAllProgress(source, new Date('2026-12-12T13:00:00Z'));
  const parsed = parseAllBackup(JSON.stringify(backup));
  const target = memory();
  restoreAllProgress(target, parsed);
  assert.equal(JSON.parse(target.getItem(WEEK_KEY)).day, 73);
  assert.equal(JSON.parse(target.getItem(STORAGE_KEY)).drafts.Q105, 'My own explanation');
  assert.equal(
    JSON.parse(target.getItem(ATLAS_KEY)).interview.answers[0],
    'I would check the published port first.',
  );
  assert.equal(
    JSON.parse(target.getItem(REVIEW_KEY)).cards[terms[0].id].due,
    backup.sections.english.cards[terms[0].id].due,
  );
  assert.deepEqual(exportAllProgress(target, new Date(backup.exportedAt)), backup);
  assert.deepEqual(records(source), before);
  assert.equal(hasUndoSnapshot(target), true);
});

test('empty sections restore real absence and undo restores byte-for-byte originals across sessions', () => {
  const target = sample();
  const before = records(target);
  restoreAllProgress(target, exportAllProgress(memory()));
  assert.deepEqual(records(target), [null, null, null, null]);
  // Undo only uses persisted records, not in-memory React state.
  const reopened = memory([...target.values]);
  undoAllRestore(reopened);
  assert.deepEqual(records(reopened), before);
  assert.equal(hasUndoSnapshot(reopened), false);
});

test('invalid section, unknown keys and future backup versions cannot cause any writes', () => {
  const backup = exportAllProgress(sample());
  const target = sample();
  const before = records(target);
  for (const invalid of [
    { ...backup, version: 2 },
    { ...backup, sections: { ...backup.sections, unknown: {} } },
    { ...backup, sections: { ...backup.sections, english: {} } },
    { ...backup, sections: { ...backup.sections, course: null, practicum: {} } },
  ]) {
    assert.throws(() => restoreAllProgress(target, invalid));
    assert.deepEqual(records(target), before);
    assert.equal(target.writes.length, 0);
  }
});

test('failure to persist the pre-import snapshot prevents replacing any current record', () => {
  const target = sample();
  const before = records(target);
  target.hook = (_action, key) => {
    if (key === BACKUP_SNAPSHOT_KEY) throw new Error('quota');
  };
  assert.throws(
    () => restoreAllProgress(target, exportAllProgress(memory())),
    /не удалось сохранить резервную/,
  );
  assert.deepEqual(records(target), before);
  assert.equal(target.writes.length, 0);
});

test('a silently ignored snapshot write is also refused before progress changes', () => {
  const target = sample();
  const before = records(target);
  const normalSet = target.setItem;
  target.setItem = function (key, value) {
    if (key !== BACKUP_SNAPSHOT_KEY) normalSet.call(this, key, value);
  };
  assert.throws(() => restoreAllProgress(target, exportAllProgress(memory())));
  assert.deepEqual(records(target), before);
});

test('partial import failure rolls all sections back and leaves recovery records untouched', () => {
  const target = sample();
  target.values.set(WEEK_KEY + '.recovery', 'original damaged recovery');
  const before = records(target);
  let fail = true;
  target.hook = (action, key) => {
    if (action === 'remove' && key === WEEK_KEY && fail) {
      fail = false;
      throw new Error('storage failed');
    }
  };
  assert.throws(
    () => restoreAllProgress(target, exportAllProgress(memory())),
    (e) => e instanceof BackupTransactionError && !e.rollbackFailed,
  );
  assert.deepEqual(records(target), before);
  assert.equal(target.getItem(WEEK_KEY + '.recovery'), 'original damaged recovery');
  assert.equal(hasUndoSnapshot(target), true);
});

test('rollback failure is explicitly fatal and keeps a downloadable original snapshot', () => {
  const target = sample();
  const before = records(target);
  let rollingBack = false;
  target.hook = (action, key) => {
    if (action === 'remove' && key === WEEK_KEY) {
      rollingBack = true;
      throw new Error('import failed');
    }
    if (rollingBack && action === 'set' && key === STORAGE_KEY) throw new Error('rollback failed');
  };
  assert.throws(
    () => restoreAllProgress(target, exportAllProgress(memory())),
    (e) =>
      e instanceof BackupTransactionError &&
      e.rollbackFailed &&
      /Часть данных могла измениться/.test(e.message),
  );
  const snapshot = JSON.parse(exportPreImportSnapshot(target));
  assert.deepEqual(Object.values(snapshot.records), before);
});

test('undo can preserve original malformed data without deleting its recovery record', () => {
  const target = sample();
  target.values.set(WEEK_KEY, '{original damaged data');
  target.values.set(WEEK_KEY + '.recovery', 'older recovery');
  const before = records(target);
  assert.throws(() => exportAllProgress(target));
  restoreAllProgress(target, exportAllProgress(sample()));
  undoAllRestore(target);
  assert.deepEqual(records(target), before);
  assert.equal(target.getItem(WEEK_KEY + '.recovery'), 'older recovery');
});

test('failed undo cleanup returns current data and retains the original undo snapshot', () => {
  const target = sample();
  restoreAllProgress(target, exportAllProgress(memory()));
  const current = records(target);
  const snapshot = exportPreImportSnapshot(target);
  target.hook = (action, key) => {
    if (action === 'remove' && key === BACKUP_SNAPSHOT_KEY) throw new Error('cleanup failed');
  };
  assert.throws(
    () => undoAllRestore(target),
    (e) => e instanceof BackupTransactionError && !e.rollbackFailed,
  );
  assert.deepEqual(records(target), current);
  assert.equal(exportPreImportSnapshot(target), snapshot);
});

test('missing or malformed undo snapshots are refused before replacing records', () => {
  const target = sample();
  const before = records(target);
  assert.equal(hasUndoSnapshot(target), false);
  assert.throws(() => undoAllRestore(target));
  target.values.set(
    BACKUP_SNAPSHOT_KEY,
    JSON.stringify({
      format: 'devops-practice-raw-snapshot',
      version: 1,
      records: { library: null },
    }),
  );
  assert.throws(() => undoAllRestore(target));
  assert.deepEqual(records(target), before);
  assert.equal(target.writes.length, 0);
});
