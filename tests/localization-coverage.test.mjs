import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const cyrillic = /[А-Яа-яЁё]/u;
const blueprint = read('docs/curriculum/90-day-blueprint.json');
const stableKeys = new Set([
  'id',
  'questionId',
  'questionIds',
  'sourceIds',
  'figures',
  'icon',
  'level',
  'diagram',
  'term',
  'terms',
]);
function shape(before, after, path = [], allowDefinition = false) {
  const label = path.join('.');
  if (Array.isArray(before)) {
    assert.ok(Array.isArray(after), label);
    assert.equal(after.length, before.length, label);
    before.forEach((value, index) => shape(value, after[index], [...path, index], allowDefinition));
  } else if (before !== null && typeof before === 'object') {
    assert.ok(after !== null && typeof after === 'object' && !Array.isArray(after), label);
    const extra = allowDefinition && path.length === 1 ? ['definition'] : [];
    assert.deepEqual(Object.keys(after).sort(), [...Object.keys(before), ...extra].sort(), label);
    for (const key of Object.keys(before)) {
      shape(before[key], after[key], [...path, key], allowDefinition);
      if (
        stableKeys.has(key) &&
        !(key === 'diagram' && typeof before[key] === 'object') &&
        !(key === 'level' && cyrillic.test(before[key]))
      )
        assert.deepEqual(after[key], before[key], label + '.' + key);
    }
    if (extra.length) {
      assert.equal(typeof after.definition, 'string', label + '.definition');
      assert.ok(after.definition.trim().length > 10, label + '.definition');
      assert.doesNotMatch(after.definition, cyrillic, label + '.definition');
    }
  } else if (typeof before === 'string') {
    assert.equal(typeof after, 'string', label);
    // Empty original fields remain legitimate; a populated field cannot disappear.
    if (before.trim()) assert.ok(after.trim().length > 0, label);
  } else {
    assert.deepEqual(after, before, label);
  }
}
function strings(value, visit, path = []) {
  if (Array.isArray(value)) value.forEach((item, index) => strings(item, visit, [...path, index]));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) strings(item, visit, [...path, key]);
  } else if (typeof value === 'string') visit(value, path);
}
function at(value, path) {
  return path.reduce((current, key) => current[key], value);
}
function isWeekBilingual(path) {
  return (
    (path[0] === 'english' && (path[1] === 'ru' || path[1] === 'translation')) ||
    (path[0] === 'english' && path[1] === 'follow' && path.length === 4 && path[3] === 1) ||
    (path[0] === 'words' && path.length === 3 && path[2] === 'ru')
  );
}

test('all 90 English lessons preserve recursive shape, stable data, executable commands and bibliography', () => {
  const translated = [];
  for (const phase of blueprint.phases) {
    const original = read(`src/week/chapters/${phase.id}.json`);
    const english = read(`src/week/chapters-en/${phase.id}.json`);
    shape(original, english, [phase.id]);
    assert.deepEqual(
      english.map((lesson) => lesson.day),
      original.map((lesson) => lesson.day),
    );
    for (let i = 0; i < original.length; i++) {
      const before = original[i],
        after = english[i];
      assert.deepEqual(after.sources, before.sources, 'sources day ' + before.day);
      for (const url of after.sources)
        assert.equal(new URL(url).protocol, 'https:', 'day ' + before.day);
      assert.deepEqual(
        after.commands.map((command) => command.code),
        before.commands.map((command) => command.code),
        'commands day ' + before.day,
      );
      assert.deepEqual(
        after.questions.map((question) => question.answer),
        before.questions.map((question) => question.answer),
        'answer indexes day ' + before.day,
      );
      strings(after, (text, path) => {
        if (isWeekBilingual(path) || (path[0] === 'commands' && path[2] === 'code')) {
          assert.equal(
            text,
            at(before, path),
            'preserved field day ' + before.day + ' ' + path.join('.'),
          );
          return;
        }
        // Day 1 intentionally teaches one bilingual working phrase. Only this exact
        // Russian segment is allowed; other untranslated phrase text still fails.
        const checked =
          before.day === 1 && path.join('.') === 'phrase'
            ? text.replace('— Сначала я бы проверил…', '')
            : text;
        assert.doesNotMatch(
          checked,
          cyrillic,
          'unexpected Russian day ' + before.day + ' ' + path.join('.'),
        );
      });
      translated.push(after);
    }
  }
  assert.deepEqual(
    translated.map((lesson) => lesson.day),
    Array.from({ length: 90 }, (_, i) => i + 1),
  );
});

