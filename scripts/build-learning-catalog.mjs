import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const rows = [],
  words = new Set();
const lessons = readdirSync('src/week/chapters')
  .filter((f) => f.endsWith('.json'))
  .flatMap((file) => read(`src/week/chapters/${file}`))
  .sort((a, b) => a.day - b.day);
for (const l of lessons) {
  rows.push({
    id: `D${String(l.day).padStart(3, '0')}`,
    kind: 'lesson',
    day: l.day,
    title: l.title,
    body: [l.lead, l.goal, ...l.sections.flatMap((s) => [s.title, ...s.body])].join(' '),
  });
  for (const w of l.words) {
    const key = w.en.trim().toLowerCase();
    if (words.has(key)) continue;
    words.add(key);
    rows.push({
      id: `term:${key}`,
      kind: 'word',
      day: l.day,
      title: w.en,
      body: `${w.ru} ${w.example}`,
      answer: w.ru,
      translation: '',
      logic: w.example,
    });
  }
}
for (const q of [...read('src/foundations.json').questions, ...read('src/content.json').questions])
  rows.push({
    id: q.id,
    kind: 'question',
    day: 0,
    title: q.title,
    body: `${q.en} ${q.ru}`,
    answer: q.answer,
    translation: q.translation,
    logic: q.logic,
  });
for (const w of read('src/vocabulary.json')) {
  const key = w.term.trim().toLowerCase();
  if (words.has(key)) continue;
  words.add(key);
  rows.push({
    id: `term:${key}`,
    kind: 'word',
    day: 0,
    title: w.term,
    body: `${w.ru} ${w.example}`,
    answer: w.ru,
    translation: w.translation,
    logic: w.example,
  });
}
const enLessons = new Map(
  readdirSync('src/week/chapters-en')
    .filter((f) => f.endsWith('.json'))
    .flatMap((file) => read(`src/week/chapters-en/${file}`))
    .map((l) => [l.day, l]),
);
if (enLessons.size !== 90)
  throw new Error(`English course coverage incomplete: ${enLessons.size}/90`);
const questions = new Map(
  [
    ...read('src/locales/foundations.en.json').questions,
    ...read('src/locales/book.en.json').questions,
  ].map((q) => [q.id, q]),
);
const definitions = {
  ...read('src/locales/extra-terms.en.json'),
  ...Object.fromEntries(
    read('src/locales/vocabulary.en.json').map((w) => [w.term.toLowerCase(), w.definition]),
  ),
};
const english = rows.map((row) => {
  if (row.kind === 'lesson') {
    const l = enLessons.get(row.day);
    return {
      ...row,
      title: l.title,
      body: [l.lead, l.goal, ...l.sections.flatMap((s) => [s.title, ...s.body])].join(' '),
    };
  }
  if (row.kind === 'question') {
    const q = questions.get(row.id);
    if (!q) throw new Error(`Missing EN question ${row.id}`);
    return { ...row, title: q.title, body: `${q.en} ${q.ru}`, logic: q.logic };
  }
  const definition = definitions[row.title.trim().toLowerCase()];
  if (!definition) throw new Error(`Missing English definition for ${row.title}`);
  return {
    ...row,
    body: `${definition} ${row.logic}`,
    answer: definition,
    translation: row.answer,
  };
});
writeFileSync('src/learning/catalog.json', JSON.stringify(rows, null, 2) + '\n');
writeFileSync('src/learning/catalog.en.json', JSON.stringify(english, null, 2) + '\n');
console.log(`Indexed ${rows.length} bilingual entries, ${words.size} shared term IDs`);
