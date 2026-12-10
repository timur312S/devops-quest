import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { readSession } from './session.mjs';
export function request(port, path, { method = 'GET', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path, method, headers, timeout: 2000 },
      (res) => {
        let text = '';
        res.on('data', (c) => {
          text += c;
          if (text.length > 10000) req.destroy(new Error('Response too large'));
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(text) });
          } catch {
            reject(new Error('Expected training JSON'));
          }
        });
      },
    );
    req.on('timeout', () => req.destroy(new Error('Request timeout')));
    req.on('error', reject);
    req.end(body);
  });
}
export async function runCheck(file, day) {
  const s = await readSession(file),
    checks = [];
  const health = await request(s.appPort, '/healthz');
  checks.push({
    label: 'Прямой app: 200 и ожидаемый JSON',
    pass:
      health.status === 200 &&
      health.body.status === 'ok' &&
      health.body.service === 'training-app',
  });
  if (day === 14) {
    const absent = await request(s.appPort, '/missing'),
      down = await request(s.appPort, '/down');
    const created = await request(s.appPort, '/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'checker-demo' }),
    });
    checks.push(
      {
        label: '404 для отсутствующего path',
        pass: absent.status === 404 && absent.body.error === 'not_found',
      },
      { label: 'Учебный 503 от app', pass: down.status === 503 },
      {
        label: '201 для учебного JSON без постоянной БД',
        pass:
          created.status === 201 &&
          created.body.name === 'checker-demo' &&
          created.body.trainingOnly === true,
      },
    );
  }
  if ([16, 18].includes(day)) {
    const health = await request(s.proxyPort, '/healthz');
    checks.push({
      label: 'Proxy path: 200 от training-app',
      pass: health.status === 200 && health.body.service === 'training-app',
    });
  }
  if (day === 18) {
    const denied = await request(s.proxyPort, '/private'),
      allowed = await request(s.proxyPort, '/private', {
        headers: { 'x-training-key': 'practice' },
      });
    checks.push(
      { label: '401 без учебного header', pass: denied.status === 401 },
      {
        label: '200 и нужный ресурс с учебным header',
        pass:
          allowed.status === 200 &&
          allowed.body.resource === 'private-demo' &&
          allowed.body.trainingOnly === true,
      },
    );
  }
  if (![11, 14, 16, 18].includes(day))
    throw new Error(
      'Этот checker поддерживает дни 11, 14, 16, 18; для остальных используй fixtures.mjs.',
    );
  return checks;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const checks = await runCheck(process.argv[2], Number(process.argv[3]));
    for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} · ${c.label}`);
    if (checks.some((c) => !c.pass)) process.exitCode = 1;
  } catch (e) {
    console.error(`Проверка не выполнена: ${e.message}`);
    process.exitCode = 1;
  }
}
