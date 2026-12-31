import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const cases = [
  ['ok', /^$/, '# Example'],
  ['check', /^$/, 'Connect OK. No Crawl request sent.'],
  ['stored', /^$/, '# Stored page'],
  ['truncated', /Partial result/, '# Example'],
  ['missing', /Set NSTDATA_CONNECTOR/],
  ['bad-uid', /Set NSTDATA_CONNECTOR/],
  ['usage', /Usage/],
  ['denied', /Connect lookup failed/],
  ['invalid', /Connect lookup failed/],
  ['blank-key', /Connect lookup failed/],
  ['rejected', /Crawl access denied/],
  ['forbidden', /Crawl access denied/],
  ['credits', /Crawl credits/],
  ['limited', /rate limit/],
  ['timeout', /Crawl request failed/],
  ['envelope', /Crawl request failed/],
  ['failed', /did not complete/],
  ['pending', /did not complete/],
  ['no-data', /did not complete/],
  ['empty', /No Markdown/]
];

for (const [scenario, error, output = ''] of cases) {
  test(scenario, () => {
    const command = scenario === 'check' ? 'check' : scenario === 'usage' ? 'unknown' : 'scrape';
    const run = spawnSync(process.execPath, ['--import', './test/transport.mjs', 'src/cli.mts', command], {
      cwd: new URL('../', import.meta.url),
      encoding: 'utf8',
      timeout: 10000,
      env: { TEST_SCENARIO: scenario }
    });
    assert.ifError(run.error);
    assert.equal(run.status, output ? 0 : 1, run.stderr);
    assert.equal(run.stdout.trim(), output);
    assert.doesNotMatch(run.stdout + run.stderr, /fixture-only|AssertionError/);
    assert.match(run.stderr, error);
  });
}
