// Build-time content loader (ADR-006). Reads JSON from frontend/content/
// while `next build` runs; nothing here is shipped to the browser.
//
// Server-only: this module uses node:fs. The `server-only` package is not installed
// (it is not one of this project's dependencies), so import this only from server
// components or next.config.ts, never from a "use client" file.
//
// Invalid content throws an error naming the file and field, which fails the build.

import fs from "node:fs";
import path from "node:path";
import type { GymEvent } from "./events";

const CONTENT_DIR = path.join(process.cwd(), "content");

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// ---------------------------------------------------------------------------
// Build mode
// ---------------------------------------------------------------------------

/** Anything other than SITE_ENV=production is a preview build. */
export function isPreviewBuild(): boolean {
  return process.env.SITE_ENV !== "production";
}

/**
 * The site's origin, e.g. https://example.test, from the SITE_URL variable (GS-43). Robots,
 * sitemap and canonical URLs are built from it; the domain itself is never committed (ADR-008).
 * Unset (or "") is allowed only on a local preview build, which gets http://localhost:3000.
 */
export function getSiteUrl(): string {
  const raw = (process.env.SITE_URL ?? "").trim();
  const production = !isPreviewBuild();
  const example = "Set it to the site's origin, e.g. SITE_URL=https://example.test";
  if (raw === "") {
    if (production || process.env.CI) fail("SITE_URL", `is not set, and this build needs it. ${example}`);
    return "http://localhost:3000";
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    fail("SITE_URL", `"${raw}" is not a URL. ${example}`);
  }
  const localhost = url.hostname === "localhost";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && localhost && !production)) {
    fail("SITE_URL", `"${raw}" must start with https:// (http://localhost is allowed in preview only)`);
  }
  if (raw.endsWith("/")) fail("SITE_URL", `"${raw}" must not end with a slash`);
  if (url.pathname !== "/" || raw.includes("?") || raw.includes("#")) {
    fail("SITE_URL", `"${raw}" must be an origin only: no path, query or #fragment`);
  }
  if (production && (localhost || url.hostname.startsWith("preview."))) {
    fail("SITE_URL", `"${raw}" is a preview or local address, so it cannot be used in a production build`);
  }
  if (production && url.hostname.startsWith("www.")) {
    fail("SITE_URL", `"${raw}" must not start with www.: the bare domain is canonical (ADR-009); www redirects to it`);
  }
  // Anything else new URL() would quietly change: a user:password@, a default port, capitals.
  if (url.origin !== raw) fail("SITE_URL", `"${raw}" must be written exactly as ${url.origin}`);
  return url.origin;
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`);
}

function isRealDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function requireString(
  file: string,
  data: Record<string, unknown>,
  field: string,
  label = field,
): string {
  const value = data[field];
  if (typeof value !== "string" || value.trim() === "") {
    fail(file, `"${label}" is required and must be non-empty text`);
  }
  return value;
}

function rejectUnknownFields(file: string, data: Record<string, unknown>, allowed: string[]) {
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) {
      fail(file, `unknown field "${key}" (allowed: ${allowed.join(", ")})`);
    }
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ---------------------------------------------------------------------------
// Prices
// ---------------------------------------------------------------------------

export type Plan = {
  id: string;
  name: string;
  price: number | null;
  period: string | null;
  details: string[];
};

export type Prices = {
  currency: string;
  confirmedWithClient: string | null; // YYYY-MM-DD the client confirmed, or null
  sample: boolean;
  plans: Plan[];
  dayPass: Pass;
  weeklyPass: Pass;
};

export type Pass = { price: number | null; howToBuy: string | null };

function readPass(file: string, data: Record<string, unknown>, field: "dayPass" | "weeklyPass"): Pass {
  const pass = data[field];
  if (!isObject(pass)) fail(file, `"${field}" must be an object`);
  rejectUnknownFields(`${file} ${field}`, pass, ["price", "howToBuy"]);
  const price = pass.price;
  if (!(price === null || (typeof price === "number" && Number.isFinite(price) && price > 0))) {
    fail(file, `"${field}.price" must be null or a positive number`);
  }
  return { price, howToBuy: optionalString(`${file} ${field}`, pass, "howToBuy") };
}

function readPricesFile(filename: string): Prices {
  const file = `content/${filename}`;
  let data: unknown;
  try {
    data = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, filename), "utf8"));
  } catch (err) {
    fail(file, `could not read as JSON (${(err as Error).message})`);
  }
  if (!isObject(data)) fail(file, "must be a JSON object");
  rejectUnknownFields(file, data, ["sample", "currency", "confirmedWithClient", "plans", "dayPass", "weeklyPass"]);

  const currency = requireString(file, data, "currency");

  const confirmed = data.confirmedWithClient;
  if (!(confirmed === null || (typeof confirmed === "string" && isRealDate(confirmed)))) {
    fail(file, `"confirmedWithClient" must be null or YYYY-MM-DD`);
  }

  if (data.sample !== undefined && typeof data.sample !== "boolean") {
    fail(file, `"sample" must be true or false`);
  }

  if (!Array.isArray(data.plans) || data.plans.length === 0) {
    fail(file, `"plans" must be a non-empty list`);
  }
  const seen = new Set<string>();
  const plans = data.plans.map((plan: unknown, i: number): Plan => {
    const where = `plans[${i}]`;
    if (!isObject(plan)) fail(file, `"${where}" must be an object`);
    rejectUnknownFields(`${file} ${where}`, plan, ["id", "name", "price", "period", "details"]);

    const id = requireString(file, plan, "id", `${where}.id`);
    if (!SLUG.test(id)) fail(file, `"${where}.id" must be lower-case words separated by hyphens`);
    if (seen.has(id)) fail(file, `"${where}.id" duplicates "${id}"`);
    seen.add(id);

    const name = requireString(file, plan, "name", `${where}.name`);

    const price = plan.price;
    if (!(price === null || (typeof price === "number" && Number.isFinite(price) && price > 0))) {
      fail(file, `"${where}.price" must be null or a positive number`);
    }
    const period = plan.period;
    if (!(period === null || (typeof period === "string" && period.trim() !== ""))) {
      fail(file, `"${where}.period" must be null or text such as "week" or "month"`);
    }
    const details = plan.details;
    if (!Array.isArray(details) || !details.every(detail => typeof detail === "string" && detail.trim() !== "")) {
      fail(file, `"${where}.details" must be a list of non-empty text`);
    }
    return { id, name, price, period, details };
  });

  return {
    currency, confirmedWithClient: confirmed, sample: data.sample === true, plans,
    dayPass: readPass(file, data, "dayPass"), weeklyPass: readPass(file, data, "weeklyPass"),
  };
}

/**
 * Prices for this build.
 * - Production: content/prices.json, and the build fails unless the client has confirmed
 *   them (the launch check). The sample file is never read.
 * - Preview: the same prices once the client has confirmed them, and the labelled
 *   content/prices.sample.json until then (ADR-013). Both files are always validated, so
 *   mistakes in either show up on everyday builds, not first at deploy time.
 */
export function getPrices(): Prices {
  const real = readPricesFile("prices.json");
  if (real.sample) fail("content/prices.json", `"sample" must not be true in the real price list`);

  if (!isPreviewBuild()) {
    if (real.confirmedWithClient === null) {
      fail(
        "content/prices.json",
        `prices not confirmed with the client. "confirmedWithClient" is null, so this ` +
          `production build has been stopped. Confirm the prices with GetStrength, then set ` +
          `"confirmedWithClient" to the date they confirmed (YYYY-MM-DD). ` +
          `See docs/maintenance/content-changes.md.`,
      );
    }
    return real;
  }

  const sample = readPricesFile("prices.sample.json");
  if (!sample.sample) fail("content/prices.sample.json", `"sample" must be true`);
  return real.confirmedWithClient === null ? sample : real;
}

// ---------------------------------------------------------------------------
// Site facts (header, footer, Join button)
// ---------------------------------------------------------------------------

export type NavLink = { label: string; href: string };
export type OutboundLink = { label: string; service: string; url: string };

export type Site = {
  name: string;
  address: { street: string; locality: string };
  memberAccessHours: string | null; // null until the client confirms
  staffedHours: string | null;
  phone: string | null; // null until the client confirms
  email: string | null;
  joinUrl: string;
  privacyPolicyUrl: string | null;
  nav: NavLink[];
  outboundLinks: OutboundLink[]; // links whose URL is still null are left out
  home: {
    introduction: string;
    whyIntroduction: string;
    benefits: { title: string; description: string; photo: string }[];
    togetherIntroduction: string;
    testimonials: { name: string; quote: string | null }[]; // Google reviews, one per homeMembers photo; null until pasted in
    reviewsUrl: string; // all the gym's reviews on Google Maps
  };
  about: { story: string };
  coaches: { name: string; bio: string; photo: Photo }[]; // Home and About, in this order; photos alternate sides
  partners: { name: string; logo: string | null }[]; // logo is null until its file is supplied; the name shows instead
};

const SITE_FIELDS = [
  "name",
  "address",
  "memberAccessHours",
  "staffedHours",
  "phone",
  "email",
  "joinUrl",
  "privacyPolicyUrl",
  "nav",
  "outboundLinks",
  "home",
  "about",
  "coaches",
  "partners",
];

function optionalString(file: string, data: Record<string, unknown>, field: string): string | null {
  const value = data[field];
  if (!(value === null || (typeof value === "string" && value.trim() !== ""))) {
    fail(file, `"${field}" must be null or non-empty text`);
  }
  return value;
}

function requireUrl(file: string, value: unknown, label: string): string {
  if (typeof value !== "string" || !value.startsWith("https://")) {
    fail(file, `"${label}" must be a full address starting with https://`);
  }
  return value;
}

