import { pathToFileURL } from 'node:url';
export const fixtures = {
  12: {
    scope: 'Модель маршрутов: без policy routing и изменений ОС.',
    data: [
      '10.20.1.0/24 -> direct',
      '10.20.0.0/16 -> router-a',
      '0.0.0.0/0 -> router-b',
      'Выбери next hops для 10.20.1.9, 10.20.8.9, 192.0.2.9.',
    ],
    answers: ['direct', 'router-a', 'router-b'],
    why: 'Выбор: наиболее длинный совпадающий префикс /24, затем /16, затем default /0.',
  },
  13: {
    scope: 'Учебные наблюдения, не live DNS lookup.',
    data: [
      'A: имя не разрешается; известный прямой endpoint даёт 200.',
      'B: имя даёт ожидаемый IP; connect timeout.',
      'Ответы: dns или connection в порядке A,B.',
    ],
    answers: ['dns', 'connection'],
    why: 'A: исследовать resolver/запись. B: перейти к пути, фильтрации и listener выбранного IP.',
  },
  15: {
    scope: 'TLS fixture. Реальный TLS-сервер и trust store не меняются.',
    data: [
      'A: URL hostname=api.training.test, SAN=other.training.test, verification=name mismatch.',
      'B: TLS verified=true, HTTP status=403.',
      'Ответы: certificate или http-access в порядке A,B.',
    ],
    answers: ['certificate', 'http-access'],
    why: 'A: hostname/сертификат до обычного HTTP. B: прикладной HTTP-доступ после TLS.',
  },
  17: {
    scope: 'SSH fixture, без удалённого входа и реальных ключей.',
    data: [
      'A: handshake завершён, Permission denied (publickey).',
      'B: connect timeout до handshake.',
      'C: unexpected changed host key.',
      'Ответы: authentication, connection, host-identity в порядке A,B,C.',
    ],
    answers: ['authentication', 'connection', 'host-identity'],
    why: 'User authentication, путь соединения и host identity — разные этапы; не отключай проверки вместо расследования.',
  },
};
export function verifyFixture(day, answers) {
  const f = fixtures[day];
  if (!f) throw new Error('Поддерживаются fixture-дни 12,13,15,17.');
  return answers.length === f.answers.length && answers.every((a, i) => a === f.answers[i]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const day = Number(process.argv[2]),
    f = fixtures[day];
  if (!f) {
    console.error('Укажи день 12,13,15,17.');
    process.exitCode = 2;
  } else {
    console.log(f.scope + '\n' + f.data.join('\n'));
    if (process.argv[3] === '--answer') {
      const pass = verifyFixture(
        day,
        (process.argv[4] || '').split(',').map((s) => s.trim()),
      );
      console.log((pass ? 'PASS' : 'FAIL') + ' · ' + f.why);
      if (!pass) process.exitCode = 1;
    }
  }
}
