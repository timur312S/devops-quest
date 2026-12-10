import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
export function deploymentTarget(env) {
  const {
    SITE_BUCKET_NAME: bucket,
    CLOUDFRONT_DISTRIBUTION_ID: distribution,
    EXPECTED_AWS_ACCOUNT_ID: account,
    DEPLOY_APPROVED: approved,
  } = env;
  if (approved !== 'yes') throw new Error('Deployment is disabled; review docs/aws-runbook.md.');
  if (!bucket || !/^devops-quest-[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$/.test(bucket))
    throw new Error('Use a dedicated DNS-valid devops-quest-* bucket name.');
  if (!distribution || !/^E[A-Z0-9]{8,30}$/.test(distribution))
    throw new Error('Set the intended CLOUDFRONT_DISTRIBUTION_ID.');
  if (!account || !/^\d{12}$/.test(account)) throw new Error('Set EXPECTED_AWS_ACCOUNT_ID.');
  return { bucket, distribution, account };
}
export function reviewedBuild(directory) {
  if (!existsSync(join(directory, 'index.html'))) throw new Error('Build index.html is missing.');
  const version = JSON.parse(readFileSync(join(directory, 'version.json'), 'utf8'));
  if (version.dirty !== false || !/^[a-f0-9]{40}$/.test(version.commit))
    throw new Error('Publish only a build from a clean, committed source snapshot.');
  const html = readFileSync(join(directory, 'index.html'), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)) {
    if (match[1].includes('..') || !existsSync(join(directory, match[1].slice(1))))
      throw new Error('A referenced build asset is missing.');
  }
  if (!existsSync(join(directory, 'assets'))) throw new Error('Build assets are missing.');
  return version;
}
export function verifyDistribution(result, target) {
  const d = result.Distribution,
    c = d?.DistributionConfig;
  if (d?.ARN !== `arn:aws:cloudfront::${target.account}:distribution/${target.distribution}`)
    throw new Error('Distribution does not belong to the intended account/ID.');
  if (!c?.Enabled || d.Status !== 'Deployed')
    throw new Error('Distribution must be enabled and deployed before publication.');
  const origin = c.Origins?.Items?.find((x) => x.Id === c.DefaultCacheBehavior?.TargetOriginId);
  const domain = origin?.DomainName;
  const escaped = target.bucket.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (
    !origin?.OriginAccessControlId ||
    !domain ||
    !new RegExp(`^${escaped}\\.s3(?:\\.[a-z0-9-]+)?\\.amazonaws\\.com$`).test(domain)
  )
    throw new Error('Distribution default origin does not match this private S3 bucket.');
}
// run(args, capture): inject the AWS CLI boundary for deterministic contract tests.
export function publish({ env = process.env, directory = 'dist', run }) {
  const target = deploymentTarget(env),
    version = reviewedBuild(directory);
  const identity = JSON.parse(run(['sts', 'get-caller-identity', '--output', 'json'], true));
  if (identity.Account !== target.account)
    throw new Error('Refusing to publish to an unexpected AWS account.');
  run(
    ['s3api', 'head-bucket', '--bucket', target.bucket, '--expected-bucket-owner', target.account],
    true,
  );
  verifyDistribution(
    JSON.parse(
      run(
        ['cloudfront', 'get-distribution', '--id', target.distribution, '--output', 'json'],
        true,
      ),
    ),
    target,
  );
  // All target checks precede the first write. Preserve old hashed assets for open tabs/rollback.
  run([
    's3',
    'sync',
    join(directory, 'assets'),
    `s3://${target.bucket}/assets`,
    '--cache-control',
    'public,max-age=31536000,immutable',
  ]);
  run([
    's3',
    'sync',
    directory,
    `s3://${target.bucket}`,
    '--exclude',
    'assets/*',
    '--exclude',
    'index.html',
    '--cache-control',
    'no-cache',
  ]);
  run([
    's3',
    'cp',
    join(directory, 'index.html'),
    `s3://${target.bucket}/index.html`,
    '--content-type',
    'text/html; charset=utf-8',
    '--cache-control',
    'no-cache',
  ]);
  run([
    'cloudfront',
    'create-invalidation',
    '--distribution-id',
    target.distribution,
    '--paths',
    '/',
    '/index.html',
  ]);
  return { version, target };
}