/** Facts shown on every page: content/site.json. */
export function getSite(): Site {
  const file = "content/site.json";
  let data: unknown;
  try {
    data = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "site.json"), "utf8"));
  } catch (err) {
    fail(file, `could not read as JSON (${(err as Error).message})`);
  }
  if (!isObject(data)) fail(file, "must be a JSON object");
  rejectUnknownFields(file, data, SITE_FIELDS);

  const name = requireString(file, data, "name");

  if (!isObject(data.address)) fail(file, `"address" must be an object with "street" and "locality"`);
  rejectUnknownFields(`${file} address`, data.address, ["street", "locality"]);
  const address = {
    street: requireString(file, data.address, "street", "address.street"),
    locality: requireString(file, data.address, "locality", "address.locality"),
  };

  const memberAccessHours = optionalString(file, data, "memberAccessHours");
  const staffedHours = optionalString(file, data, "staffedHours");
  const phone = optionalString(file, data, "phone");
  const email = optionalString(file, data, "email");
  const joinUrl = requireUrl(file, data.joinUrl, "joinUrl");
  const privacy = data.privacyPolicyUrl;
  if (!(privacy === null || (typeof privacy === "string" && /^(\/|https:\/\/)/.test(privacy)))) {
    fail(file, `"privacyPolicyUrl" must be null, a page such as /privacy/, or an https:// address`);
  }
  const privacyPolicyUrl = privacy;

  if (!Array.isArray(data.nav) || data.nav.length === 0) fail(file, `"nav" must be a non-empty list`);
  const nav = data.nav.map((link: unknown, i: number): NavLink => {
    const where = `nav[${i}]`;
    if (!isObject(link)) fail(file, `"${where}" must be an object`);
    rejectUnknownFields(`${file} ${where}`, link, ["label", "href"]);
    const href = requireString(file, link, "href", `${where}.href`);
    // Internal pages only, with the trailing slash S3 + CloudFront need (ADR-005, ADR-007).
    if (!href.startsWith("/") || !href.endsWith("/")) {
      fail(file, `"${where}.href" must start and end with /, e.g. /about/`);
    }
    return { label: requireString(file, link, "label", `${where}.label`), href };
  });

  if (!Array.isArray(data.outboundLinks)) fail(file, `"outboundLinks" must be a list`);
  const outboundLinks = data.outboundLinks.flatMap((link: unknown, i: number): OutboundLink[] => {
    const where = `outboundLinks[${i}]`;
    if (!isObject(link)) fail(file, `"${where}" must be an object`);
    rejectUnknownFields(`${file} ${where}`, link, ["label", "service", "url"]);
    const label = requireString(file, link, "label", `${where}.label`);
    const service = requireString(file, link, "service", `${where}.service`);
    // A null URL is a link we don't have yet. Leave it out rather than ship a dead link.
    if (link.url === null) return [];
    return [{ label, service, url: requireUrl(file, link.url, `${where}.url`) }];
  });

  if (!isObject(data.home)) fail(file, '"home" must be an object');
  rejectUnknownFields(file + " home", data.home, ["introduction", "whyIntroduction", "benefits", "togetherIntroduction", "testimonials", "reviewsUrl"]);
  const benefits = data.home.benefits;
  if (!Array.isArray(benefits) || benefits.length === 0) fail(file, '"home.benefits" must be a non-empty list');
  if (!Array.isArray(data.home.testimonials)) fail(file, '"home.testimonials" must be a list');
  const home = {
    introduction: requireString(file, data.home, "introduction", "home.introduction"),
    whyIntroduction: requireString(file, data.home, "whyIntroduction", "home.whyIntroduction"),
    togetherIntroduction: requireString(file, data.home, "togetherIntroduction", "home.togetherIntroduction"),
    reviewsUrl: requireUrl(file, data.home.reviewsUrl, "home.reviewsUrl"),
    testimonials: data.home.testimonials.map((item: unknown, i: number) => {
      const where = `home.testimonials[${i}]`;
      if (!isObject(item)) fail(file, `"${where}" must be an object with "name" and "quote"`);
      rejectUnknownFields(`${file} ${where}`, item, ["name", "quote"]);
      return { name: requireString(file, item, "name", `${where}.name`), quote: optionalString(`${file} ${where}`, item, "quote") };
    }),
    benefits: benefits.map((benefit: unknown, i: number) => {
      const where = "home.benefits[" + i + "]";
      if (!isObject(benefit)) fail(file, where + " must be an object");
      rejectUnknownFields(file + " " + where, benefit, ["title", "description", "photo"]);
      const title = requireString(file, benefit, "title", where + ".title");
      const description = requireString(file, benefit, "description", where + ".description");
      return { title, description, photo: requirePublicFile(file, benefit, "photo", where + ".photo") };
    }),
  };

  if (!isObject(data.about)) fail(file, '"about" must be an object');
  rejectUnknownFields(file + " about", data.about, ["story"]);
  const about = { story: requireString(file, data.about, "story", "about.story") };

  if (!Array.isArray(data.coaches) || data.coaches.length === 0) fail(file, '"coaches" must be a non-empty list');
  const coaches = data.coaches.map((coach: unknown, i: number) => {
    const where = `coaches[${i}]`;
    if (!isObject(coach)) fail(file, `"${where}" must be an object with "name", "bio" and "photo"`);
    rejectUnknownFields(`${file} ${where}`, coach, ["name", "bio", "photo"]);
    return {
      name: requireString(file, coach, "name", `${where}.name`),
      bio: requireString(file, coach, "bio", `${where}.bio`),
      photo: readPhoto(file, coach.photo, `${where}.photo`),
    };
  });

  if (!Array.isArray(data.partners)) fail(file, `"partners" must be a list (it may be empty)`);
  const partners = data.partners.map((partner: unknown, i: number) => {
    const where = `partners[${i}]`;
    if (!isObject(partner)) fail(file, `"${where}" must be an object`);
    rejectUnknownFields(`${file} ${where}`, partner, ["name", "logo"]);
    return {
      name: requireString(file, partner, "name", `${where}.name`),
      logo: partner.logo === null ? null : requirePublicFile(file, partner, "logo", `${where}.logo`),
    };
  });

  return {
    name,
    address,
    memberAccessHours,
    staffedHours,
    phone,
    email,
    joinUrl,
    privacyPolicyUrl,
    nav,
    outboundLinks,
    home,
    about,
    coaches,
    partners,
  };
}

