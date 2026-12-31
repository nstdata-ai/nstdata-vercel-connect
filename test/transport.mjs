// Preloaded only by the offline demo and tests. Both SDKs run unmodified.
import assert from 'node:assert/strict';

const scenario = process.env.TEST_SCENARIO || 'demo';
const uid = 'api.nstdata.io/crawl-demo';
const claims = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
const oidc = 'offline.' + claims + '.fixture-only';
const key = 'fixture-only-crawl';
process.env.VERCEL_OIDC_TOKEN = oidc;
process.env.NSTDATA_CONNECTOR = scenario === 'missing' ? '' : scenario === 'bad-uid' ? key : uid;
const calls = [];

globalThis.fetch = async (url, init = {}) => {
  const headers = new Headers(init.headers);
  if (String(url) === 'https://api.vercel.com/v1/connect/token/' + encodeURIComponent(uid)) {
    calls.push('connect');
    assert.equal(init.method, 'POST');
    assert.equal(headers.get('authorization'), 'Bearer ' + oidc);
    assert.equal(headers.has('x-api-key'), false);
    assert.equal(JSON.parse(init.body).subject.type, 'app');
    if (scenario === 'denied') return Response.json({ error: { message: oidc } }, { status: 403 });
    if (scenario === 'invalid') return Response.json({});
    return Response.json({ token: scenario === 'blank-key' ? '  ' : key, expiresAt: Date.now() + 3600000 });
  }

  assert.equal(headers.get('x-api-key'), key);
  assert.equal(headers.has('authorization'), false);
  const api = 'https://api.nstdata.io/api/v1/crawl/';
  if (String(url) === api + 'storage/read?st=ref%2F1') {
    calls.push('storage');
    assert.equal(init.method ?? 'GET', 'GET');
    return new Response('# Stored page');
  }
  assert.equal(String(url), api + 'scrape');
  assert.equal(init.method, 'POST');
  assert.deepEqual(JSON.parse(init.body), { url: 'https://example.com/', formats: ['markdown'] });
  calls.push('scrape');
  const status = { rejected: 401, forbidden: 403, credits: 402, limited: 429 }[scenario];
  if (status) return Response.json({ message: key }, { status });
  if (scenario === 'timeout') throw new DOMException(key, 'TimeoutError');
  if (scenario === 'envelope') return Response.json({ code: 400, err: true, msg: key });
  const markdown = scenario === 'demo' ? '# Offline demo\n\nSample Markdown. No network requests were made.'
    : scenario === 'empty' ? '  ' : '# Example';
  const data = scenario === 'stored' ? { markdownRef: 'ref/1' } : { markdown, truncated: scenario === 'truncated' };
  const result = {
    status: scenario === 'pending' ? 'processing' : 'completed',
    success: scenario !== 'failed',
    data: scenario === 'no-data' ? null : data
  };
  return Response.json({ code: 200, err: false, data: result });
};

// Check request counts even when the CLI exits with an expected failure.
process.on('exit', () => {
  const expected = ['missing', 'bad-uid', 'usage'].includes(scenario) ? []
    : ['check', 'denied', 'invalid', 'blank-key'].includes(scenario) ? ['connect']
    : scenario === 'stored' ? ['connect', 'scrape', 'storage'] : ['connect', 'scrape'];
  assert.deepEqual(calls, expected);
});
