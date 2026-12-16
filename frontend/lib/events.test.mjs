// lib/events.ts: statuses, wording, dates and calendar files (ADR-014, plan section 1.5).
import assert from 'node:assert/strict';
import { describe, test } from 'vitest';
import * as ev from './events.ts';

const gym = {
  id: 'open-day', title: 'Open day', type: 'gym', start: '2026-12-10', end: '2026-12-10', time: null,
  venue: 'GetStrength Gym', address: null, organiser: 'GS', entriesOpen: null, entriesClose: null, entryUrl: null, note: null,
};
// Entries 1–20 Nov, competition 10 Dec.
const competition = { ...gym, id: 'meet', type: 'competition', entriesOpen: '2026-11-01', entriesClose: '2026-11-20' };

describe('eventStatus', () => {
  test('an event with no entry dates counts down as upcoming', () => {
    assert.deepEqual(ev.eventStatus(gym, '2026-12-05'), { key: 'upcoming', label: 'In 5 days', detail: '' });
  });

  test('upcoming says Tomorrow the day before, and shows the time', () => {
    assert.deepEqual(ev.eventStatus({ ...gym, time: '9:00am' }, '2026-12-09'), { key: 'upcoming', label: 'Tomorrow', detail: '9:00am' });
  });

  test('says "1 day", not "1 days", in every countdown', () => {
    assert.equal(ev.eventStatus(competition, '2026-10-31').detail, 'Opens in 1 day');
    assert.equal(ev.eventStatus(competition, '2026-11-19').detail, 'Closes 20 Nov · 1 day left');
    assert.equal(ev.eventStatus(competition, '2026-12-09').detail, 'Competition in 1 day');
  });

  test('counts several days in the plural', () => {
    assert.equal(ev.eventStatus(competition, '2026-10-15').detail, 'Opens in 17 days');
  });
});

describe('dateRange', () => {
  test('a one-day event shows one long date', () => {
    assert.equal(ev.dateRange({ start: '2026-12-10', end: '2026-12-10' }), 'Thu 10 December 2026');
  });

  test('an event across two months names both months', () => {
    assert.equal(ev.dateRange({ start: '2026-11-30', end: '2026-12-01' }), 'Mon 30 November – Tue 1 December 2026');
  });

  test('an event across two years names both years', () => {
    assert.equal(ev.dateRange({ start: '2026-12-31', end: '2027-01-01' }), 'Thu 31 December 2026 – Fri 1 January 2027');
  });
});

describe('monthGrid', () => {
  test('a month that starts on a Monday has no leading days', () => {
    const june = ev.monthGrid('2026-06');
    assert.equal(june[0], '2026-06-01');
    assert.equal(june.length, 35);
  });

  test('a month that starts on a Sunday leads with six days of the month before', () => {
    const february = ev.monthGrid('2026-02');
    assert.equal(february[0], '2026-01-26');
    assert.equal(february.at(-1), '2026-03-01');
  });

  test('a leap February includes the 29th', () => {
    const february = ev.monthGrid('2028-02');
    assert.equal(february[0], '2028-01-31');
    assert(february.includes('2028-02-29'));
    assert.equal(february.at(-1), '2028-03-05');
  });
});

describe('date arithmetic', () => {
  test('shiftMonth crosses years in both directions', () => {
    assert.equal(ev.shiftMonth('2026-01', -13), '2024-12');
    assert.equal(ev.shiftMonth('2026-12', 12), '2027-12');
  });

  test('addDays and daysBetween cross months, years and a leap day', () => {
    assert.equal(ev.addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(ev.addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(ev.daysBetween('2026-12-31', '2027-01-01'), 1);
    assert.equal(ev.daysBetween('2028-02-01', '2028-03-01'), 29);
  });

  test('monthLabel names the month and year', () => {
    assert.equal(ev.monthLabel('2027-01'), 'January 2027');
  });
});

// NZDT starts 2026-09-27 at 2am (UTC+12 → +13) and ends 2026-04-05 at 3am (UTC+13 → +12). Each
// instant below lands on a different date under the wrong offset.
describe('todayInAuckland on the daylight-saving change days', () => {
  test('the day NZDT starts', () => {
    assert.equal(ev.todayInAuckland(new Date('2026-09-26T11:30:00Z')), '2026-09-26', '11:30pm NZST');
    assert.equal(ev.todayInAuckland(new Date('2026-09-27T11:30:00Z')), '2026-09-28', '12:30am NZDT');
  });

  test('the day NZDT ends', () => {
    assert.equal(ev.todayInAuckland(new Date('2026-04-04T11:30:00Z')), '2026-04-05', '12:30am NZDT');
    assert.equal(ev.todayInAuckland(new Date('2026-04-05T11:30:00Z')), '2026-04-05', '11:30pm NZST');
  });
});

describe('mapsUrl', () => {
  test('a venue with no address adds no trailing comma', () => {
    assert.equal(ev.mapsUrl({ venue: 'Kolmar', address: null }), 'https://www.google.com/maps/dir/?api=1&destination=Kolmar');
  });
});

describe('eventIcs', () => {
  const ics = ev.eventIcs({ ...gym, title: 'Bench\\Squat', time: '9:00am', note: 'Bring chalk.\nArrive early.', entryUrl: 'https://example.test/enter' }, '2026-12-01');

  test('escapes backslashes and line breaks', () => {
    assert.match(ics, /\r\nSUMMARY:Bench\\\\Squat\r\n/);
    assert.match(ics, /\r\nDESCRIPTION:9:00am\\nBring chalk\.\\nArrive early\.\\nEntries: https:\/\/example\.test\/enter\r\n/);
  });

  test('leaves out DESCRIPTION when there is nothing to say', () => {
    assert.doesNotMatch(ev.eventIcs(gym, '2026-12-01'), /DESCRIPTION/);
  });

  test('a one-day event ends the next day, exclusively', () => {
    assert.match(ics, /\r\nDTSTART;VALUE=DATE:20261210\r\nDTEND;VALUE=DATE:20261211\r\n/);
  });

  test('ends every line with CRLF', () => {
    assert(ics.endsWith('END:VCALENDAR\r\n'));
    assert.doesNotMatch(ics.replace(/\r\n/g, ''), /[\r\n]/);
  });
});
