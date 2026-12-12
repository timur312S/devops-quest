import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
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
for (const q of [
  ...read('src/foundations.json').questions,
  ...read('src/content.json').questions,
]) {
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
}
for (const w of read('src/vocabulary.json')) {
  if (words.has(w.term.toLowerCase())) continue;
  words.add(w.term.toLowerCase());
  rows.push({
    id: `term:${w.term.trim().toLowerCase()}`,
    kind: 'word',
    day: 0,
    title: w.term,
    body: `${w.ru} ${w.example}`,
    answer: w.ru,
    translation: w.translation,
    logic: w.example,
  });
}
writeFileSync('src/learning/catalog.json', JSON.stringify(rows, null, 2) + '\n');
console.log(`Indexed ${rows.length} entries, ${words.size} unique terms`);
