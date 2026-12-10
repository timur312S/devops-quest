import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
let commit = process.env.APP_GIT_SHA || process.env.GITHUB_SHA || 'working-tree',
  dirty = true;
if (commit === 'working-tree') {
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    dirty = !!execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim();
  } catch {}
} else dirty = false;
writeFileSync(
  'public/version.json',
  JSON.stringify({ version, commit, dirty, builtAt: new Date().toISOString() }) + '\n',
);
