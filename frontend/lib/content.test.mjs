import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, test, vi } from 'vitest';
import * as ev from './events.ts';
import { formatPrice, telUrl } from './format.ts';

// Each test gets its own copy of content/ and empty copies of the public/ files the loader
// checks, and loads lib/content.ts afresh from there (it reads process.cwd() when loaded), so no
// test sees another test's edits. Vitest's forks pool allows the process.chdir().
const frontend = fileURLToPath(new URL('..', import.meta.url));
const originalDirectory = process.cwd();
const originalEnv = { SITE_ENV: process.env.SITE_ENV, SITE_URL: process.env.SITE_URL, CI: process.env.CI };
const fixtures = [];

async function load(env = {}) {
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
    content,
    read: name => JSON.parse(fs.readFileSync(path.join(content, name), 'utf8')),
    write: (name, value) => fs.writeFileSync(path.join(content, name), JSON.stringify(value)),
  };
}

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

const previewBuild = { SITE_ENV: 'preview' };
const productionBuild = { SITE_ENV: 'production' };

describe('lib/format.ts', () => {
  test('telUrl and formatPrice', () => {
    assert.equal(telUrl('09 622 2885'), 'tel:+6496222885');
    assert.equal(formatPrice({ price: 27.99, period: 'week' }, 'NZD'), '$27.99 / week');
    assert.equal(formatPrice({ price: null, period: null }, 'NZD'), 'Contact us for pricing');
    assert.equal(formatPrice({ price: 30, period: 'visit' }, 'NZD'), '$30 / visit');
  });
});

