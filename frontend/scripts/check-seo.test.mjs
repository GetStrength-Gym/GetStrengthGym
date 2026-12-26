import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, test } from 'vitest';

// A minimal out/ that matches https://example.test, then broken copies of it. Each case builds
// its own folder, so no case sees another's files.
const frontend = fileURLToPath(new URL('..', import.meta.url));
const origin = 'https://example.test';
const pages = ['/', '/about/', '/events/', '/contact/'];
const preview = url => '<meta property="og:title" content="Page"/><meta property="og:description" content="About it"/>'
  + `<meta property="og:url" content="${origin}${url}"/><meta property="og:image" content="${origin}/share.jpg?1"/>`
  + '<meta name="twitter:card" content="summary_large_image"/>';
const icon = '<link rel="icon" href="/favicon.ico?1" sizes="48x48" type="image/x-icon"/>';
const head = url => `<title>GetStrength ${url}</title><meta name="description" content="About ${url}"/><link rel="canonical" href="${origin}${url}"/>${icon}${preview(url)}`;
const page = (url, body = '<h1>Heading</h1>') => `<html lang="en-NZ"><head>${head(url)}</head><body>${body}</body></html>`;
const sitemap = urls => `<urlset>${urls.map(url => `<url><loc>${origin}${url}</loc></url>`).join('')}</urlset>`;
const fixtures = [];

