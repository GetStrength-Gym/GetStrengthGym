// lib/format.ts: links and prices shown on the site (ADR-014, plan section 1.5).
import assert from 'node:assert/strict';
import { describe, test } from 'vitest';
import { directionsUrl, formatPrice, telUrl } from './format.ts';

describe('lib/format.ts', () => {
  test('directionsUrl encodes the slash and commas in an address', () => {
    assert.equal(
      directionsUrl({ street: '20/10 Olive Road', locality: 'Penrose, Auckland 1061' }),
      'https://www.google.com/maps/dir/?api=1&destination=20%2F10%20Olive%20Road%2C%20Penrose%2C%20Auckland%201061',
    );
  });

  test('formatPrice with no period shows the amount alone', () => {
    assert.equal(formatPrice({ price: 30, period: null }, 'NZD'), '$30');
  });

  test('formatPrice keeps cents and groups thousands', () => {
    assert.equal(formatPrice({ price: 1234.5, period: 'month' }, 'NZD'), '$1,234.50 / month');
  });

  test('telUrl drops the leading 0 of a mobile number', () => {
    assert.equal(telUrl('021 123 4567'), 'tel:+64211234567');
  });

  test('telUrl ignores brackets and dashes', () => {
    assert.equal(telUrl('(09) 622-2885'), 'tel:+6496222885');
  });
});
