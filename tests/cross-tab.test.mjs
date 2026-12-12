import test from 'node:test';
import assert from 'node:assert/strict';
import { needsProgressReload, SHARED_PROGRESS_KEYS } from '../src/cross-tab.ts';
import { STORAGE_KEY } from '../src/core.ts';
import { WEEK_KEY } from '../src/week/model.ts';
import { ATLAS_KEY } from '../src/atlas-model.ts';
import { REVIEW_KEY } from '../src/learning/engine.ts';
import { BACKUP_SNAPSHOT_KEY } from '../src/backup.ts';
test('other-tab restore and changes invalidate all progress sections, without language reloads', () => {
  assert.deepEqual(
    [...SHARED_PROGRESS_KEYS],
    [STORAGE_KEY, ATLAS_KEY, WEEK_KEY, REVIEW_KEY, BACKUP_SNAPSHOT_KEY],
  );
  for (const key of SHARED_PROGRESS_KEYS) {
    assert.equal(needsProgressReload(key, 'before', 'after'), true);
    assert.equal(needsProgressReload(key, null, 'after'), true);
    assert.equal(needsProgressReload(key, 'before', null), true);
    assert.equal(needsProgressReload(key, 'same', 'same'), false);
  }
  assert.equal(needsProgressReload('devops-practice.locale.v1', 'ru', 'en'), false);
  assert.equal(needsProgressReload('unrelated', 'before', 'after'), false);
  assert.equal(needsProgressReload(null, null, null), true);
});
