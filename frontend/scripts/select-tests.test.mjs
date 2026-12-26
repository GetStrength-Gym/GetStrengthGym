import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, test } from 'vitest';
import { classify, select, summary } from './select-tests.mjs';

const e2e = files => select(files).e2e;

describe('scripts/select-tests.mjs rules', () => {
  test.each([
    'docs/meetings/2026-12-16-test-pyramid-request.md', 'README.md', 'HANDOVER.md', 'LICENSE', 'scripts/export.sh',
    '.github/dependabot.yml', 'docker-compose.yml', 'frontend/Dockerfile', 'frontend/.dockerignore', '.env.example',
  ])('%s alone runs nothing', file => {
    assert.equal(select([file]).decision, 'none');
  });

  test('no changed files runs nothing, and no base runs everything', () => {
    assert.equal(select([]).decision, 'none');
    assert.deepEqual([select(null).decision, select(null).e2e], ['full', 'all']);
  });

  test.each([
    'frontend/package.json', 'frontend/package-lock.json', 'frontend/next.config.ts', 'frontend/tsconfig.json',
    'frontend/eslint.config.mjs', 'frontend/postcss.config.mjs', 'frontend/vitest.config.mjs', 'frontend/playwright.config.mjs',
    'frontend/test/jsdom-gaps.mjs', 'frontend/e2e/fixtures.mjs', 'frontend/e2e/server.mjs', 'frontend/scripts/select-tests.mjs',
    '.github/workflows/checks.yml', '.github/actions/test-suite/action.yml', '.gitattributes',
  ])('a shared file, %s, runs everything', file => {
    assert.deepEqual([select([file]).decision, e2e([file]), classify(file).rule], ['full', 'all', 'a shared file']);
  });

  test.each(['frontend/lib/new-helper.ts', 'frontend/components/NewThing.tsx', '.github/CODEOWNERS', 'infra/main.tf'])(
    'a path no rule matches, %s, runs everything', file => {
      assert.equal(select([file]).decision, 'full');
    });

  test.each([
    ['frontend/app/layout.tsx', 'all'], ['frontend/app/globals.css', 'all'], ['frontend/lib/content.ts', 'all'],
    ['frontend/content/site.json', 'all'], ['frontend/cloudfront/viewer-request.js', 'all'],
    ['frontend/components/HeaderNav.tsx', 'e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/components/SiteFooter.tsx', 'e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/app/page.tsx', 'e2e/pages.spec.mjs e2e/join.spec.mjs'],
    ['frontend/content/prices.json', 'e2e/pages.spec.mjs e2e/join.spec.mjs'],
    ['frontend/public/images/gym/hero.jpg', 'e2e/pages.spec.mjs e2e/join.spec.mjs'],
    ['frontend/app/contact/page.tsx', 'e2e/pages.spec.mjs e2e/join.spec.mjs'],
    ['frontend/components/SocialIcon.tsx', 'e2e/pages.spec.mjs e2e/join.spec.mjs'],
    ['frontend/components/InstagramButton.tsx', 'e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/app/privacy/page.tsx', 'e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/components/LegalPage.tsx', 'e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/content/terms.html', 'e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/content/events.json', 'e2e/events.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/components/EventsCalendar.tsx', 'e2e/events.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/scripts/write-ics.mjs', 'e2e/events.spec.mjs e2e/pages.spec.mjs'],
    ['frontend/app/robots.ts', 'none'], ['frontend/scripts/check-seo.mjs', 'none'],
    ['frontend/app/opengraph-image.jpg', 'none'], ['frontend/app/opengraph-image.alt.txt', 'none'],
    ['frontend/app/favicon.ico', 'none'], ['frontend/app/icon.png', 'none'],
    ['frontend/components/EventsCalendar.test.jsx', 'none'], ['frontend/lib/events.test.mjs', 'none'],
    ['frontend/e2e/events.spec.mjs', 'e2e/events.spec.mjs'],
  ])('%s runs the static checks, all of Vitest and end-to-end: %s', (file, specs) => {
    assert.deepEqual([select([file]).decision, e2e([file])], ['affected', specs]);
  });

  test('specs from several files are combined, and docs alongside site files do not stop the tests', () => {
    assert.equal(e2e(['frontend/content/events.json', 'frontend/app/about/page.tsx', 'docs/x.md']), 'e2e/events.spec.mjs e2e/pages.spec.mjs e2e/join.spec.mjs');
    assert.equal(e2e(['frontend/content/events.json', 'frontend/components/NavLinks.tsx']), 'all');
  });

  test('one unknown file among known ones still runs everything', () => {
    assert.equal(select(['frontend/content/events.json', 'frontend/lib/new-helper.ts']).decision, 'full');
  });

  test('a deleted spec is left out of the list, so Playwright is never asked for a missing file', () => {
    const exists = spec => spec !== 'old-journey';
    assert.equal(select(['frontend/e2e/old-journey.spec.mjs'], exists).e2e, 'none');
    const result = select(['frontend/e2e/old-journey.spec.mjs', 'frontend/content/events.json'], exists);
    assert.equal(result.e2e, 'e2e/events.spec.mjs e2e/pages.spec.mjs');
    assert.deepEqual(result.missing, ['old-journey']);
    assert.match(summary(result, 'HEAD^1'), /\*\*Not run, the file is deleted:\*\* old-journey\./);
  });

  test('the summary gives the decision, each file\'s rule and what is skipped', () => {
    const text = summary(select(['frontend/content/events.json']), 'HEAD^1');
    assert.match(text, /### Test selection: affected/);
    assert.match(text, /\| `frontend\/content\/events\.json` \| events \| events, pages \|/);
    assert.match(text, /\*\*Skipped:\*\* navigation, join\./);
    assert.match(summary(select(['README.md']), 'HEAD^1'), /\*\*Runs:\*\* nothing/);
  });
});

// The command line, in a throwaway repository: outputs for Actions, and the fallback to full.
describe('scripts/select-tests.mjs command line', () => {
  const script = fileURLToPath(new URL('./select-tests.mjs', import.meta.url));
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'gs58-select-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  const write = (file, text) => { fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true }); fs.writeFileSync(path.join(repo, file), text); };
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.test');
  git('config', 'user.name', 'Test');
  write('README.md', 'one');
  for (const spec of ['navigation', 'join', 'events', 'pages']) write(`frontend/e2e/${spec}.spec.mjs`, '');
  git('add', '-A');
  git('commit', '-qm', 'first');

  afterAll(() => {
    assert.equal(path.dirname(path.resolve(repo)), path.resolve(os.tmpdir()));
    fs.rmSync(repo, { recursive: true, force: true });
  });

  function run(base, files) {
    for (const [file, text] of Object.entries(files)) write(file, text);
    git('add', '-A');
    git('commit', '-qm', 'change');
    const output = path.join(repo, '.git', 'github-output'); // inside .git, so never committed
    fs.writeFileSync(output, '');
    const result = spawnSync(process.execPath, [script, '--base', base], { cwd: repo, encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: '' } });
    assert.equal(result.status, 0, result.stderr);
    return { stdout: result.stdout, output: fs.readFileSync(output, 'utf8') };
  }

  test('a docs-only commit writes run=false', () => {
    assert.equal(run('HEAD^1', { 'docs/note.md': 'x' }).output, 'run=false\ne2e=none\n');
  });

  test('an events commit writes run=true and its specs', () => {
    assert.equal(run('HEAD^1', { 'frontend/content/events.json': '{}' }).output, 'run=true\ne2e=e2e/events.spec.mjs e2e/pages.spec.mjs\n');
  });

  test('moving a site file into docs/ still runs its tests', () => {
    run('HEAD', { 'frontend/components/SiteFooter.tsx': 'x' }); // set-up commit
    git('mv', 'frontend/components/SiteFooter.tsx', 'docs/SiteFooter.tsx');
    assert.equal(run('HEAD^1', {}).output, 'run=true\ne2e=e2e/navigation.spec.mjs e2e/join.spec.mjs e2e/pages.spec.mjs\n');
  });

  test('deleting a spec runs no end-to-end tests, instead of naming the missing file', () => {
    run('HEAD', { 'frontend/e2e/old-journey.spec.mjs': '' }); // set-up commit
    git('rm', '-q', 'frontend/e2e/old-journey.spec.mjs');
    const { stdout, output } = run('HEAD^1', {});
    assert.equal(output, 'run=true\ne2e=none\n');
    assert.match(stdout, /Not run, the file is deleted:\*\* old-journey/);
  });

  test('a base git cannot find runs everything and says why', () => {
    const { stdout, output } = run('no-such-commit', { 'docs/other.md': 'x' });
    assert.equal(output, 'run=true\ne2e=all\n');
    assert.match(stdout, /the selector failed/);
  });
});