// SITE_URL (GS-43). Each case starts from SITE_URL, CI and SITE_ENV all unset.
describe('getSiteUrl', () => {
  let getSiteUrl;
  beforeEach(async () => ({ getSiteUrl } = await load()));
  const siteUrl = env => {
    for (const name of ['SITE_URL', 'CI', 'SITE_ENV']) delete process.env[name];
    Object.assign(process.env, env);
    return getSiteUrl();
  };
  const prod = { SITE_ENV: 'production' };

  test('unset is allowed only on a local preview build', () => {
    assert.equal(siteUrl({}), 'http://localhost:3000', 'unset on a local preview build');
    assert.equal(siteUrl({ SITE_URL: '' }), 'http://localhost:3000', '"" is unset');
    assert.throws(() => siteUrl({ CI: 'true' }), /SITE_URL: is not set/);
    assert.throws(() => siteUrl({ SITE_URL: '', CI: 'true' }), /SITE_URL: is not set/, 'GitHub gives "" for an unset variable');
    assert.throws(() => siteUrl(prod), /SITE_URL: is not set/);
  });

  test('must be an https origin, written exactly', () => {
    assert.throws(() => siteUrl({ SITE_URL: 'example.test' }), /is not a URL/);
    assert.throws(() => siteUrl({ SITE_URL: 'http://example.test' }), /must start with https:\/\//);
    assert.throws(() => siteUrl({ SITE_URL: 'https://example.test/' }), /must not end with a slash/);
    assert.throws(() => siteUrl({ SITE_URL: 'https://example.test/gym' }), /no path/);
    assert.throws(() => siteUrl({ SITE_URL: 'https://example.test?a=1' }), /no path, query/);
    assert.throws(() => siteUrl({ SITE_URL: 'https://Example.test' }), /exactly as https:\/\/example\.test/);
    assert.equal(siteUrl({ SITE_URL: ' https://example.test ', CI: 'true' }), 'https://example.test');
  });

  test('production refuses preview and www addresses', () => {
    assert.equal(siteUrl({ SITE_URL: 'https://example.test', ...prod }), 'https://example.test');
    assert.equal(siteUrl({ SITE_URL: 'https://preview.example.test' }), 'https://preview.example.test');
    assert.throws(() => siteUrl({ SITE_URL: 'https://preview.example.test', ...prod }), /cannot be used in a production build/);
    assert.throws(() => siteUrl({ SITE_URL: 'https://www.example.test', ...prod }), /the bare domain is canonical \(ADR-009\); www redirects to it/);
  });

  test('localhost is allowed in preview only', () => {
    assert.equal(siteUrl({ SITE_URL: 'http://localhost:3000' }), 'http://localhost:3000');
    assert.throws(() => siteUrl({ SITE_URL: 'http://localhost:3000', ...prod }), /must start with https:\/\//);
    assert.throws(() => siteUrl({ SITE_URL: 'https://localhost', ...prod }), /cannot be used in a production build/);
  });
});

describe('prices', () => {
  test('a preview build shows the confirmed prices, without the label', async () => {
    const { getPrices, read } = await load(previewBuild);
    const confirmedPrices = read('prices.json');
    assert.equal(getPrices().sample, false, 'preview shows the confirmed prices, without the label');
    assert.deepEqual(getPrices().plans, confirmedPrices.plans);
  });

  test('a preview build falls back to the labelled sample until prices are confirmed', async () => {
    const { getPrices, read, write } = await load(previewBuild);
    const confirmedPrices = read('prices.json');
    write('prices.json', { ...confirmedPrices, confirmedWithClient: null });
    const preview = getPrices();
    assert.equal(preview.sample, true, 'preview falls back to the labelled sample until prices are confirmed');
    assert.deepEqual(preview.plans.map(plan => plan.price), [27.99, 35.99, 54.99, 18.99]);
    assert.equal(preview.dayPass.price, 30);
    assert.equal(preview.weeklyPass.price, 45);
  });

  test('a preview build still checks the sample file once prices are confirmed', async () => {
    const { getPrices, read, write } = await load(previewBuild);
    const samplePrices = read('prices.sample.json');
    write('prices.sample.json', { ...samplePrices, sample: false });
    assert.throws(getPrices, /prices\.sample\.json/, 'preview still checks the sample file once prices are confirmed');
  });

  test('every plan fits the card layout', async () => {
    const { read } = await load(previewBuild);
    const confirmedPrices = read('prices.json');
    const samplePrices = read('prices.sample.json');
    for (const [file, { plans }] of Object.entries({ 'prices.json': confirmedPrices, 'prices.sample.json': samplePrices })) {
      for (const { id, details } of plans) {
        assert(details.length <= 3, `${file}: plan "${id}" has ${details.length} detail lines; the card layout in globals.css (.membership-card subgrid, span 5) supports at most 3, so raise the span first`);
      }
    }
  });

  test('invalid prices name the field', async () => {
    const { getPrices, read, write } = await load(previewBuild);
    const prices = read('prices.json');
    write('prices.json', { ...prices, plans: [{ ...prices.plans[0], details: [42] }] });
    assert.throws(getPrices, /plans\[0\].details/);
    write('prices.json', { ...prices, dayPass: { price: -1, howToBuy: null } });
    assert.throws(getPrices, /dayPass.price/);
    write('prices.json', { ...prices, weeklyPass: { price: 45, howToBuy: '' } });
    assert.throws(getPrices, /howToBuy/);
  });

  test('a production build stops while prices are unconfirmed', async () => {
    const { getPrices, read, write } = await load(productionBuild);
    const prices = read('prices.json');
    write('prices.json', { ...prices, confirmedWithClient: null });
    assert.throws(getPrices, /prices not confirmed/);
  });

  test('a production build reads prices.json, never the sample', async () => {
    const { getPrices, read, write } = await load(productionBuild);
    const prices = read('prices.json');
    write('prices.json', { ...prices, confirmedWithClient: '2026-10-28' });
    const production = getPrices();
    assert.equal(production.sample, false);
    assert.deepEqual(production.plans, prices.plans, 'production reads prices.json, never the sample');
  });
});

describe('site.json', () => {
  test('the live site facts', async () => {
    const { getSite } = await load(previewBuild);
    assert.equal(getSite().address.locality, 'Penrose, Auckland 1061');
    assert.deepEqual(getSite().nav.map(link => link.label), ['Home', 'About Us', 'Events', 'Contact']);
    assert.deepEqual(getSite().outboundLinks.map(link => link.url), ['https://www.instagram.com/getstrengthgym/']);
    assert.equal(getSite().phone, '09 622 2885');
    assert.deepEqual(getSite().partners.map(partner => partner.name), ['Auckland Powerlifting Association', 'SBD New Zealand', 'New Zealand Powerlifting Federation']);
    assert.equal(getSite().email, 'info@getstrengthgym.co.nz');
    assert.deepEqual(getSite().coaches.map(coach => coach.name), ['Raynan Mishra', 'Joe Mundey']);
    assert.equal(getSite().coaches[1].photo.src, '/images/gym/joe-mundey.jpg');
  });

  test('invalid site content names the field', async () => {
    const { getSite, read, write } = await load(previewBuild);
    const site = read('site.json');
    write('site.json', { ...site, home: { ...site.home, benefits: [{ title: 'Coaching', description: '' }] } });
    assert.throws(getSite, /home.benefits\[0\].description/);
    write('site.json', { ...site, about: { story: '' } });
    assert.throws(getSite, /about.story/);
    write('site.json', { ...site, coaches: [{ ...site.coaches[0], bio: '' }] });
    assert.throws(getSite, /coaches\[0\]\.bio/);
    write('site.json', { ...site, coaches: [{ ...site.coaches[0], photo: { ...site.coaches[0].photo, src: '/images/gym/missing.jpg' } }] });
    assert.throws(getSite, /coaches\[0\]\.photo\.src/);
    write('site.json', { ...site, home: { ...site.home, benefits: [{ ...site.home.benefits[0], photo: '/images/gym/missing.jpg' }] } });
    assert.throws(getSite, /home.benefits\[0\].photo/);
    write('site.json', { ...site, outboundLinks: [{ ...site.outboundLinks[0], url: 'http://www.instagram.com/getstrengthgym/' }] });
    assert.throws(getSite, /outboundLinks\[0\]\.url" must be a full address starting with https/);
    write('site.json', { ...site, home: { ...site.home, testimonials: [{ name: 'A lifter', quote: '' }] } });
    assert.throws(getSite, /home\.testimonials\[0\].*"quote" must be null or non-empty text/);
    write('site.json', { ...site, home: { ...site.home, reviewsUrl: '' } });
    assert.throws(getSite, /home\.reviewsUrl" must be a full address starting with https/);
  });

  test('a link without an address is never shown', async () => {
    const { getSite, read, write } = await load(previewBuild);
    const site = read('site.json');
    write('site.json', { ...site, outboundLinks: [{ ...site.outboundLinks[0], url: null }] });
    assert.deepEqual(getSite().outboundLinks, []);
  });
});

// Privacy policy and terms (GS-44).
describe('getLegalHtml', () => {
  test.each(['privacy', 'terms'])('%s.html shows the site\'s email in place of {email}', async doc => {
    const { getLegalHtml, getSite, content } = await load(previewBuild);
    const { email } = getSite();
    const html = getLegalHtml(doc);
    assert.ok(html.includes(`<a href="mailto:${email}">${email}</a>`), '{email} becomes the site\'s address');
    assert.doesNotMatch(html, /\{email\}|draft/i, 'no placeholder or draft label');
    assert.doesNotMatch(fs.readFileSync(path.join(content, `${doc}.html`), 'utf8'), /info@/, 'write {email}, not the address');
  });

  test('needs an email in site.json', async () => {
    const { getLegalHtml, read, write } = await load(previewBuild);
    write('site.json', { ...read('site.json'), email: null });
    assert.throws(() => getLegalHtml('privacy'), /needs "email"/);
  });
});

describe('photos.json', () => {
  test('the photo slots', async () => {
    const { getPhotos, getSite } = await load(previewBuild);
    assert.equal(getPhotos().aboutGallery.length, 8);
    assert.equal(getPhotos().aboutOffers.length, 3);
    assert.equal(getPhotos().homeMembers.length, 5);
    assert.equal(getSite().home.testimonials.length, getPhotos().homeMembers.length, 'each testimonial photo has a review');
  });

  test('each gym photo fills one slot only', async () => {
    const { read } = await load(previewBuild);
    const photos = read('photos.json');
    const site = read('site.json');
    const used = (JSON.stringify(photos) + JSON.stringify(site)).match(/\/images\/gym\/[^"]+/g);
    assert.deepEqual(used.filter((src, i) => used.indexOf(src) !== i), [], 'each gym photo fills one slot only');
  });

  test('invalid photos name the field', async () => {
    const { getPhotos, read, write } = await load(previewBuild);
    const photos = read('photos.json');
    write('photos.json', { ...photos, homeHero: { ...photos.homeHero, video: '/videos/Gym-Drone.mp4' } });
    assert.throws(getPhotos, /homeHero.video/);
    write('photos.json', { ...photos, homeTogether: { ...photos.homeTogether, src: photos.homeHero.video } });
    assert.throws(getPhotos, /homeTogether.src/);
    write('photos.json', { ...photos, homeTogether: { ...photos.homeTogether, src: '/images/../content/site.json' } });
    assert.throws(getPhotos, /homeTogether.src/);
    write('photos.json', { ...photos, aboutGallery: [{ ...photos.aboutGallery[0], alt: '' }] });
    assert.throws(getPhotos, /aboutGallery\[0\].alt/);
  });
});

describe('events', () => {
  test('a preview build shows the sample events, sorted', async () => {
    const { getEvents } = await load(previewBuild);
    const previewEvents = getEvents();
    assert.equal(previewEvents.sample, true);
    assert(previewEvents.events.every((e, i, all) => i === 0 || all[i - 1].start <= e.start), 'events sorted by start');
    const cup = previewEvents.events.find(e => e.id === 'auckland-cup-2026');
    assert.equal(cup.end, '2026-11-29');
    assert.equal(previewEvents.events.find(e => e.id === 'club-mock-meet').end, '2026-11-21', 'end defaults to start');
  });

  test('invalid events name the field', async () => {
    const { getEvents, write } = await load(previewBuild);
    const valid = { id: 'meet', title: 'Meet', type: 'competition', start: '2027-03-06', venue: 'GS', organiser: 'GS' };
    write('events.json', { events: [{ ...valid, start: '2027-02-30' }] });
    assert.throws(getEvents, /events\[0\].start/);
    write('events.json', { events: [{ ...valid, end: '2027-03-05' }] });
    assert.throws(getEvents, /events\[0\].end/);
    write('events.json', { events: [{ ...valid, entriesOpen: '2027-02-01' }] });
    assert.throws(getEvents, /both "entriesOpen" and "entriesClose"/);
    write('events.json', { events: [{ ...valid, entriesOpen: '2027-02-01', entriesClose: '2027-03-07' }] });
    assert.throws(getEvents, /entriesClose <= start/);
    write('events.json', { events: [{ ...valid, type: 'gym', entriesOpen: '2027-02-01', entriesClose: '2027-02-08' }] });
    assert.throws(getEvents, /competitions only/);
    write('events.json', { events: [{ ...valid, entryUrl: 'https://example.com/' }] });
    assert.throws(getEvents, /entryUrl/);
    write('events.json', { events: [valid, valid] });
    assert.throws(getEvents, /duplicates "meet"/);
    write('events.json', { events: [{ ...valid, staus: 'open' }] });
    assert.throws(getEvents, /unknown field "staus"/);
    write('events.json', { sample: true, events: [] });
    assert.throws(getEvents, /must not be true/);
  });

  test('a production build reads events.json, never the sample', async () => {
    const { getEvents, read } = await load(productionBuild);
    const realEvents = read('events.json');
    const productionEvents = getEvents();
    assert.equal(productionEvents.sample, false);
    assert.deepEqual(productionEvents.events.map(e => e.id), realEvents.events.map(e => e.id), 'production reads events.json, never the sample');
  });
});

// Status comes from the dates (Auckland Cup: entries 17 Oct – 7 Nov, comp 28–29 Nov 2026).
describe('lib/events.ts', () => {
  let cup;
  beforeAll(async () => {
    cup = (await load(previewBuild)).getEvents().events.find(e => e.id === 'auckland-cup-2026');
  });

  test('eventStatus follows the dates', () => {
    assert.equal(ev.eventStatus(cup, '2026-10-01').label, 'Entries open 17 Oct');
    assert.equal(ev.eventStatus(cup, '2026-10-17').key, 'open');
    assert.equal(ev.eventStatus(cup, '2026-11-07').detail, 'Closes today');
    assert.equal(ev.eventStatus(cup, '2026-11-08').key, 'closed');
    assert.equal(ev.eventStatus(cup, '2026-11-29').key, 'now');
    assert.equal(ev.eventStatus(cup, '2026-11-30').key, 'done');
  });

  test('dateRange', () => {
    assert.equal(ev.dateRange(cup), 'Sat 28 – Sun 29 November 2026');
  });

  test('todayInAuckland', () => {
    assert.equal(ev.todayInAuckland(new Date('2026-11-14T12:30:00Z')), '2026-11-15', 'Auckland is ahead of UTC');
    assert.equal(ev.todayInAuckland(new Date('2026-06-30T11:59:00Z')), '2026-06-30', 'NZST is UTC+12');
  });

  test('mapsUrl', () => {
    assert.match(ev.mapsUrl(cup), /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=Kolmar%2C%20Sutton/);
  });

  test('shiftMonth and monthGrid', () => {
    assert.equal(ev.shiftMonth('2026-12', 1), '2027-01');
    assert.equal(ev.shiftMonth('2027-01', -1), '2026-12');
    const november = ev.monthGrid('2026-11');
    assert.equal(november[0], '2026-10-26', 'weeks start on Monday');
    assert.equal(november.length % 7, 0);
    assert(november.includes('2026-11-30'));
  });

  test('eventIcs', () => {
    const ics = ev.eventIcs({ ...cup, title: 'Cup, 2026; day' }, '2026-11-14');
    assert.match(ics, /DTSTART;VALUE=DATE:20261128\r\nDTEND;VALUE=DATE:20261130\r\n/);
    assert.match(ics, /SUMMARY:Cup\\, 2026\\; day\r\n/);
  });
});
