import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, test } from 'vitest';

// A minimal built site, then broken copies of it. Each case gets its own folder holding out/ and
// a content/ with one known event, which the script reads (as a production build) for the .ics check.
const frontend = fileURLToPath(new URL('..', import.meta.url));
const home = [
  '<a href="#main">Skip to content</a><main id="main">',
  '<a href="/about/">About</a><a href="/about/?ref=home#team">Our team</a>',
  '<img alt="" src="/images/gym.jpg"><video poster="/videos/poster.jpg"></video>',
  // Not checked: other sites, mail, phone and protocol-relative links.
  '<a href="https://example.org/">Partner</a><a href="mailto:info@example.test">Email</a>',
  '<a href="tel:+6491234567">Call</a><script src="//cdn.example.test/x.js"></script>',
  '</main>',
].join('');
const fixtures = [];

// files replaces or adds files under out/ (null leaves one out).
function check(files) {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs57-links-'));
  fixtures.push(fixture);
  fs.mkdirSync(path.join(fixture, 'content'));
  const sample = JSON.parse(fs.readFileSync(path.join(frontend, 'content', 'events.sample.json'), 'utf8'));
  const real = { sample: false, events: [{ ...sample.events[0], id: 'test-meet' }] };
  fs.writeFileSync(path.join(fixture, 'content', 'events.json'), JSON.stringify(real));
  fs.writeFileSync(path.join(fixture, 'content', 'events.sample.json'), JSON.stringify(sample));
  const all = {
    'index.html': home,
    'about/index.html': '<h2 id="team">Team</h2>',
    'images/gym.jpg': '',
    'videos/poster.jpg': '',
    'events/test-meet.ics': '',
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    if (text === null) continue;
    fs.mkdirSync(path.dirname(path.join(fixture, 'out', name)), { recursive: true });
    fs.writeFileSync(path.join(fixture, 'out', name), text);
  }
  const env = { ...process.env, SITE_ENV: 'production', SITE_URL: 'https://example.test' };
  return spawnSync(process.execPath, ['--experimental-strip-types', path.join(frontend, 'scripts/check-links.mjs')], { cwd: fixture, env, encoding: 'utf8' });
}

afterAll(() => {
  for (const fixture of fixtures) {
    assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

describe('scripts/check-links.mjs', () => {
  test('a good build passes, with queries and fragments stripped and external links skipped', () => {
    const run = check({});
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /every internal link and file in 2 pages under out\/ resolves/);
  });

  test('a link to a page that was not built fails', () => {
    const run = check({ 'about/index.html': '<h2 id="team">Team</h2><a href="/gallery/">Gallery</a>' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /about\/index\.html: href="\/gallery\/" has no out\/gallery\/index\.html/);
  });

  test.each([
    ['src', 'images/gym.jpg'],
    ['poster', 'videos/poster.jpg'],
  ])('a missing file behind %s fails', (attribute, file) => {
    const run = check({ [file]: null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, new RegExp(`index\\.html: ${attribute}="/${file}" has no out/${file}`));
  });

  test('a link to a fragment with no matching id fails', () => {
    const run = check({ 'index.html': home.replace('id="main"', 'id="content"') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /index\.html: #main points at no id on the page/);
  });

  test('a page link without a trailing slash fails', () => {
    const run = check({ 'index.html': home.replace('href="/about/"', 'href="/about"') });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /index\.html: \/about needs a trailing slash/);
  });

  test('an event with no .ics file fails', () => {
    const run = check({ 'events/test-meet.ics': null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /event "test-meet" has no out\/events\/test-meet\.ics/);
  });

  test('a folder with no index.html fails', () => {
    const run = check({ 'index.html': null });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /no out\/index\.html: run npm run build first/);
  });
});
