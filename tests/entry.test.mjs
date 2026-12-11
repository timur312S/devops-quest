import test from 'node:test';
import assert from 'node:assert/strict';
import { newWeek } from '../src/week/model.ts';
import { enterCourse } from '../src/week/entry.ts';

test('opening a specific lesson or stage preserves every saved answer and note', () => {
  const state = newWeek();
  state.days[0].notes = 'Evidence from my own training project.';
  state.days[72].english = 'The scheduler selects a node for a pending Pod.';
  const before = JSON.stringify(state);
  const target = enterCourse(state, { day: 73, section: 'english' });
  assert.equal(target.day, 73);
  assert.equal(target.section, 'english');
  assert.equal(target.days, state.days);
  assert.equal(target.progress, state.progress);
  assert.equal(JSON.stringify(state), before);
  assert.equal(enterCourse(target, { day: 90 }).section, 'read');
});
test('invalid lesson navigation is refused without modifying existing progress', () => {
  const state = newWeek();
  const before = JSON.stringify(state);
  for (const entry of [{ day: 0 }, { day: 91 }, { day: 1.5 }, { day: 1, section: 'invalid' }])
    assert.throws(() => enterCourse(state, entry));
  assert.equal(JSON.stringify(state), before);
});
