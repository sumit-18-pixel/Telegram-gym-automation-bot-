// test/unit/date.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTodayIST,
  formatDisplayDate,
  addMonths,
  calculateRenewalDates,
  diffInDays
} from '../../src/utils/date.js';

test('getTodayIST returns YYYY-MM-DD format', () => {
  const today = getTodayIST();
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
});

test('formatDisplayDate formats to DD MMM YYYY', () => {
  assert.equal(formatDisplayDate('2026-01-15'), '15 Jan 2026');
  assert.equal(formatDisplayDate('2026-12-31'), '31 Dec 2026');
});

test('addMonths handles regular months', () => {
  assert.equal(addMonths('2026-01-10', 1), '2026-02-10');
  assert.equal(addMonths('2026-01-10', 3), '2026-04-10');
  assert.equal(addMonths('2026-01-10', 12), '2027-01-10');
});

test('addMonths handles month-end overflow correctly', () => {
  // Jan 31 + 1 month in non-leap year (2025) rolls back to Feb 28
  assert.equal(addMonths('2025-01-31', 1), '2025-02-28');
  // Jan 31 + 1 month in leap year (2024) rolls back to Feb 29
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
  // Aug 31 + 1 month rolls back to Sep 30
  assert.equal(addMonths('2026-08-31', 1), '2026-09-30');
});

test('diffInDays calculates exact day differences', () => {
  assert.equal(diffInDays('2026-01-10', '2026-01-03'), 7);
  assert.equal(diffInDays('2026-01-10', '2026-01-10'), 0);
  assert.equal(diffInDays('2026-01-03', '2026-01-10'), -7);
});

test('calculateRenewalDates extends from current expiry if member renews early', () => {
  const currentExpiry = '2026-12-31';
  const { startDate, endDate } = calculateRenewalDates(currentExpiry, 1);
  assert.equal(startDate, '2026-12-31');
  assert.equal(endDate, '2027-01-31');
});

test('calculateRenewalDates starts from today if member is already expired', () => {
  const pastExpiry = '2020-01-01';
  const today = getTodayIST();
  const { startDate } = calculateRenewalDates(pastExpiry, 3);
  assert.equal(startDate, today);
});
