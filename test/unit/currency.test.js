// test/unit/currency.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inrToPaise,
  paiseToInr,
  formatINR,
  calculateBalance
} from '../../src/utils/currency.js';

test('inrToPaise accurately converts INR to integer Paise', () => {
  assert.equal(inrToPaise(1000), 100000);
  assert.equal(inrToPaise('1,500'), 150000);
  assert.equal(inrToPaise(99.50), 9950);
  assert.equal(inrToPaise(0), 0);
  assert.equal(inrToPaise(''), 0);
  assert.equal(inrToPaise(null), 0);
});

test('paiseToInr accurately converts Paise to decimal INR', () => {
  assert.equal(paiseToInr(100000), 1000);
  assert.equal(paiseToInr(9950), 99.5);
  assert.equal(paiseToInr(0), 0);
});

test('formatINR formats currency with Indian commas and Rupee symbol', () => {
  assert.equal(formatINR(100000), '₹1,000');
  assert.equal(formatINR(10000000), '₹1,00,000');
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(150000, false), '1,500');
});

test('calculateBalance correctly computes remaining dues without negative values', () => {
  assert.equal(calculateBalance(100000, 50000), 50000);
  assert.equal(calculateBalance(100000, 100000), 0);
  assert.equal(calculateBalance(100000, 120000), 0); // Overpayment doesn't return negative
  assert.equal(calculateBalance(100000, 0), 100000);
});