// files replaces or adds files (null leaves one out); extraEnv adds variables such as SITE_ENV.
function build(files, extraEnv = {}) {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs43-out-'));
  fixtures.push(fixture);
  const all = {
    'robots.txt': `User-Agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    'sitemap.xml': sitemap(pages),
    'share.jpg': '',
    'favicon.ico': '',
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
  return spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/check-seo.mjs', fixture], { cwd: frontend, env, encoding: 'utf8' });
}

afterAll(() => {
  for (const fixture of fixtures) {
    assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

describe('scripts/check-seo.mjs', () => {
  test('a good preview build passes', () => {
    const run = build({});
    assert.equal(run.status, 0, run.stderr);
  });

  test('a page with no canonical fails', () => {
    const run = build({ 'about/index.html': '<html><head></head></html>' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: 0 canonical links/);
  });

  test('a built page missing from the sitemap fails', () => {
    const run = build({ 'sitemap.xml': sitemap(['/', '/about/', '/contact/']) });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /sitemap\.xml is missing https:\/\/example\.test\/events\//);
  });

  test('a noindex page fails', () => {
    const run = build({ 'contact/index.html': page('/contact/') + '<meta name="robots" content="noindex"/>' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /contact\/index\.html: contains noindex/);
  });

  test('robots.txt pointing at another sitemap fails', () => {
    const run = build({ 'robots.txt': 'User-Agent: *\nAllow: /\n\nSitemap: https://other.example.test/sitemap.xml\n' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /robots\.txt has no "Sitemap: https:\/\/example\.test\/sitemap\.xml" line/);
  });

  test('a missing robots.txt fails', () => {
    const run = build({ 'robots.txt': null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /robots\.txt is missing/);
  });

  test('a sitemap URL on another origin fails', () => {
    const run = build({ 'sitemap.xml': sitemap(pages).replace('</urlset>', '<url><loc>https://other.example.test/</loc></url></urlset>') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /sitemap\.xml: https:\/\/other\.example\.test\/ is not on https:\/\/example\.test/);
  });

  test('a sitemap URL without a trailing slash fails', () => {
    const run = build({ 'sitemap.xml': sitemap([...pages, '/about']) });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /sitemap\.xml: https:\/\/example\.test\/about does not end with \//);
  });

  test('a sitemap entry for a page that was not built fails', () => {
    const run = build({ 'sitemap.xml': sitemap([...pages, '/gallery/']) });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /sitemap\.xml lists https:\/\/example\.test\/gallery\/, which is not a built page/);
  });

  test('a canonical pointing at another page fails', () => {
    const run = build({ 'about/index.html': page('/contact/') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: canonical is https:\/\/example\.test\/contact\/, expected https:\/\/example\.test\/about\//);
  });

  test('two canonicals on one page fail', () => {
    const run = build({ 'about/index.html': page('/about/') + page('/about/') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: 2 canonical links, expected 1/);
  });

  test('a missing sitemap.xml fails', () => {
    const run = build({ 'sitemap.xml': null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /sitemap\.xml is missing/);
  });

  test('an invalid SITE_URL fails', () => {
    const run = build({}, { SITE_URL: 'http://example.test' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /SITE_URL: "http:\/\/example\.test" must start with https:\/\//);
  });

  test('a folder with no index.html fails', () => {
    const run = build({ 'index.html': null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /no .*\/index\.html: run npm run build first/);
  });

  // Link previews (GS-55).
  test('a page with no link preview tags fails', () => {
    const run = build({ 'about/index.html': page('/about/').replace(preview('/about/'), '') });
    assert.equal(run.status, 1);
    for (const name of ['og:title', 'og:description', 'twitter:card', 'og:url', 'og:image']) assert.match(run.stderr, new RegExp(name));
  });

  test("a page with another page's og:url fails", () => {
    const run = build({ 'about/index.html': page('/about/').replace(preview('/about/'), preview('/')) });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: og:url is https:\/\/example\.test\/, expected/);
  });

  test('a link preview photo missing from the build fails', () => {
    const run = build({ 'share.jpg': null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /og:image .* is not in the build/);
  });

  // The site icon (GS-24).
  test('a build with no favicon.ico fails, even if the pages link another icon', () => {
    const run = build({ 'favicon.ico': null, 'icon.png': '', ...Object.fromEntries(pages.map(url =>
      [`${url.slice(1)}index.html`, page(url).replace('/favicon.ico?1', '/icon.png?1')])) });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /1 problem\(s\).*\n- favicon\.ico is missing/);
  });

  test('a page with no icon link fails', () => {
    const run = build({ 'about/index.html': page('/about/').replace(icon, '') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: no icon link/);
  });

  test('an icon link to a file that is not in the build fails', () => {
    const run = build({ 'about/index.html': page('/about/').replace('/favicon.ico?1', '/icon.png?1') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: icon \/icon\.png\?1 is not in the build/);
  });

  // Production mode: the good build passes, and a leftover preview URL is reported as one.
  const production = { SITE_ENV: 'production' };

  test('a good production build passes', () => {
    const run = build({}, production);
    assert.equal(run.status, 0, run.stderr);
  });

  test('a preview URL in a production build fails', () => {
    const run = build({ 'about/index.html': page('/about/').replace(origin, 'https://preview.example.test') }, production);
    assert.equal(run.status, 1);
    assert.match(run.stderr, /production build points at https:\/\/preview\./);
  });
});

// Page structure (ADR-014): each rule has one broken page, and the error names the page.
describe('scripts/check-seo.mjs page structure', () => {
  test.each([
    ['two H1s', page('/about/', '<h1>One</h1><h1>Two</h1>'), /about\/index\.html: 2 <h1> elements, expected 1/],
    ['no H1', page('/about/', '<h2>Not a heading one</h2>'), /about\/index\.html: 0 <h1> elements, expected 1/],
    ['an empty title', page('/about/').replace('GetStrength /about/', ' '), /about\/index\.html: no <title>/],
    ['the same title as another page', page('/about/').replace('GetStrength /about/', 'GetStrength /contact/'), /contact\/index\.html: same <title> as about\/index\.html/],
    ['no meta description', page('/about/').replace(/<meta name="description"[^>]*>/, ''), /about\/index\.html: no meta description/],
    ['an empty meta description', page('/about/').replace('About /about/', ''), /about\/index\.html: no meta description/],
    ['the wrong lang', page('/about/').replace('en-NZ', 'en'), /about\/index\.html: <html> is not lang="en-NZ"/],
    ['an image with no alt', page('/about/', '<h1>About</h1><img src="/a.jpg">'), /about\/index\.html: <img> with no alt attribute/],
    ['an iframe with no title', page('/about/', '<h1>About</h1><iframe src="https://maps.example.test/"></iframe>'), /about\/index\.html: <iframe> with no title/],
  ])('a page with %s fails', (_, html, error) => {
    const run = build({ 'about/index.html': html });
    assert.equal(run.status, 1);
    assert.match(run.stderr, error);
  });

  test('an empty alt (a decorative image) and a titled iframe pass', () => {
    const run = build({ 'about/index.html': page('/about/', '<h1>About</h1><img alt="" src="/a.jpg"><iframe title="Map" src="https://maps.example.test/"></iframe>') });
    assert.equal(run.status, 0, run.stderr);
  });
});

// Preview-only text (ADR-006) must not reach a production build, in a page or in its .txt payload.
describe('scripts/check-seo.mjs preview-only text', () => {
  const production = { SITE_ENV: 'production' };
  const markers = [
    ['preview only', 'Sample events, preview only'],
    ['awaiting confirmation', 'Phone: Awaiting confirmation'],
    ['to be supplied', 'Photo to be supplied'],
    ['[confirm]', 'Opening hours [confirm]'],
    ['a placeholder class', '<span class="placeholder box">Logo</span>'],
    ['a placeholder class after another', '<span class="box placeholder">Logo</span>'],
  ];

  test.each(markers)('"%s" in a production page fails', (_, text) => {
    const run = build({ 'about/index.html': page('/about/', `<h1>About</h1><p>${text}</p>`) }, production);
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: preview-only text .* in a production build/);
  });

  test('a class that only contains the word, such as placeholder-image, passes in production', () => {
    const run = build({ 'about/index.html': page('/about/', '<h1>About</h1><img alt="" class="placeholder-image" src="/a.jpg"><p class="photo-placeholder">x</p>') }, production);
    assert.equal(run.status, 0, run.stderr);
  });

  test('preview-only text in a production .txt payload fails', () => {
    const run = build({ 'about/index.txt': 'Sample events, preview only' }, production);
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.txt: preview-only text \/preview only\/i in a production build/);
  });

  test.each(markers)('"%s" is allowed in a preview build', (_, text) => {
    const run = build({ 'about/index.html': page('/about/', `<h1>About</h1><p>${text}</p>`) });
    assert.equal(run.status, 0, run.stderr);
  });
});
