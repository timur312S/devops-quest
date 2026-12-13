// Edited chapter JSON is authoritative; aggregate and navigation data are derived.
import { readFileSync, writeFileSync } from 'node:fs';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const phases = read('docs/curriculum/90-day-blueprint.json').phases;
const lessons = phases.flatMap((phase) => read(`src/week/chapters/${phase.id}.json`));
if (lessons.length !== 90 || lessons.some((lesson, i) => lesson.day !== i + 1)) {
  throw new Error('Expected 90 ordered, unique authored lessons. No files updated.');
}
for (const lesson of lessons) {
  if (
    lesson.questions.length !== 5 ||
    lesson.questions.some(
      (q) => !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length,
    )
  ) {
    throw new Error(`Invalid answer index in day ${lesson.day}. No files updated.`);
  }
}
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
save('src/week/content.json', lessons);
save(
  'src/curriculum/lesson-index.json',
  lessons.map((l) => ({ day: l.day, title: l.title, answers: l.questions.map((q) => q.answer) })),
);
console.log('Synced aggregate and answer index from 90 authored chapter lessons');

const english = phases.flatMap((phase) => read(`src/week/chapters-en/${phase.id}.json`));
if (english.length !== 90 || english.some((l, i) => l.day !== i + 1))
  throw new Error('Expected all90 English lessons in stable order.');
for (let i = 0; i < 90; i++) {
  if (
    JSON.stringify(english[i].questions.map((q) => q.answer)) !==
    JSON.stringify(lessons[i].questions.map((q) => q.answer))
  )
    throw new Error(`English quiz index mismatch day ${i + 1}`);
}
save(
  'src/curriculum/lesson-index.en.json',
  english.map((l) => ({ day: l.day, title: l.title, answers: l.questions.map((q) => q.answer) })),
);