function libraryBilingual(file, path) {
  if (file === 'vocabulary') return path.length === 2 && ['ru', 'translation'].includes(path[1]);
  if (file === 'book' || file === 'foundations') {
    if (path[0] === 'questions')
      return (
        (path.length === 3 && ['ru', 'translation'].includes(path[2])) ||
        (path[2] === 'followups' && path.length === 5 && path[4] === 1)
      );
    if (file === 'book' && path[0] === 'cases' && path.length === 3 && path[2] === 'ru')
      return true;
    if (file === 'book' && path[0] === 'mocks' && path.length === 3 && path[2] === 'translation')
      return true;
    if (file === 'book' && path[0] === 'phrases') return path.length === 3 && path[2] === 'ru';
    if (file === 'book' && path[0] === 'mocks')
      return ['questions', 'followups'].includes(path[2]) && path.length === 5 && path[4] === 1;
  }
  return false;
}
function libraryCode(file, path) {
  return (
    (file === 'course' && path[0] === 'lessons' && path.length === 3 && path[2] === 'command') ||
    (file === 'course' &&
      path[0] === 'lessons' &&
      path[2] === 'examples' &&
      path.length === 5 &&
      path[4] === 'code') ||
    (file === 'book' &&
      path[0] === 'practices' &&
      path[2] === 'blocks' &&
      path.length === 5 &&
      path[4] === 2)
  );
}
const sourceFiles = {
  book: 'src/content.json',
  foundations: 'src/foundations.json',
  course: 'src/course.json',
  vocabulary: 'src/vocabulary.json',
};
test('four library sidecars preserve structure and IDs, with explicit bilingual/code exceptions only', () => {
  for (const [name, path] of Object.entries(sourceFiles)) {
    const original = read(path),
      english = read(`src/locales/${name}.en.json`);
    shape(original, english, [], name === 'vocabulary');
    strings(english, (text, parts) => {
      if (libraryBilingual(name, parts) || libraryCode(name, parts)) {
        assert.equal(text, at(original, parts), name + ' preserved ' + parts.join('.'));
      } else {
        assert.doesNotMatch(text, cyrillic, name + ' unexpected Russian ' + parts.join('.'));
      }
    });
  }
});

test('translated library bibliography retains URLs and all course/question/chapter references resolve', () => {
  const book = read('src/locales/book.en.json');
  const original = read('src/content.json');
  const foundations = read('src/locales/foundations.en.json');
  const course = read('src/locales/course.en.json');
  assert.deepEqual(Object.keys(book.sources).sort(), Object.keys(original.sources).sort());
  for (const [id, source] of Object.entries(book.sources)) {
    assert.equal(source.url, original.sources[id].url, id);
    assert.equal(new URL(source.url).protocol, 'https:', id);
    assert.ok(source.title.trim(), id);
  }
  const questions = [...foundations.questions, ...book.questions];
  const ids = new Set(questions.map((question) => question.id));
  assert.equal(ids.size, questions.length, 'unique question IDs');
  for (const chapter of [...foundations.chapters, ...book.chapters]) {
    for (const id of chapter.questionIds) assert.ok(ids.has(id), 'chapter question ' + id);
    for (const id of chapter.sources) assert.ok(book.sources[id], 'chapter source ' + id);
  }
  for (const question of questions) {
    for (const id of question.sourceIds ?? []) assert.ok(book.sources[id], 'question source ' + id);
  }
  for (const lesson of course.lessons) {
    for (const id of lesson.questionIds) assert.ok(ids.has(id), 'module question ' + id);
  }
});

// This dictionary is indexed by normalized Russian source copy rather than IDs.
// Checking call sites makes a newly added literal fail instead of silently falling
// back to Russian in the English interface. Dynamic counters are tested via their
// constituent literal calls; technical terms/English strings do not need entries.
function literalText(source) {
  if (source.startsWith('"')) return JSON.parse(source);
  return JSON.parse(
    '"' +
      source
        .slice(1, -1)
        .replace(/\\'/g, "'")
        .replace(/(?<!\\)"/g, '\\"') +
      '"',
  );
}
test('library UI dictionary covers every static Russian tr() literal with non-Russian English copy', () => {
  const dictionary = read('src/locales/library.en.json');
  assert.ok(Object.keys(dictionary).length >= 422, 'retain the complete UI copy registry');
  for (const [key, text] of Object.entries(dictionary)) {
    assert.equal(key, key.replace(/\s+/g, ' ').trim(), 'normalized source key');
    assert.equal(typeof text, 'string', key);
    assert.ok(text.trim(), key);
    assert.doesNotMatch(text, cyrillic, key);
  }
  let checked = 0;
  for (const file of ['App.tsx', 'Course.tsx', 'Practice.tsx', 'Session.tsx', 'Grammar.tsx']) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
    for (const match of source.matchAll(/\btr\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*[,)]/g)) {
      const key = literalText(match[1]).replace(/\s+/g, ' ').trim();
      if (!cyrillic.test(key)) continue;
      checked++;
      assert.ok(Object.hasOwn(dictionary, key), file + ': missing UI translation ' + key);
    }
  }
  assert.ok(checked >= 300, 'inspect real library UI call sites');
});
