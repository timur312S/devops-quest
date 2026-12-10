import { readFile, realpath, lstat, writeFile, rename } from 'node:fs/promises';
import { dirname, basename, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
export async function readSession(file) {
  if (!file) throw new Error('Укажи SESSION_FILE из startup lab.');
  const path = resolve(file),
    root = dirname(path);
  if (
    basename(path) !== 'session.json' ||
    !basename(root).startsWith('quest-network-') ||
    (await lstat(root)).isSymbolicLink() ||
    (await realpath(dirname(root))) !== (await realpath(tmpdir())) ||
    (await lstat(path)).isSymbolicLink()
  )
    throw new Error('Разрешён только session.json временной учебной сессии.');
  const raw = await readFile(path, 'utf8');
  if (raw.length > 2000) throw new Error('Некорректная сессия.');
  const d = JSON.parse(raw);
  if (
    d.kind !== 'devops-quest-network-v1' ||
    ![d.appPort, d.proxyPort].every((p) => Number.isInteger(p) && p > 0 && p <= 65535) ||
    d.appPort === d.proxyPort
  )
    throw new Error('Некорректная сессия.');
  return { ...d, root };
}
export async function configure(file) {
  const s = await readSession(file),
    temp = join(s.root, 'config.next.json');
  await writeFile(temp, JSON.stringify({ upstreamPort: s.appPort }) + '\n', { mode: 0o600 });
  await rename(temp, join(s.root, 'config.json'));
  return s;
}
