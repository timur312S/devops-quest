import test from 'node:test';
import assert from 'node:assert/strict';
import { ru } from '../src/locales/ru.ts';
import { en } from '../src/locales/en.ts';

const keys = Object.keys(ru).sort();

test('both interface locales contain the same nonempty messages and placeholders', () => {
  assert.deepEqual(Object.keys(en).sort(), keys);
  for (const key of keys) {
    for (const messages of [ru, en]) {
      assert.equal(typeof messages[key], 'string', key);
      assert.ok(messages[key].trim().length > 0, key);
    }
    const placeholders = (text) =>
      [...text.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((x) => x[1]).sort();
    assert.deepEqual(placeholders(en[key]), placeholders(ru[key]), key);
  }
});

test('English UI copy clearly discloses partial interface translation and Russian course content', () => {
  assert.match(en['language.contentNotice'], /Course content: Russian/);
  assert.match(en['language.contentNotice'], /translation: partial/);
  assert.match(en['meta.description'], /currently in Russian/);
  assert.match(ru['language.contentNotice'], /частичный/);
});

test('backup and error screens have matching action labels in both locales', () => {
  for (const key of [
    'backup.export',
    'backup.import',
    'backup.apply',
    'backup.cancel',
    'backup.invalid',
    'backup.downloadRecovery',
    'error.retry',
    'error.reload',
    'error.backup',
  ]) {
    assert.ok(en[key]);
    assert.ok(ru[key]);
    assert.notEqual(en[key], ru[key]);
  }
});

const readJson = async (path) => {
  const { readFile } = await import('node:fs/promises');
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
};

test('English pilot preserves the lesson shape, command text, quiz order and shared identifiers', async () => {
  const original = (await readJson('../src/week/chapters/linux.json'))[0];
  const translated = await readJson('../src/week/chapters-en/linux.json');
  assert.equal(translated.length, 1, 'only day 1 is translated in this pilot');
  const pilot = translated[0];
  function compareShape(before, after, path = 'lesson') {
    assert.equal(typeof after, typeof before, path);
    if (Array.isArray(before)) {
      assert.ok(Array.isArray(after), path);
      assert.equal(after.length, before.length, path);
      before.forEach((value, index) => compareShape(value, after[index], `${path}[${index}]`));
    } else if (before && typeof before === 'object') {
      assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), path);
      for (const key of Object.keys(before))
        compareShape(before[key], after[key], `${path}.${key}`);
    } else if (typeof before === 'string') {
      assert.ok(after.trim().length > 0, path);
    } else {
      assert.equal(after, before, path);
    }
  }
  compareShape(original, pilot);
  assert.equal(pilot.day, 1);
  assert.deepEqual(
    pilot.commands.map((command) => command.code),
    original.commands.map((command) => command.code),
  );
  assert.deepEqual(pilot.sources, original.sources);
  assert.deepEqual(
    pilot.words,
    original.words,
    'keep the existing bilingual vocabulary and examples',
  );
  assert.deepEqual(
    pilot.questions.map((question) => question.answer),
    [0, 1, 2, 1, 0],
  );
  assert.deepEqual(
    pilot.questions.map((question) => question.options[question.answer]),
    [
      'The command ran in a macOS environment',
      'Two processes with different PIDs',
      'A log',
      'The file was found in this file system',
      'No: it shares the kernel of its Linux host',
    ],
  );
  for (const key of ['en', 'ru', 'answer', 'translation', 'follow']) {
    assert.deepEqual(pilot.english[key], original.english[key], `bilingual interview field ${key}`);
  }
  for (const key of [
    'title',
    'lead',
    'goal',
    'prerequisite',
    'minutes',
    'example',
    'task',
    'variant',
    'solution',
  ]) {
    assert.notEqual(pilot[key], original[key], key);
    assert.doesNotMatch(pilot[key], /[А-Яа-яЁё]/, key);
  }
});
