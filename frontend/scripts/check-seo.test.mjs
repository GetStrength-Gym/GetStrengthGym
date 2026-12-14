import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// A minimal out/ that matches https://example.test, then broken copies of it.
const origin = 'https://example.test';
const pages = ['/', '/about/', '/events/', '/contact/'];
const page = url => `<html><head><link rel="canonical" href="${origin}${url}"/></head></html>`;
const sitemap = urls => `<urlset>${urls.map(url => `<url><loc>${origin}${url}</loc></url>`).join('')}</urlset>`;
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs43-out-'));

function build(files) {
  fs.rmSync(fixture, { recursive: true, force: true });
  const all = {
    'robots.txt': `User-Agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    'sitemap.xml': sitemap(pages),
    '404/index.html': '<meta name="robots" content="noindex"/>', // Next marks 404s noindex; allowed
    '_not-found/index.html': '<meta name="robots" content="noindex"/>',
    ...Object.fromEntries(pages.map(url => [`${url.slice(1)}index.html`, page(url)])),
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(fixture, name)), { recursive: true });
    fs.writeFileSync(path.join(fixture, name), text);
  }
  const env = { ...process.env, SITE_URL: origin };
  delete env.SITE_ENV;
  return spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/check-seo.mjs', fixture], { env, encoding: 'utf8' });
}

try {
  let run = build({});
  assert.equal(run.status, 0, run.stderr);

  run = build({ 'about/index.html': '<html><head></head></html>' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /about\/index\.html: 0 canonical links/);

  run = build({ 'sitemap.xml': sitemap(['/', '/about/', '/contact/']) });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /sitemap\.xml is missing https:\/\/example\.test\/events\//);

  run = build({ 'contact/index.html': page('/contact/') + '<meta name="robots" content="noindex"/>' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /contact\/index\.html: contains noindex/);
  console.log('check-seo: passing build, missing canonical, missing sitemap page and noindex passed');
} finally {
  assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
  fs.rmSync(fixture, { recursive: true, force: true });
}