// ---------------------------------------------------------------------------
// Privacy policy and terms (GS-44)
// ---------------------------------------------------------------------------

export type LegalDoc = "privacy" | "terms";

/** The gym's wording, content/privacy.html or terms.html, with {email} as a link to the site's address. */
export function getLegalHtml(doc: LegalDoc): string {
  const file = `content/${doc}.html`;
  const { email } = getSite();
  if (!email) fail(file, `needs "email" in content/site.json: the gym's wording tells people to write to it`);
  return fs.readFileSync(path.join(CONTENT_DIR, `${doc}.html`), "utf8")
    .replaceAll("{email}", `<a href="mailto:${email}">${email}</a>`);
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

export type Photo = { src: string; alt: string };

export type Photos = {
  homeHero: { video: string; poster: string }; // decorative, so no alt text
  homeTogether: Photo;
  aboutStory: Photo;
  aboutGallery: Photo[];
  aboutOffers: Photo[]; // same order as OFFERS in app/about/page.tsx
  homeMembers: Photo[]; // testimonial row, same order as site.json home.testimonials
  eventsHero: Photo;
  contactHero: Photo; // dark photo header on Contact
};

const PUBLIC_DIR = path.join(process.cwd(), "public");

function requirePublicFile(file: string, data: Record<string, unknown>, field: string, label: string,
  folder: "images" | "videos" = "images"): string {
  const src = requireString(file, data, field, label);
  // Exact-case match: S3 paths are case-sensitive, Windows and macOS file systems are not.
  const dir = path.join(PUBLIC_DIR, path.dirname(src));
  if (!src.startsWith(`/${folder}/`) || src.includes("..") || !fs.existsSync(dir) || !fs.readdirSync(dir).includes(path.basename(src))) {
    fail(file, `"${label}" must be an existing file under public/${folder}/`);
  }
  return src;
}

function readPhoto(file: string, value: unknown, label: string): Photo {
  if (!isObject(value)) fail(file, `"${label}" must be an object with "src" and "alt"`);
  rejectUnknownFields(`${file} ${label}`, value, ["src", "alt"]);
  return {
    src: requirePublicFile(file, value, "src", `${label}.src`),
    alt: requireString(file, value, "alt", `${label}.alt`),
  };
}

/** Approved gym photos and the hero video, and where each one is used: content/photos.json. */
export function getPhotos(): Photos {
  const file = "content/photos.json";
  let data: unknown;
  try {
    data = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "photos.json"), "utf8"));
  } catch (err) {
    fail(file, `could not read as JSON (${(err as Error).message})`);
  }
  if (!isObject(data)) fail(file, "must be a JSON object");
  rejectUnknownFields(file, data, ["homeHero", "homeTogether", "aboutStory", "aboutGallery", "aboutOffers", "homeMembers", "eventsHero", "contactHero"]);
  for (const list of ["aboutGallery", "aboutOffers", "homeMembers"]) {
    if (!Array.isArray(data[list]) || data[list].length === 0) fail(file, `"${list}" must be a non-empty list`);
  }
  if (!isObject(data.homeHero)) fail(file, '"homeHero" must be an object with "video" and "poster"');
  rejectUnknownFields(file + " homeHero", data.homeHero, ["video", "poster"]);
  return {
    homeHero: {
      video: requirePublicFile(file, data.homeHero, "video", "homeHero.video", "videos"),
      poster: requirePublicFile(file, data.homeHero, "poster", "homeHero.poster"),
    },
    homeTogether: readPhoto(file, data.homeTogether, "homeTogether"),
    aboutStory: readPhoto(file, data.aboutStory, "aboutStory"),
    aboutGallery: (data.aboutGallery as unknown[]).map((photo, i) => readPhoto(file, photo, `aboutGallery[${i}]`)),
    aboutOffers: (data.aboutOffers as unknown[]).map((photo, i) => readPhoto(file, photo, `aboutOffers[${i}]`)),
    homeMembers: (data.homeMembers as unknown[]).map((photo, i) => readPhoto(file, photo, `homeMembers[${i}]`)),
    eventsHero: readPhoto(file, data.eventsHero, "eventsHero"),
    contactHero: readPhoto(file, data.contactHero, "contactHero"),
  };
}

