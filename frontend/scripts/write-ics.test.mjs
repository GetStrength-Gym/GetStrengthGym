// scripts/write-ics.mjs runs before every dev and build, and deletes and rewrites public/events/.
// Run it for real, in a temporary folder with a copy of content/.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, test } from 'vitest';

const frontend = fileURLToPath(new URL('..', import.meta.url));
const fixtures = [];

function writeIcs(prepare = () => {}) {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-ics-'));
  fixtures.push(fixture);
  fs.mkdirSync(path.join(fixture, 'content'));
  for (const name of ['events.json', 'events.sample.json']) {
    fs.copyFileSync(path.join(frontend, 'content', name), path.join(fixture, 'content', name));
  }
  prepare(fixture);
  const env = { ...process.env, SITE_ENV: 'preview' };
  const run = spawnSync(process.execPath, ['--experimental-strip-types', path.join(frontend, 'scripts/write-ics.mjs')], { cwd: fixture, env, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return fs.readdirSync(path.join(fixture, 'public/events')).sort();
}

afterAll(() => {
  for (const fixture of fixtures) {
    assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

describe('scripts/write-ics.mjs', () => {
  test('writes one calendar file per event in the build', () => {
    const sample = JSON.parse(fs.readFileSync(path.join(frontend, 'content/events.sample.json'), 'utf8'));
    let fixture;
    const files = writeIcs(dir => { fixture = dir; });
    assert.deepEqual(files, sample.events.map(e => `${e.id}.ics`).sort());
    const first = fs.readFileSync(path.join(fixture, 'public/events', files[0]), 'utf8');
    assert.match(first, /^BEGIN:VCALENDAR\r\n[\s\S]*\r\nUID:[a-z0-9-]+@getstrength-gym\r\n/);
  });

  test('removes calendar files of events that were removed', () => {
    const files = writeIcs(dir => {
      fs.mkdirSync(path.join(dir, 'public/events'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'public/events/cancelled-meet.ics'), 'BEGIN:VCALENDAR');
    });
    assert(!files.includes('cancelled-meet.ics'), files.join(', '));
  });
});
