import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// A minimal out/ that matches https://example.test, then broken copies of it.
const origin = 'https://example.test';
const pages = ['/', '/about/', '/events/', '/contact/'];
const preview = url => '<meta property="og:title" content="Page"/><meta property="og:description" content="About it"/>'
  + `<meta property="og:url" content="${origin}${url}"/><meta property="og:image" content="${origin}/share.jpg?1"/>`
  + '<meta name="twitter:card" content="summary_large_image"/>';
const page = url => `<html><head><link rel="canonical" href="${origin}${url}"/>${preview(url)}</head></html>`;
const sitemap = urls => `<urlset>${urls.map(url => `<url><loc>${origin}${url}</loc></url>`).join('')}</urlset>`;
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs43-out-'));

// files replaces or adds files (null leaves one out); extraEnv adds variables such as SITE_ENV.
function build(files, extraEnv = {}) {
  fs.rmSync(fixture, { recursive: true, force: true });
  const all = {
    'robots.txt': `User-Agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    'sitemap.xml': sitemap(pages),
    'share.jpg': '',
    '404/index.html': '<meta name="robots" content="noindex"/>', // Next marks 404s noindex; allowed
    '_not-found/index.html': '<meta name="robots" content="noindex"/>',
    ...Object.fromEntries(pages.map(url => [`${url.slice(1)}index.html`, page(url)])),
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    if (text === null) continue;
    fs.mkdirSync(path.dirname(path.join(fixture, name)), { recursive: true });
    fs.writeFileSync(path.join(fixture, name), text);
  }
  const env = { ...process.env, SITE_URL: origin };
  delete env.SITE_ENV;
  Object.assign(env, extraEnv);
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

  run = build({ 'robots.txt': 'User-Agent: *\nAllow: /\n\nSitemap: https://other.example.test/sitemap.xml\n' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /robots\.txt has no "Sitemap: https:\/\/example\.test\/sitemap\.xml" line/);

  run = build({ 'robots.txt': null });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /robots\.txt is missing/);

  run = build({ 'about/index.html': page('/about/').replace(preview('/about/'), '') });
  assert.equal(run.status, 1);
  for (const name of ['og:title', 'og:description', 'twitter:card', 'og:url', 'og:image']) assert.match(run.stderr, new RegExp(name));

  run = build({ 'about/index.html': page('/about/').replace(preview('/about/'), preview('/')) });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /about\/index\.html: og:url is https:\/\/example\.test\/, expected/);

  run = build({ 'share.jpg': null });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /og:image .* is not in the build/);

  // Production mode: the good build passes, and a leftover preview URL is reported as one.
  const production = { SITE_ENV: 'production' };
  run = build({}, production);
  assert.equal(run.status, 0, run.stderr);

  run = build({ 'about/index.html': page('/about/').replace(origin, 'https://preview.example.test') }, production);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /production build points at https:\/\/preview\./);
  console.log('check-seo: passing build (preview and production), missing canonical, missing sitemap page, noindex, '
    + 'wrong and missing robots.txt, missing and wrong link previews, and preview URL in production passed');
} finally {
  assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
  fs.rmSync(fixture, { recursive: true, force: true });
}
