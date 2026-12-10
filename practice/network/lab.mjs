import http from 'node:http';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const json = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Training-Service': 'devops-quest',
  });
  res.end(JSON.stringify(body));
};
function appHandler(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'GET') {
    if (path === '/healthz') return json(res, 200, { status: 'ok', service: 'training-app' });
    if (path === '/private')
      return req.headers['x-training-key'] === 'practice'
        ? json(res, 200, { resource: 'private-demo', trainingOnly: true })
        : json(res, 401, { error: 'training_header_required' });
    if (path === '/down') return json(res, 503, { error: 'training_unavailable' });
    if (path === '/items') return json(res, 200, { items: ['training'] });
    return json(res, 404, { error: 'not_found' });
  }
  if (req.method === 'POST' && path === '/items') {
    if (!req.headers['content-type']?.startsWith('application/json')) {
      req.resume();
      return json(res, 415, { error: 'json_required' });
    }
    let body = '',
      bytes = 0;
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > 4096) {
        if (!res.writableEnded) json(res, 413, { error: 'body_too_large' });
      } else body += chunk;
    });
    req.on('end', () => {
      if (res.writableEnded) return;
      try {
        const d = JSON.parse(body);
        if (!d || typeof d.name !== 'string' || !d.name.trim() || d.name.length > 80)
          throw new Error();
        json(res, 201, { name: d.name, trainingOnly: true });
      } catch {
        json(res, 400, { error: 'invalid_json_or_name' });
      }
    });
    return;
  }
  req.resume();
  return json(res, 405, { error: 'method_not_allowed' });
}
function port(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 65535) throw new Error('Port must be 0..65535');
  return n;
}
function listen(server, p) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(p, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });
}
async function close(server) {
  if (!server.listening) return;
  await new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });
}
export async function startLab({ appPort = 8091, proxyPort = 8092 } = {}) {
  const app = http.createServer({ headersTimeout: 3000, requestTimeout: 3000 }, appHandler);
  const root = await mkdtemp(join(tmpdir(), 'quest-network-'));
  const config = join(root, 'config.json'),
    sessionFile = join(root, 'session.json');
  let proxy;
  try {
    await listen(app, port(appPort));
    const actualApp = app.address().port;
    await writeFile(config, JSON.stringify({ upstreamPort: 0 }) + '\n', { mode: 0o600 });
    proxy = http.createServer({ headersTimeout: 3000, requestTimeout: 3000 }, async (req, res) => {
      if (req.method !== 'GET') {
        req.resume();
        return json(res, 405, { error: 'proxy_get_only' });
      }
      let d;
      try {
        const raw = await readFile(config, 'utf8');
        if (raw.length > 1000) throw new Error();
        d = JSON.parse(raw);
        if (![0, actualApp].includes(d.upstreamPort)) throw new Error();
      } catch {
        return json(res, 500, { error: 'invalid_training_config' });
      }
      if (d.upstreamPort === 0) return json(res, 502, { error: 'upstream_not_configured' });
      // Destination is fixed to this lab's own app; no arbitrary forward-proxy target.
      const upstream = http.get(
        {
          hostname: '127.0.0.1',
          port: actualApp,
          path: new URL(req.url, 'http://localhost').pathname,
          headers: { 'x-training-key': req.headers['x-training-key'] || '' },
          timeout: 1000,
        },
        (reply) => {
          res.writeHead(reply.statusCode, {
            'Content-Type': reply.headers['content-type'] || 'application/json',
            'X-Training-Proxy': 'node-demo',
            'Cache-Control': 'no-store',
          });
          reply.pipe(res);
        },
      );
      upstream.on('timeout', () => upstream.destroy(new Error('upstream timeout')));
      upstream.on('error', () => {
        if (!res.headersSent) json(res, 502, { error: 'upstream_connection_failed' });
        else res.destroy();
      });
      res.on('close', () => upstream.destroy());
    });
    await listen(proxy, port(proxyPort));
    const session = {
      kind: 'devops-quest-network-v1',
      pid: process.pid,
      appPort: actualApp,
      proxyPort: proxy.address().port,
    };
    await writeFile(sessionFile, JSON.stringify(session, null, 2) + '\n', { mode: 0o600 });
    return {
      ...session,
      root,
      sessionFile,
      appUrl: `http://127.0.0.1:${session.appPort}`,
      proxyUrl: `http://127.0.0.1:${session.proxyPort}`,
      stop: async () => {
        await close(proxy);
        await close(app);
      },
    };
  } catch (e) {
    if (proxy) await close(proxy);
    await close(app);
    throw e;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const lab = await startLab({
      appPort: process.env.QUEST_NET_PORT ?? 8091,
      proxyPort: process.env.QUEST_PROXY_PORT ?? 8092,
    });
    console.log(
      JSON.stringify({
        service: lab.kind,
        pid: lab.pid,
        appUrl: lab.appUrl,
        proxyUrl: lab.proxyUrl,
        sessionFile: lab.sessionFile,
      }),
    );
    for (const signal of ['SIGINT', 'SIGTERM'])
      process.once(signal, async () => {
        await lab.stop();
        process.exit(0);
      });
  } catch (e) {
    console.error(
      `Lab not started: ${e.message}. If the port is busy, use QUEST_NET_PORT=0 QUEST_PROXY_PORT=0 for assigned ports.`,
    );
    process.exitCode = 1;
  }
}
