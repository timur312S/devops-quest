import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const steps = [
  ['fmt', '-check', '-recursive', 'infra'],
  ...['infra/modules/static-site', 'infra/bootstrap', 'infra/environments/dev'].flatMap(
    (directory) => [
      [`-chdir=${directory}`, 'init', '-backend=false', '-input=false', '-lockfile=readonly'],
      [`-chdir=${directory}`, 'validate'],
    ],
  ),
  ['-chdir=infra/modules/static-site', 'test'],
];

console.log('Local Terraform checks only; no real plan, apply, destroy or AWS publishing.');
for (const args of steps) {
  console.log(`\nterraform ${args.join(' ')}`);
  const result = spawnSync('terraform', args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, TF_IN_AUTOMATION: 'true', TF_INPUT: 'false' },
  });
  if (result.error) console.error(result.error.message);
  if (result.error || result.status !== 0) {
    console.error('Checks did not complete. Read docs/verification.md; no success is recorded.');
    process.exit(result.status ?? 1);
  }
}
console.log(
  '\nFormatting, schema validation and mock tests passed. AWS deployment was not tested.',
);
