import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const originalDirectory = process.cwd();
const originalMode = process.env.SITE_ENV;
const originalEnv = { SITE_URL: process.env.SITE_URL, CI: process.env.CI };
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'gs15-content-'));
const content = path.join(fixture, 'content');
fs.mkdirSync(content);
for (const dir of ['images/gym', 'images/partners', 'videos']) {
  fs.mkdirSync(path.join(fixture, 'public', dir), { recursive: true });
  for (const name of fs.readdirSync(path.join(originalDirectory, 'public', dir))) {
    fs.writeFileSync(path.join(fixture, 'public', dir, name), '');
  }
}
for (const name of ['site.json', 'prices.json', 'prices.sample.json', 'photos.json', 'events.json', 'events.sample.json', 'privacy.html', 'terms.html']) {
  fs.copyFileSync(path.join(originalDirectory, 'content', name), path.join(content, name));
}
const read = name => JSON.parse(fs.readFileSync(path.join(content, name), 'utf8'));
const write = (name, value) => fs.writeFileSync(path.join(content, name), JSON.stringify(value));

try {
  process.chdir(fixture);
  const { getLegalHtml, getPhotos, getPrices, getSite, getSiteUrl } = await import('./content.ts');
  const { formatPrice, telUrl } = await import('./format.ts');
  assert.equal(telUrl('09 622 2885'), 'tel:+6496222885');
  assert.equal(formatPrice({ price: 27.99, period: 'week' }, 'NZD'), '$27.99 / week');
  assert.equal(formatPrice({ price: null, period: null }, 'NZD'), 'Contact us for pricing');
  assert.equal(formatPrice({ price: 30, period: 'visit' }, 'NZD'), '$30 / visit');
  // SITE_URL (GS-43). Each case starts from SITE_URL, CI and SITE_ENV all unset.
  const siteUrl = env => {
    for (const name of ['SITE_URL', 'CI', 'SITE_ENV']) delete process.env[name];
    Object.assign(process.env, env);
    return getSiteUrl();
  };
  const prod = { SITE_ENV: 'production' };
  assert.equal(siteUrl({}), 'http://localhost:3000', 'unset on a local preview build');
  assert.equal(siteUrl({ SITE_URL: '' }), 'http://localhost:3000', '"" is unset');
  assert.throws(() => siteUrl({ CI: 'true' }), /SITE_URL: is not set/);
  assert.throws(() => siteUrl({ SITE_URL: '', CI: 'true' }), /SITE_URL: is not set/, 'GitHub gives "" for an unset variable');
  assert.throws(() => siteUrl(prod), /SITE_URL: is not set/);
  assert.throws(() => siteUrl({ SITE_URL: 'example.test' }), /is not a URL/);
  assert.throws(() => siteUrl({ SITE_URL: 'http://example.test' }), /must start with https:\/\//);
  assert.throws(() => siteUrl({ SITE_URL: 'https://example.test/' }), /must not end with a slash/);
  assert.throws(() => siteUrl({ SITE_URL: 'https://example.test/gym' }), /no path/);
  assert.throws(() => siteUrl({ SITE_URL: 'https://example.test?a=1' }), /no path, query/);
  assert.throws(() => siteUrl({ SITE_URL: 'https://Example.test' }), /exactly as https:\/\/example\.test/);
  assert.equal(siteUrl({ SITE_URL: ' https://example.test ', CI: 'true' }), 'https://example.test');
  assert.equal(siteUrl({ SITE_URL: 'https://example.test', ...prod }), 'https://example.test');
  assert.equal(siteUrl({ SITE_URL: 'https://preview.example.test' }), 'https://preview.example.test');
  assert.throws(() => siteUrl({ SITE_URL: 'https://preview.example.test', ...prod }), /cannot be used in a production build/);
  assert.throws(() => siteUrl({ SITE_URL: 'https://www.example.test', ...prod }), /the bare domain is canonical \(ADR-009\); www redirects to it/);
  assert.equal(siteUrl({ SITE_URL: 'http://localhost:3000' }), 'http://localhost:3000');
  assert.throws(() => siteUrl({ SITE_URL: 'http://localhost:3000', ...prod }), /must start with https:\/\//);
  assert.throws(() => siteUrl({ SITE_URL: 'https://localhost', ...prod }), /cannot be used in a production build/);

  process.env.SITE_ENV = 'preview';
  const confirmedPrices = read('prices.json');
  assert.equal(getPrices().sample, false, 'preview shows the confirmed prices, without the label');
  assert.deepEqual(getPrices().plans, confirmedPrices.plans);
  write('prices.json', { ...confirmedPrices, confirmedWithClient: null });
  const preview = getPrices();
  assert.equal(preview.sample, true, 'preview falls back to the labelled sample until prices are confirmed');
  write('prices.json', confirmedPrices);
  const samplePrices = read('prices.sample.json');
  write('prices.sample.json', { ...samplePrices, sample: false });
  assert.throws(getPrices, /prices\.sample\.json/, 'preview still checks the sample file once prices are confirmed');
  write('prices.sample.json', samplePrices);
  for (const [file, { plans }] of Object.entries({ 'prices.json': confirmedPrices, 'prices.sample.json': samplePrices })) {
    for (const { id, details } of plans) {
      assert(details.length <= 3, `${file}: plan "${id}" has ${details.length} detail lines; the card layout in globals.css (.membership-card subgrid, span 5) supports at most 3, so raise the span first`);
    }
  }
  assert.deepEqual(preview.plans.map(plan => plan.price), [27.99, 35.99, 54.99, 18.99]);
  assert.equal(preview.dayPass.price, 30);
  assert.equal(preview.weeklyPass.price, 45);
  assert.equal(getSite().address.locality, 'Penrose, Auckland 1061');
  assert.deepEqual(getSite().nav.map(link => link.label), ['Home', 'About Us', 'Events', 'Contact']);
  assert.deepEqual(getSite().outboundLinks.map(link => link.url), ['https://www.instagram.com/getstrengthgym/']);
  assert.equal(getSite().phone, '09 622 2885');
  assert.deepEqual(getSite().partners.map(partner => partner.name), ['Auckland Powerlifting Association', 'SBD New Zealand', 'New Zealand Powerlifting Federation']);
  assert.equal(getSite().email, 'info@getstrengthgym.co.nz');
  assert.deepEqual(getSite().coaches.map(coach => coach.name), ['Raynan Mishra', 'Joe Mundey']);
  assert.equal(getSite().coaches[1].photo.src, '/images/gym/joe-mundey.jpg');

  const prices = read('prices.json');
  write('prices.json', { ...prices, plans: [{ ...prices.plans[0], details: [42] }] });
  assert.throws(getPrices, /plans\[0\].details/);
  write('prices.json', { ...prices, dayPass: { price: -1, howToBuy: null } });
  assert.throws(getPrices, /dayPass.price/);
  write('prices.json', { ...prices, weeklyPass: { price: 45, howToBuy: '' } });
  assert.throws(getPrices, /howToBuy/);
  write('prices.json', prices);

  const site = read('site.json');
  for (const doc of ['privacy', 'terms']) {
    const html = getLegalHtml(doc);
    assert.ok(html.includes(`<a href="mailto:${site.email}">${site.email}</a>`), `${doc}: {email} becomes the site's address`);
    assert.doesNotMatch(html, /\{email\}|draft/i, `${doc}: no placeholder or draft label`);
    assert.doesNotMatch(fs.readFileSync(path.join(content, `${doc}.html`), 'utf8'), /info@/, `${doc}: write {email}, not the address`);
  }
  write('site.json', { ...site, email: null });
  assert.throws(() => getLegalHtml('privacy'), /needs "email"/);
  write('site.json', { ...site, home: { ...site.home, benefits: [{ title: 'Coaching', description: '' }] } });
  assert.throws(getSite, /home.benefits\[0\].description/);
  write('site.json', { ...site, about: { story: '' } });
  assert.throws(getSite, /about.story/);
  write('site.json', { ...site, outboundLinks: [{ ...site.outboundLinks[0], url: 'http://www.instagram.com/getstrengthgym/' }] });
  assert.throws(getSite, /outboundLinks\[0\]\.url" must be a full address starting with https/);
  write('site.json', { ...site, outboundLinks: [{ ...site.outboundLinks[0], url: null }] });
  assert.deepEqual(getSite().outboundLinks, [], 'a link without an address is never shown');
  write('site.json', { ...site, coaches: [{ ...site.coaches[0], bio: '' }] });
  assert.throws(getSite, /coaches\[0\]\.bio/);
  write('site.json', { ...site, coaches: [{ ...site.coaches[0], photo: { ...site.coaches[0].photo, src: '/images/gym/missing.jpg' } }] });
  assert.throws(getSite, /coaches\[0\]\.photo\.src/);
  write('site.json', { ...site, home: { ...site.home, benefits: [{ ...site.home.benefits[0], photo: '/images/gym/missing.jpg' }] } });
  assert.throws(getSite, /home.benefits\[0\].photo/);
  write('site.json', { ...site, home: { ...site.home, testimonials: [{ name: 'A lifter', quote: '' }] } });
  assert.throws(getSite, /home\.testimonials\[0\].*"quote" must be null or non-empty text/);
  write('site.json', { ...site, home: { ...site.home, reviewsUrl: '' } });
  assert.throws(getSite, /home\.reviewsUrl" must be a full address starting with https/);

  assert.equal(getPhotos().aboutGallery.length, 8);
  assert.equal(getPhotos().aboutOffers.length, 3);
  assert.equal(getPhotos().homeMembers.length, 5);
  assert.equal(site.home.testimonials.length, getPhotos().homeMembers.length, 'each testimonial photo has a review');
  const photos = read('photos.json');
  const used = (JSON.stringify(photos) + JSON.stringify(site)).match(/\/images\/gym\/[^"]+/g);
  assert.deepEqual(used.filter((src, i) => used.indexOf(src) !== i), [], 'each gym photo fills one slot only');
  write('photos.json', { ...photos, homeHero: { ...photos.homeHero, video: '/videos/Gym-Drone.mp4' } });
  assert.throws(getPhotos, /homeHero.video/);
  write('photos.json', { ...photos, homeTogether: { ...photos.homeTogether, src: photos.homeHero.video } });
  assert.throws(getPhotos, /homeTogether.src/);
  write('photos.json', { ...photos, homeTogether: { ...photos.homeTogether, src: '/images/../content/site.json' } });
  assert.throws(getPhotos, /homeTogether.src/);
  write('photos.json', { ...photos, aboutGallery: [{ ...photos.aboutGallery[0], alt: '' }] });
  assert.throws(getPhotos, /aboutGallery\[0\].alt/);
  write('photos.json', photos);

  const { getEvents } = await import('./content.ts');
  const ev = await import('./events.ts');
  const previewEvents = getEvents();
  assert.equal(previewEvents.sample, true);
  assert(previewEvents.events.every((e, i, all) => i === 0 || all[i - 1].start <= e.start), 'events sorted by start');
  const cup = previewEvents.events.find(e => e.id === 'auckland-cup-2026');
  assert.equal(cup.end, '2026-11-29');
  assert.equal(previewEvents.events.find(e => e.id === 'club-mock-meet').end, '2026-11-21', 'end defaults to start');

  const realEvents = read('events.json');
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
  write('events.json', realEvents);

  // Status comes from the dates (Auckland Cup: entries 17 Oct – 7 Nov, comp 28–29 Nov 2026).
  assert.equal(ev.eventStatus(cup, '2026-10-01').label, 'Entries open 17 Oct');
  assert.equal(ev.eventStatus(cup, '2026-10-17').key, 'open');
  assert.equal(ev.eventStatus(cup, '2026-11-07').detail, 'Closes today');
  assert.equal(ev.eventStatus(cup, '2026-11-08').key, 'closed');
  assert.equal(ev.eventStatus(cup, '2026-11-29').key, 'now');
  assert.equal(ev.eventStatus(cup, '2026-11-30').key, 'done');
  assert.equal(ev.dateRange(cup), 'Sat 28 – Sun 29 November 2026');
  assert.equal(ev.todayInAuckland(new Date('2026-11-14T12:30:00Z')), '2026-11-15', 'Auckland is ahead of UTC');
  assert.equal(ev.todayInAuckland(new Date('2026-06-30T11:59:00Z')), '2026-06-30', 'NZST is UTC+12');
  assert.match(ev.mapsUrl(cup), /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=Kolmar%2C%20Sutton/);
  assert.equal(ev.shiftMonth('2026-12', 1), '2027-01');
  assert.equal(ev.shiftMonth('2027-01', -1), '2026-12');
  const november = ev.monthGrid('2026-11');
  assert.equal(november[0], '2026-10-26', 'weeks start on Monday');
  assert.equal(november.length % 7, 0);
  assert(november.includes('2026-11-30'));
  const ics = ev.eventIcs({ ...cup, title: 'Cup, 2026; day' }, '2026-11-14');
  assert.match(ics, /DTSTART;VALUE=DATE:20261128\r\nDTEND;VALUE=DATE:20261130\r\n/);
  assert.match(ics, /SUMMARY:Cup\\, 2026\\; day\r\n/);

  process.env.SITE_ENV = 'production';
  const productionEvents = getEvents();
  assert.equal(productionEvents.sample, false);
  assert.deepEqual(productionEvents.events.map(e => e.id), realEvents.events.map(e => e.id), 'production reads events.json, never the sample');
  write('prices.json', { ...prices, confirmedWithClient: null });
  assert.throws(getPrices, /prices not confirmed/);
  write('prices.json', { ...prices, confirmedWithClient: '2026-10-28' });
  const production = getPrices();
  assert.equal(production.sample, false);
  assert.deepEqual(production.plans, prices.plans, 'production reads prices.json, never the sample');
  console.log('content: preview isolation, validation, photos and production gate passed');
} finally {
  process.chdir(originalDirectory);
  if (originalMode === undefined) delete process.env.SITE_ENV;
  else process.env.SITE_ENV = originalMode;
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  assert.equal(path.dirname(path.resolve(fixture)), path.resolve(os.tmpdir()));
  fs.rmSync(fixture, { recursive: true, force: true });
}
