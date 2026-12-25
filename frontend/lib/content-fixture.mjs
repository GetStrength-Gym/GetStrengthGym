// Test helper for the content loader: each call gives a test its own copy of content/ and empty
// copies of the public/ files the loader checks, then loads lib/content.ts afresh from there (it
// reads process.cwd() when loaded), so no test sees another test's edits. Needs Vitest's forks
// pool, which allows process.chdir(). Not a test file itself.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, vi } from 'vitest';

const frontend = fileURLToPath(new URL('..', import.meta.url));
const originalDirectory = process.cwd();
const originalEnv = { SITE_ENV: process.env.SITE_ENV, SITE_URL: process.env.SITE_URL, CI: process.env.CI };
const fixtures = [];

export const previewBuild = { SITE_ENV: 'preview' };
export const productionBuild = { SITE_ENV: 'production' };

/** Call once at the top of a test file: puts the directory and variables back, and cleans up. */
export function cleanUpContentFixtures() {
  afterEach(() => {
    process.chdir(originalDirectory);
    for (const [name, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  afterAll(() => {
    for (const fixture of fixtures) {
      assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
      fs.rmSync(fixture, { recursive: true, force: true });
    }
  });
}

/** A fresh fixture, with SITE_URL, CI and SITE_ENV cleared and then set from env. */
export async function load(env = {}) {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs15-content-'));
  fixtures.push(fixture);
  const content = path.join(fixture, 'content');
  fs.mkdirSync(content);
  for (const dir of ['images/gym', 'images/partners', 'videos']) {
    fs.mkdirSync(path.join(fixture, 'public', dir), { recursive: true });
    for (const name of fs.readdirSync(path.join(frontend, 'public', dir))) {
      fs.writeFileSync(path.join(fixture, 'public', dir, name), '');
    }
  }
  for (const name of ['site.json', 'prices.json', 'prices.sample.json', 'photos.json', 'events.json', 'events.sample.json', 'privacy.html', 'terms.html']) {
    fs.copyFileSync(path.join(frontend, 'content', name), path.join(content, name));
  }
  for (const name of ['SITE_URL', 'CI', 'SITE_ENV']) delete process.env[name];
  Object.assign(process.env, env);
  process.chdir(fixture);
  vi.resetModules();
  return {
    ...(await import('./content.ts')),
    fixture,
    read: name => JSON.parse(fs.readFileSync(path.join(content, name), 'utf8')),
    write: (name, value) => fs.writeFileSync(path.join(content, name), JSON.stringify(value)),
  };
}
