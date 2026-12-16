import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, test } from 'vitest';

const script = fileURLToPath(new URL('./e2e-summary.mjs', import.meta.url));
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs58-e2e-summary-'));
const summarise = file => spawnSync(process.execPath, [script, file], { encoding: 'utf8' });

afterAll(() => {
  assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
  fs.rmSync(fixture, { recursive: true, force: true });
});

describe('scripts/e2e-summary.mjs', () => {
  test('a report becomes a table of counts, with a note when a test was flaky', () => {
    const report = path.join(fixture, 'e2e.json');
    fs.writeFileSync(report, JSON.stringify({ stats: { expected: 29, flaky: 2, unexpected: 0, skipped: 3, duration: 41_400 } }));
    const run = summarise(report);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /\| 29 \| 2 \| 0 \| 3 \| 41 s \|/);
    assert.match(run.stdout, /Flaky tests passed only on a retry/);
  });

  test('no report says the tests did not run', () => {
    const run = summarise(path.join(fixture, 'missing.json'));
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /No results: the end-to-end tests did not run/);
  });
});
