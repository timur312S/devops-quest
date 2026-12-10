// Stage the actual first Docker build stage without invoking a restricted daemon.
// This verifies build inputs on the host; it is not a container runtime test.
import { readFileSync, cpSync, mkdirSync, mkdtempSync, symlinkSync, rmSync } from 'node:fs';
import { resolve, join, isAbsolute, relative, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
const root = resolve(import.meta.dirname, '..');
const stage = mkdtempSync(join(tmpdir(), 'quest-build-context-'));
try {
  const firstStage = readFileSync(join(root, 'Dockerfile'), 'utf8').split(/^FROM /m)[1];
  if (!firstStage) throw new Error('No Docker build stage');
  for (const line of firstStage.split('\n').filter((x) => x.startsWith('COPY '))) {
    const items = line.slice(5).trim().split(/\s+/),
      target = items.pop();
    if (!target || items.some((x) => x.startsWith('--') || x.includes('*')))
      throw new Error('Unsupported COPY syntax; update this checker.');
    for (const item of items) {
      const from = resolve(root, item);
      const to = resolve(
        stage,
        target.endsWith('/') || items.length > 1 ? join(target, item.split('/').at(-1)) : target,
      );
      if (relative(root, from).startsWith('..') || !to.startsWith(stage + '/'))
        throw new Error('Unsafe COPY path');
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to, { recursive: true });
    }
  }
  symlinkSync(join(root, 'node_modules'), join(stage, 'node_modules'), 'dir');
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: stage,
    stdio: 'inherit',
    env: { ...process.env, APP_GIT_SHA: 'container-input-check' },
  });
  if (result.error || result.status !== 0)
    throw new Error('Docker first-stage inputs do not build on the host');
  console.log(
    'PASS: staged Docker COPY inputs build on this host. Docker daemon/runtime remains a separate check.',
  );
} finally {
  rmSync(stage, { recursive: true, force: true });
}
