import { readFile, mkdtemp, writeFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkScenario } from '../../src/curriculum/case-core.ts';
const cases = JSON.parse(
  await readFile(new URL('../../src/curriculum/scenarios.json', import.meta.url), 'utf8'),
);
const [action, dayText, file] = process.argv.slice(2),
  day = Number(dayText),
  s = cases.find((s) => s.day === day);
try {
  if (!s) throw new Error('Укажи сценарий дня 19–90.');
  if (action === 'create') {
    const dir = await mkdtemp(join(tmpdir(), `quest-case-${day}-`));
    const path = join(dir, 'input.json');
    await writeFile(path, JSON.stringify(s.initial, null, 2) + '\n', { mode: 0o600 });
    console.log(path);
    console.log('Конфигурационная модель: файл можно редактировать; внешние API не вызываются.');
  } else if (action === 'check') {
    if (!file) throw new Error('Укажи INPUT_FILE из create.');
    if ((await stat(file)).size > 24000) throw new Error('Файл слишком большой.');
    const checks = checkScenario(s, await readFile(file, 'utf8'));
    for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} · ${c.label}`);
    if (checks.some((c) => !c.pass)) process.exitCode = 1;
    console.log('Проверены условия модели, не реальные облачные/cluster ресурсы.');
  } else
    throw new Error('Использование: node practice/cases/cli.mjs create DAY | check DAY INPUT_FILE');
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
