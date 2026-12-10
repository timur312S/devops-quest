import { configure } from './session.mjs';
try {
  const s = await configure(process.argv[2]);
  console.log(
    `Учебный upstream настроен на собственный app port ${s.appPort}. Теперь повтори запрос через proxy ${s.proxyPort}.`,
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
