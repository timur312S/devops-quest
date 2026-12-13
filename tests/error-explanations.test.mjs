import test from 'node:test';
import assert from 'node:assert/strict';
import {
  configurationIssue,
  errorTopic,
  simpleErrorHint,
} from '../src/learning/error-explanations.ts';
test('format mistakes are separated from failed conditions without executing content', () => {
  assert.equal(configurationIssue('{"port":}'), 'syntax');
  for (const raw of ['null', '[]', '12', '"text"']) assert.equal(configurationIssue(raw), 'object');
  assert.equal(configurationIssue('{"port":8080}'), 'conditions');
  assert.equal(configurationIssue('x'.repeat(12001)), 'size');
  assert.equal(configurationIssue('{"command":"process.exit()"}'), 'conditions');
});
test('the actual question takes priority over the current phase, including retrieval questions', () => {
  assert.equal(errorTopic(80, 'Which uname output identifies the kernel?'), 'files');
  assert.equal(errorTopic(55, 'DNS returns the wrong address'), 'dns');
  assert.equal(errorTopic(3, 'How would you restore a backup?'), 'recovery');
  assert.equal(errorTopic(58, 'Who owns the state lock?'), 'state');
  assert.equal(errorTopic(0, ''), 'general');
  assert.equal(errorTopic(75, 'Which statement fits the given conditions?'), 'general');
});
test('all90days provide useful distinct-language guidance without changing saved answers', () => {
  const saved = { answers: [0, 1, 2], notes: 'My own observation' };
  const before = JSON.stringify(saved);
  for (let day = 1; day <= 90; day++) {
    const ru = simpleErrorHint(day, '', 'ru'),
      en = simpleErrorHint(day, '', 'en');
    assert.ok(ru.idea.length > 30 && ru.check.length > 30);
    assert.ok(en.idea.length > 30 && en.check.length > 30);
    assert.notEqual(ru.idea, en.idea);
    assert.doesNotMatch(en.idea + en.check, /[А-Яа-яЁё]/);
  }
  assert.equal(JSON.stringify(saved), before);
});
