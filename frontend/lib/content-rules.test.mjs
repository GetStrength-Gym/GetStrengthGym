// Content validation rules that had no test (ADR-014, plan section 1.5). Each row breaks one rule
// in an otherwise valid copy of the content and expects an error naming the file and the field.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'vitest';
import { load, previewBuild, cleanUpContentFixtures } from './content-fixture.mjs';

cleanUpContentFixtures();

const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([name]) => name !== key));
const event = { id: 'meet', title: 'Meet', type: 'competition', start: '2027-03-06', venue: 'GS', organiser: 'GS' };

const rules = [
  // prices.json
  { file: 'prices.json', loader: 'getPrices', rule: 'currency is required',
    change: d => without(d, 'currency'), error: /content\/prices\.json: "currency" is required/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'confirmedWithClient must be a real date',
    change: d => ({ ...d, confirmedWithClient: '2026-02-30' }), error: /content\/prices\.json: "confirmedWithClient" must be null or YYYY-MM-DD/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'sample must be true or false',
    change: d => ({ ...d, sample: 'yes' }), error: /content\/prices\.json: "sample" must be true or false/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'the real price list is never a sample',
    change: d => ({ ...d, sample: true }), error: /content\/prices\.json: "sample" must not be true/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'plans must not be empty',
    change: d => ({ ...d, plans: [] }), error: /content\/prices\.json: "plans" must be a non-empty list/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'a plan id is lower-case words and hyphens',
    change: d => ({ ...d, plans: [{ ...d.plans[0], id: 'Standard Plan' }] }), error: /content\/prices\.json: "plans\[0\]\.id" must be lower-case words/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'plan ids are unique',
    change: d => ({ ...d, plans: [d.plans[0], { ...d.plans[1], id: d.plans[0].id }] }), error: /content\/prices\.json: "plans\[1\]\.id" duplicates/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'a period is null or text',
    change: d => ({ ...d, plans: [{ ...d.plans[0], period: '' }] }), error: /content\/prices\.json: "plans\[0\]\.period" must be null or text/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'a price is null or positive',
    change: d => ({ ...d, plans: [{ ...d.plans[0], price: 0 }] }), error: /content\/prices\.json: "plans\[0\]\.price" must be null or a positive number/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'a pass is an object',
    change: d => ({ ...d, dayPass: 30 }), error: /content\/prices\.json: "dayPass" must be an object/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'no unknown fields at the top',
    change: d => ({ ...d, discount: 10 }), error: /content\/prices\.json: unknown field "discount"/ },
  { file: 'prices.json', loader: 'getPrices', rule: 'no unknown fields in a plan',
    change: d => ({ ...d, plans: [{ ...d.plans[0], colour: 'red' }] }), error: /content\/prices\.json plans\[0\]: unknown field "colour"/ },

  // site.json
  { file: 'site.json', loader: 'getSite', rule: 'no unknown fields at the top',
    change: d => ({ ...d, hours: '24/7' }), error: /content\/site\.json: unknown field "hours"/ },
  { file: 'site.json', loader: 'getSite', rule: 'no unknown fields in the address',
    change: d => ({ ...d, address: { ...d.address, suburb: 'Penrose' } }), error: /content\/site\.json address: unknown field "suburb"/ },
  { file: 'site.json', loader: 'getSite', rule: 'joinUrl is https',
    change: d => ({ ...d, joinUrl: 'http://example.test/join' }), error: /content\/site\.json: "joinUrl" must be a full address starting with https:\/\// },
  { file: 'site.json', loader: 'getSite', rule: 'an outbound link is https',
    change: d => ({ ...d, outboundLinks: [{ ...d.outboundLinks[0], url: 'http://example.test/' }] }), error: /content\/site\.json: "outboundLinks\[0\]\.url" must be a full address starting with https:\/\// },
  { file: 'site.json', loader: 'getSite', rule: 'privacyPolicyUrl is not a bare word',
    change: d => ({ ...d, privacyPolicyUrl: 'privacy' }), error: /content\/site\.json: "privacyPolicyUrl" must be null, a page such as \/privacy\/, or an https:\/\/ address/ },
  { file: 'site.json', loader: 'getSite', rule: 'privacyPolicyUrl is not http',
    change: d => ({ ...d, privacyPolicyUrl: 'http://example.test/privacy' }), error: /content\/site\.json: "privacyPolicyUrl" must be null, a page such as \/privacy\/, or an https:\/\/ address/ },
  { file: 'site.json', loader: 'getSite', rule: 'a nav link starts with a slash',
    change: d => ({ ...d, nav: [d.nav[0], { ...d.nav[1], href: 'about/' }] }), error: /content\/site\.json: "nav\[1\]\.href" must start and end with \// },
  { file: 'site.json', loader: 'getSite', rule: 'a nav link ends with a slash',
    change: d => ({ ...d, nav: [d.nav[0], { ...d.nav[1], href: '/about' }] }), error: /content\/site\.json: "nav\[1\]\.href" must start and end with \// },
  { file: 'site.json', loader: 'getSite', rule: 'nav must not be empty',
    change: d => ({ ...d, nav: [] }), error: /content\/site\.json: "nav" must be a non-empty list/ },
  { file: 'site.json', loader: 'getSite', rule: 'a partner logo is an existing file',
    change: d => ({ ...d, partners: [{ ...d.partners[0], logo: '/images/partners/missing.png' }] }), error: /content\/site\.json: "partners\[0\]\.logo" must be an existing file under public\/images\// },
  { file: 'site.json', loader: 'getSite', rule: 'outboundLinks is a list',
    change: d => ({ ...d, outboundLinks: {} }), error: /content\/site\.json: "outboundLinks" must be a list/ },
  { file: 'site.json', loader: 'getSite', rule: 'partners is a list',
    change: d => ({ ...d, partners: null }), error: /content\/site\.json: "partners" must be a list/ },
  { file: 'site.json', loader: 'getSite', rule: 'home benefits must not be empty',
    change: d => ({ ...d, home: { ...d.home, benefits: [] } }), error: /content\/site\.json: "home\.benefits" must be a non-empty list/ },
  { file: 'site.json', loader: 'getSite', rule: 'coaches must not be empty',
    change: d => ({ ...d, coaches: [] }), error: /content\/site\.json: "coaches" must be a non-empty list/ },

  // photos.json
  { file: 'photos.json', loader: 'getPhotos', rule: 'a photo path matches the file name exactly, case included (S3)',
    change: d => ({ ...d, aboutStory: { ...d.aboutStory, src: d.aboutStory.src.replace('gym-floor-banners', 'Gym-Floor-Banners') } }),
    error: /content\/photos\.json: "aboutStory\.src" must be an existing file under public\/images\// },
  { file: 'photos.json', loader: 'getPhotos', rule: 'the hero poster exists',
    change: d => ({ ...d, homeHero: { ...d.homeHero, poster: '/images/gym/missing-poster.jpg' } }), error: /content\/photos\.json: "homeHero\.poster" must be an existing file under public\/images\// },
  { file: 'photos.json', loader: 'getPhotos', rule: 'the gallery must not be empty',
    change: d => ({ ...d, aboutGallery: [] }), error: /content\/photos\.json: "aboutGallery" must be a non-empty list/ },
  { file: 'photos.json', loader: 'getPhotos', rule: 'no unknown fields',
    change: d => ({ ...d, banner: d.aboutStory }), error: /content\/photos\.json: unknown field "banner"/ },

  // events.json
  { file: 'events.json', loader: 'getEvents', rule: 'an event id is lower-case words and hyphens',
    change: () => ({ events: [{ ...event, id: 'Club Meet' }] }), error: /content\/events\.json: "events\[0\]\.id" must be lower-case words/ },
  { file: 'events.json', loader: 'getEvents', rule: 'an event type is competition or gym',
    change: () => ({ events: [{ ...event, type: 'party' }] }), error: /content\/events\.json: "events\[0\]\.type" must be "competition" or "gym"/ },
  { file: 'events.json', loader: 'getEvents', rule: 'an entryUrl is https',
    change: () => ({ events: [{ ...event, entriesOpen: '2027-02-01', entriesClose: '2027-02-20', entryUrl: 'http://example.test/enter' }] }),
    error: /content\/events\.json: "events\[0\]\.entryUrl" must be a full address starting with https:\/\// },
  { file: 'events.json', loader: 'getEvents', rule: 'an event has a start date',
    change: () => ({ events: [without(event, 'start')] }), error: /content\/events\.json: "events\[0\]\.start" is required/ },
  { file: 'events.json', loader: 'getEvents', rule: 'an event has a title',
    change: () => ({ events: [without(event, 'title')] }), error: /content\/events\.json: "events\[0\]\.title" is required/ },
  { file: 'events.json', loader: 'getEvents', rule: 'an optional field is left out, null or text',
    change: () => ({ events: [{ ...event, time: '' }] }), error: /content\/events\.json: "events\[0\]\.time" must be left out, null or non-empty text/ },
  { file: 'events.json', loader: 'getEvents', rule: 'sample is true or false',
    change: d => ({ ...d, sample: 'no' }), error: /content\/events\.json: "sample" must be true or false/ },
  { file: 'events.json', loader: 'getEvents', rule: 'events is a list',
    change: () => ({ events: {} }), error: /content\/events\.json: "events" must be a list/ },
  { file: 'events.sample.json', loader: 'getEvents', rule: 'the sample events file is marked as a sample',
    change: d => ({ ...d, sample: false }), error: /content\/events\.sample\.json: "sample" must be true/ },
];

describe('content validation rules', () => {
  test.each(rules)('$file: $rule', async ({ file, loader, change, error }) => {
    const content = await load(previewBuild);
    content.write(file, change(content.read(file)));
    assert.throws(content[loader], error);
  });
});

describe('files that are not JSON objects', () => {
  const files = { 'prices.json': 'getPrices', 'site.json': 'getSite', 'photos.json': 'getPhotos', 'events.json': 'getEvents' };

  test.each(Object.entries(files))('%s that is not JSON names the file', async (file, loader) => {
    const content = await load(previewBuild);
    fs.writeFileSync(path.join(content.fixture, 'content', file), '{ "unfinished": ');
    assert.throws(content[loader], new RegExp(`content/${file.replace('.', '\\.')}: could not read as JSON`));
  });

  test.each(Object.entries(files))('%s holding a list names the file', async (file, loader) => {
    const content = await load(previewBuild);
    content.write(file, []);
    assert.throws(content[loader], new RegExp(`content/${file.replace('.', '\\.')}: must be a JSON object`));
  });
});

describe('content that is valid but changes the result', () => {
  test('an outbound link with a null URL is left out', async () => {
    const { getSite, read, write } = await load(previewBuild);
    const site = read('site.json');
    write('site.json', { ...site, outboundLinks: [{ ...site.outboundLinks[0], url: null }] });
    assert.deepEqual(getSite().outboundLinks, []);
  });

  test('a partner with no logo keeps its name', async () => {
    const { getSite, read, write } = await load(previewBuild);
    write('site.json', { ...read('site.json'), partners: [{ name: 'Example Federation', logo: null }] });
    assert.deepEqual(getSite().partners, [{ name: 'Example Federation', logo: null }]);
  });

  test('privacyPolicyUrl may be null, a page or an https address', async () => {
    const { getSite, read, write } = await load(previewBuild);
    const site = read('site.json');
    for (const url of [null, '/privacy/', 'https://example.test/privacy']) {
      write('site.json', { ...site, privacyPolicyUrl: url });
      assert.equal(getSite().privacyPolicyUrl, url);
    }
  });

  test('events on the same day sort by title', async () => {
    const { getEvents, write } = await load({ SITE_ENV: 'production' });
    write('events.json', { events: [{ ...event, id: 'b', title: 'Bench open' }, { ...event, id: 'a', title: 'Squat open' }, { ...event, id: 'c', title: 'Deadlift open' }] });
    assert.deepEqual(getEvents().events.map(e => e.title), ['Bench open', 'Deadlift open', 'Squat open']);
  });
});