// ---------------------------------------------------------------------------
// Events calendar
// ---------------------------------------------------------------------------

const EVENT_FIELDS = ["id", "title", "type", "start", "end", "time", "venue", "address", "organiser",
  "entriesOpen", "entriesClose", "entryUrl", "note"];

// Optional event fields may be left out of the file or set to null.
function optionalEventString(file: string, data: Record<string, unknown>, field: string, label: string): string | null {
  const value = data[field] ?? null;
  if (!(value === null || (typeof value === "string" && value.trim() !== ""))) {
    fail(file, `"${label}" must be left out, null or non-empty text`);
  }
  return value;
}

function eventDate(file: string, data: Record<string, unknown>, field: string, label: string): string | null {
  const value = optionalEventString(file, data, field, label);
  if (value !== null && !isRealDate(value)) fail(file, `"${label}" must be a real date written YYYY-MM-DD`);
  return value;
}

function readEventsFile(filename: string): { sample: boolean; events: GymEvent[] } {
  const file = `content/${filename}`;
  let data: unknown;
  try {
    data = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, filename), "utf8"));
  } catch (err) {
    fail(file, `could not read as JSON (${(err as Error).message})`);
  }
  if (!isObject(data)) fail(file, "must be a JSON object");
  rejectUnknownFields(file, data, ["sample", "events"]);
  if (data.sample !== undefined && typeof data.sample !== "boolean") fail(file, `"sample" must be true or false`);
  if (!Array.isArray(data.events)) fail(file, `"events" must be a list (it may be empty)`);

  const seen = new Set<string>();
  const events = data.events.map((event: unknown, i: number): GymEvent => {
    const where = `events[${i}]`;
    if (!isObject(event)) fail(file, `"${where}" must be an object`);
    rejectUnknownFields(`${file} ${where}`, event, EVENT_FIELDS);

    const id = requireString(file, event, "id", `${where}.id`);
    if (!SLUG.test(id)) fail(file, `"${where}.id" must be lower-case words separated by hyphens`);
    if (seen.has(id)) fail(file, `"${where}.id" duplicates "${id}"`);
    seen.add(id);

    const type = event.type;
    if (type !== "competition" && type !== "gym") fail(file, `"${where}.type" must be "competition" or "gym"`);

    const start = eventDate(file, event, "start", `${where}.start`);
    if (start === null) fail(file, `"${where}.start" is required`);
    const end = eventDate(file, event, "end", `${where}.end`) ?? start;
    if (end < start) fail(file, `"${where}.end" must not be before "start"`);

    const entriesOpen = eventDate(file, event, "entriesOpen", `${where}.entriesOpen`);
    const entriesClose = eventDate(file, event, "entriesClose", `${where}.entriesClose`);
    if ((entriesOpen === null) !== (entriesClose === null)) {
      fail(file, `"${where}" needs both "entriesOpen" and "entriesClose", or neither`);
    }
    if (entriesOpen !== null && type !== "competition") fail(file, `"${where}" entry dates are for competitions only`);
    if (entriesOpen !== null && entriesClose !== null && !(entriesOpen <= entriesClose && entriesClose <= start)) {
      fail(file, `"${where}" entry dates must run entriesOpen <= entriesClose <= start`);
    }
    const entryUrl = event.entryUrl ?? null;
    if (entryUrl !== null) {
      requireUrl(file, entryUrl, `${where}.entryUrl`);
      if (entriesOpen === null) fail(file, `"${where}.entryUrl" needs "entriesOpen" and "entriesClose"`);
    }

    return {
      id,
      title: requireString(file, event, "title", `${where}.title`),
      type,
      start,
      end,
      time: optionalEventString(file, event, "time", `${where}.time`),
      venue: requireString(file, event, "venue", `${where}.venue`),
      address: optionalEventString(file, event, "address", `${where}.address`),
      organiser: requireString(file, event, "organiser", `${where}.organiser`),
      entriesOpen,
      entriesClose,
      entryUrl: entryUrl as string | null,
      note: optionalEventString(file, event, "note", `${where}.note`),
    };
  });
  events.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  return { sample: data.sample === true, events };
}

/**
 * Events for this build, sorted by start date.
 * - Production: content/events.json. An empty list is valid and shows an empty state.
 * - Preview: content/events.sample.json, labelled as sample. events.json is still
 *   validated so mistakes in it show up on everyday builds.
 */
export function getEvents(): { sample: boolean; events: GymEvent[] } {
  const real = readEventsFile("events.json");
  if (real.sample) fail("content/events.json", `"sample" must not be true in the real events list`);
  if (!isPreviewBuild()) return real;
  const sample = readEventsFile("events.sample.json");
  if (!sample.sample) fail("content/events.sample.json", `"sample" must be true`);
  return sample;
}
