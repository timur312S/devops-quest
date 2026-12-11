import test from 'node:test';
import assert from 'node:assert/strict';
import { newWeek, WEEK_KEY } from '../src/week/model.ts';
import { readCourseResume, courseStepLabels } from '../src/week/resume.ts';

test('course resume reflects actual saved day and stage without changing progress', () => {
  const state = newWeek();
  state.day = 73;
  state.section = 'english';
  state.days[72].english = 'In my training project, I verified the service endpoints.';
  const raw = JSON.stringify(state);
  const storage = {
    getItem: (key) => {
      assert.equal(key, WEEK_KEY);
      return raw;
    },
  };
  assert.deepEqual(readCourseResume(storage), { kind: 'saved', day: 73, section: 'english' });
  assert.equal(courseStepLabels.english, 'Объяснить');
  assert.equal(JSON.stringify(state), raw);
});

test('missing, damaged and blocked storage produce honest resume states', () => {
  assert.deepEqual(readCourseResume({ getItem: () => null }), { kind: 'new' });
  for (const raw of ['null', '{}', 'invalid', JSON.stringify({ ...newWeek(), day: 91 })]) {
    assert.deepEqual(readCourseResume({ getItem: () => raw }), { kind: 'unavailable' });
  }
  assert.deepEqual(
    readCourseResume({
      getItem: () => {
        throw new Error('blocked');
      },
    }),
    { kind: 'unavailable' },
  );
});
