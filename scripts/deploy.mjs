import { execFileSync } from 'node:child_process';
import { publish } from './deployment.mjs';
const result = publish({
  run(args, capture = false) {
    return execFileSync('aws', args, {
      stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      encoding: 'utf8',
      timeout: 120000,
      env: { ...process.env, AWS_PAGER: '' },
    });
  },
});
console.log(
  `Published commit ${result.version.commit}. Verify /version.json and a real learning exercise at the CloudFront URL.`,
);
