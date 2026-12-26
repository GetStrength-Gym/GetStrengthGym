// Tests the CloudFront viewer-request function (ADR-007). Run from frontend/: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, test } from 'vitest';

// The file is a bare cloudfront-js-2.0 function with no exports, so load it as-is in a sandbox.
const context = {};
vm.runInNewContext(readFileSync(new URL('./viewer-request.js', import.meta.url), 'utf8'), context);
const { handler } = context;

// host and querystring are optional; omitting host sends no host header at all.
const run = (uri, host, querystring = {}) => handler({
  request: { method: 'GET', uri, querystring, headers: host ? { host: { value: host } } : {} },
});

// www -> bare host (GS-43). Hosts are placeholders: no real domain in the repo (ADR-008).
const www = (uri, host, querystring) => {
  const res = run(uri, host, querystring);
  assert.equal(res.statusCode, 301, host + uri);
  return res.headers.location.value;
};

// No-slash redirect keeps the query string, and adds no "?" when there is none.
const slash = (uri, host, querystring) => {
  const res = run(uri, host, querystring);
  assert.equal(res.statusCode, 301, uri);
  return res.headers.location.value;
};

describe('cloudfront/viewer-request.js', () => {
  test('a folder path is served from its index.html', () => {
    const rewrites = {
      '/': '/index.html',
      '/about/': '/about/index.html',
      '/contact/': '/contact/index.html',
    };
    for (const [uri, expected] of Object.entries(rewrites)) {
      assert.equal(run(uri).uri, expected, uri);
    }
  });

  test('a path without a trailing slash redirects to one', () => {
    for (const uri of ['/about', '/contact']) {
      const res = run(uri);
      assert.equal(res.statusCode, 301, uri);
      assert.equal(res.headers.location.value, uri + '/', uri);
    }
  });

  test('files pass through unchanged', () => {
    const passThrough = [
      '/_next/static/chunks/main-abc123.js',
      '/_next/static/css/app-abc123.css',
      '/images/hero.jpg',
      '/404.html',
    ];
    for (const uri of passThrough) {
      const res = run(uri);
      assert.equal(res.uri, uri, uri);
      assert.equal(res.statusCode, undefined, uri);
    }
  });

  test('www redirects to the bare host, keeping the path and query', () => {
    assert.equal(www('/', 'www.example.test'), 'https://example.test/');
    assert.equal(www('/about/', 'www.example.test'), 'https://example.test/about/');
    // Two hops by design: www redirect first, then /about -> /about/ on the bare host.
    assert.equal(www('/about', 'www.example.test'), 'https://example.test/about');
    assert.equal(
      www('/contact/', 'www.example.test', { utm_source: { value: 'flyer' }, ref: { value: '' } }),
      'https://example.test/contact/?utm_source=flyer&ref=',
    );
    assert.equal(
      www('/', 'www.example.test', {
        tag: { value: 'a', multiValue: [{ value: 'a' }, { value: 'b%20c' }] },
        x: { value: '1' },
      }),
      'https://example.test/?tag=a&tag=b%20c&x=1',
    );
    assert.equal(www('/about/', 'WWW.Example.Test'), 'https://Example.Test/about/');
  });

  test('only a host that starts with www. is redirected', () => {
    // Bare host, no host header, and "www" not at the start: no www redirect.
    assert.equal(run('/about/', 'example.test').uri, '/about/index.html');
    assert.equal(run('/about/').uri, '/about/index.html');
    for (const host of ['awww.example.test', 'shop.www.example.test', 'wwwexample.test']) {
      const res = run('/about/', host, { a: { value: '1' } });
      assert.equal(res.statusCode, undefined, host);
      assert.equal(res.uri, '/about/index.html', host);
    }
    assert.equal(run('/about', 'example.test').headers.location.value, '/about/');
  });

  test('the trailing-slash redirect keeps the query string', () => {
    assert.equal(slash('/contact', undefined, { utm_source: { value: 'flyer' } }), '/contact/?utm_source=flyer');
    assert.equal(slash('/contact'), '/contact/');
    assert.equal(
      slash('/about', undefined, {
        tag: { value: 'a', multiValue: [{ value: 'a' }, { value: 'b%20c' }] },
        x: { value: '1' },
      }),
      '/about/?tag=a&tag=b%20c&x=1',
    );
    // Both hops keep the query: www.x/about?x=1 -> https://x/about?x=1 -> /about/?x=1.
    assert.equal(www('/about', 'www.example.test', { x: { value: '1' } }), 'https://example.test/about?x=1');
    assert.equal(slash('/about', 'example.test', { x: { value: '1' } }), '/about/?x=1');
  });

  test('leading slashes and backslashes are normalised to one slash', () => {
    for (const uri of ['//example.com/x', '///example.com/x', '/\\example.com/x']) {
      assert.equal(slash(uri), '/example.com/x/', uri);
    }
    assert.equal(slash('//example.com/x', undefined, { a: { value: '1' } }), '/example.com/x/?a=1');
    assert.equal(www('//example.com/x', 'www.example.test'), 'https://example.test/example.com/x');
    assert.equal(run('//').uri, '/index.html');
  });
});
