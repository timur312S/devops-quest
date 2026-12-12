import test from 'node:test';
import assert from 'node:assert/strict';
import { blankProgress, STORAGE_KEY } from '../src/core.ts';
import {
  replaceProgress,
  undoProgressImport,
  BEFORE_IMPORT_KEY,
  RECOVERY_KEY,
} from '../src/storage.ts';
function setup(failKey) {
  const original = blankProgress();
  original.drafts.Q001 = 'Original notes';
  const map = new Map([
    [STORAGE_KEY, JSON.stringify(original)],
    [RECOVERY_KEY, 'damaged raw record'],
  ]);
  const store = {
    getItem: (k) => map.get(k) ?? null,
    setItem(k, v) {
      if (k === failKey) throw new Error('quota');
      map.set(k, v);
    },
    removeItem(k) {
      if (k === failKey) throw new Error('quota');
      map.delete(k);
    },
  };
  return { original, map, store };
}
test('library import preserves prior notes, supports undo and never overwrites recovery', () => {
  const { original, map, store } = setup();
  const incoming = blankProgress();
  incoming.drafts.Q001 = 'Imported notes';
  assert.deepEqual(replaceProgress(store, original, incoming), incoming);
  assert.deepEqual(JSON.parse(map.get(BEFORE_IMPORT_KEY)), original);
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), incoming);
  assert.deepEqual(undoProgressImport(store), original);
  assert.equal(map.get(RECOVERY_KEY), 'damaged raw record');
});
test('library import does not replace original when snapshot or replacement write fails', () => {
  for (const failure of [BEFORE_IMPORT_KEY, STORAGE_KEY]) {
    const { original, map, store } = setup(failure);
    assert.throws(() => replaceProgress(store, original, blankProgress()), /quota/);
    assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), original);
  }
});
test('invalid incoming or undo snapshots never replace current progress', () => {
  const { original, map, store } = setup();
  assert.throws(() => replaceProgress(store, original, { ...blankProgress(), goal: 999 }));
  assert.equal(map.has(BEFORE_IMPORT_KEY), false);
  map.set(BEFORE_IMPORT_KEY, '{broken');
  assert.throws(() => undoProgressImport(store));
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), original);
});

test('undo is consumed persistently and cannot reset new work after reopening', () => {
  const { original, map, store } = setup();
  replaceProgress(store, original, blankProgress());
  undoProgressImport(store);
  assert.equal(map.has(BEFORE_IMPORT_KEY), false);
  const edited = blankProgress();
  edited.drafts.Q001 = 'New notes after undo';
  map.set(STORAGE_KEY, JSON.stringify(edited));
  assert.throws(() => undoProgressImport(store), /не найдена/);
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), edited);
});

test('a failed later replacement keeps the previous successful import undo point', () => {
  const { original, map, store } = setup();
  const imported = blankProgress();
  imported.drafts.Q001 = 'First imported answer';
  replaceProgress(store, original, imported);
  const previousUndo = map.get(BEFORE_IMPORT_KEY);
  const normalSet = store.setItem;
  store.setItem = (key, value) => {
    if (key === STORAGE_KEY) throw new Error('quota');
    normalSet(key, value);
  };
  assert.throws(() => replaceProgress(store, imported, blankProgress()), /сохранены/);
  assert.equal(map.get(BEFORE_IMPORT_KEY), previousUndo);
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), imported);
});

test('failed undo snapshot cleanup returns current work and leaves undo available', () => {
  const { original, map, store } = setup();
  const imported = blankProgress();
  imported.drafts.Q001 = 'Imported answer';
  replaceProgress(store, original, imported);
  store.removeItem = () => {
    throw new Error('cleanup failed');
  };
  assert.throws(() => undoProgressImport(store), /сохранены/);
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), imported);
  assert.deepEqual(JSON.parse(map.get(BEFORE_IMPORT_KEY)), original);
});

test('a silently ignored snapshot write cannot replace progress', () => {
  const { original, map, store } = setup();
  const normalSet = store.setItem;
  store.setItem = (key, value) => {
    if (key !== BEFORE_IMPORT_KEY) normalSet(key, value);
  };
  assert.throws(() => replaceProgress(store, original, blankProgress()), /сохранены/);
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)), original);
});

test('failed cleanup and rollback are reported explicitly instead of claiming success', () => {
  const { original, map, store } = setup();
  const imported = blankProgress();
  imported.drafts.Q001 = 'Imported answer';
  replaceProgress(store, original, imported);
  let rollback = false;
  store.removeItem = () => {
    rollback = true;
    throw new Error('cleanup failed');
  };
  const normalSet = store.setItem;
  store.setItem = (key, value) => {
    if (rollback && key === STORAGE_KEY) throw new Error('rollback failed');
    normalSet(key, value);
  };
  assert.throws(() => undoProgressImport(store), /Не продолжай редактирование/);
  assert.equal(map.get(RECOVERY_KEY), 'damaged raw record');
  assert.deepEqual(JSON.parse(map.get(BEFORE_IMPORT_KEY)), original);
});
