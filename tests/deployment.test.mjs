import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publish, verifyDistribution } from '../scripts/deployment.mjs';
const env = {
  DEPLOY_APPROVED: 'yes',
  SITE_BUCKET_NAME: 'devops-quest-contract-test',
  CLOUDFRONT_DISTRIBUTION_ID: 'E1234567890',
  EXPECTED_AWS_ACCOUNT_ID: '123456789012',
};
function distribution() {
  return {
    Distribution: {
      ARN: 'arn:aws:cloudfront::123456789012:distribution/E1234567890',
      Status: 'Deployed',
      DistributionConfig: {
        Enabled: true,
        DefaultCacheBehavior: { TargetOriginId: 'site' },
        Origins: {
          Items: [
            {
              Id: 'site',
              DomainName: 'devops-quest-contract-test.s3.us-east-2.amazonaws.com',
              OriginAccessControlId: 'OAC-test',
            },
          ],
        },
      },
    },
  };
}
function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'quest-deploy-contract-'));
  mkdirSync(join(directory, 'assets'));
  writeFileSync(join(directory, 'assets/app.js'), 'console.log("training")');
  writeFileSync(join(directory, 'index.html'), '<script src="/assets/app.js"></script>');
  writeFileSync(
    join(directory, 'version.json'),
    JSON.stringify({ dirty: false, commit: 'a'.repeat(40) }),
  );
  return directory;
}
test('publication verifies identity, bucket ownership and matching distribution before any write, and uploads index last', () => {
  const directory = fixture(),
    calls = [];
  try {
    publish({
      env,
      directory,
      run(args) {
        calls.push(args);
        if (args[0] === 'sts') return JSON.stringify({ Account: '123456789012' });
        if (args[1] === 'get-distribution') return JSON.stringify(distribution());
        return '';
      },
    });
    assert.deepEqual(
      calls.slice(0, 3).map((x) => x.slice(0, 2)),
      [
        ['sts', 'get-caller-identity'],
        ['s3api', 'head-bucket'],
        ['cloudfront', 'get-distribution'],
      ],
    );
    assert.ok(calls[1].includes('--expected-bucket-owner'));
    assert.equal(calls[3][2], join(directory, 'assets'));
    assert.equal(calls[5][1], 'cp');
    assert.equal(calls[5][2], join(directory, 'index.html'));
    assert.equal(calls[6][1], 'create-invalidation');
    assert.ok(!calls.flat().includes('--delete'));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
test('wrong identity, inaccessible bucket, wrong origin or dirty build prevents every upload', () => {
  for (const failure of ['identity', 'bucket', 'origin', 'dirty']) {
    const directory = fixture(),
      writes = [];
    if (failure === 'dirty')
      writeFileSync(
        join(directory, 'version.json'),
        JSON.stringify({ dirty: true, commit: 'a'.repeat(40) }),
      );
    try {
      assert.throws(() =>
        publish({
          env,
          directory,
          run(args) {
            if (args[0] === 's3' || args[1] === 'create-invalidation') writes.push(args);
            if (args[0] === 'sts')
              return JSON.stringify({
                Account: failure === 'identity' ? '999999999999' : '123456789012',
              });
            if (args[0] === 's3api' && failure === 'bucket') throw new Error('owner mismatch');
            if (args[1] === 'get-distribution') {
              const d = distribution();
              if (failure === 'origin')
                d.Distribution.DistributionConfig.Origins.Items[0].DomainName =
                  'other-bucket.s3.us-east-2.amazonaws.com';
              return JSON.stringify(d);
            }
            return '';
          },
        }),
      );
      assert.equal(writes.length, 0, failure);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});
test('distribution guard rejects lookalike domains, unrelated account and disabled distribution', () => {
  for (const change of ['domain', 'account', 'disabled']) {
    const d = distribution();
    if (change === 'domain')
      d.Distribution.DistributionConfig.Origins.Items[0].DomainName += ' .evil.example';
    if (change === 'account')
      d.Distribution.ARN = d.Distribution.ARN.replace('123456789012', '999999999999');
    if (change === 'disabled') d.Distribution.DistributionConfig.Enabled = false;
    assert.throws(() =>
      verifyDistribution(d, {
        account: env.EXPECTED_AWS_ACCOUNT_ID,
        distribution: env.CLOUDFRONT_DISTRIBUTION_ID,
        bucket: env.SITE_BUCKET_NAME,
      }),
    );
  }
});
