// test/unit/validator.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateMobile,
  validateName,
  validateAmount,
  validateDate
} from '../../src/utils/validator.js';

test('validateMobile accepts valid Indian mobile numbers', () => {
  assert.equal(validateMobile('9876543210'), '9876543210');
  assert.equal(validateMobile('+91 98765 43210'), '9876543210');
  assert.equal(validateMobile('09876543210'), '9876543210');
  assert.equal(validateMobile('919876543210'), '9876543210');
  assert.equal(validateMobile('8123456789'), '8123456789');
  assert.equal(validateMobile('7123456789'), '7123456789');
  assert.equal(validateMobile('6123456789'), '6123456789');
});

test('validateMobile rejects invalid numbers', () => {
  assert.equal(validateMobile('5123456789'), null); // Does not start with 6-9
  assert.equal(validateMobile('12345'), null);      // Too short
  assert.equal(validateMobile('987654321012'), null);// Too long
  assert.equal(validateMobile('abcdefghij'), null);  // Non-numeric
  assert.equal(validateMobile(''), null);
  assert.equal(validateMobile(null), null);
});

test('validateName validates full names', () => {
  assert.equal(validateName('Amit Kumar'), 'Amit Kumar');
  assert.equal(validateName('Dr. S. K. Sharma'), 'Dr. S. K. Sharma');
  assert.equal(validateName('राहुल वर्मा'), 'राहुल वर्मा'); // Hindi unicode name
  assert.equal(validateName('A'), null);                  // Too short
  assert.equal(validateName(''), null);
});

test('validateAmount validates reasonable monetary inputs', () => {
  assert.equal(validateAmount('1500'), 1500);
  assert.equal(validateAmount('1,500'), 1500);
  assert.equal(validateAmount(2500), 2500);
  assert.equal(validateAmount('0'), 0);
  assert.equal(validateAmount('-500'), null);
  assert.equal(validateAmount('abc'), null);
  assert.equal(validateAmount(''), null);
});

test('validateDate validates calendar YYYY-MM-DD dates', () => {
  assert.equal(validateDate('2026-05-20'), '2026-05-20');
  assert.equal(validateDate('2024-02-29'), '2024-02-29'); // Leap year
  assert.equal(validateDate('2025-02-29'), null);         // Invalid in non-leap year
  assert.equal(validateDate('2026-13-01'), null);         // Invalid month
  assert.equal(validateDate('2026-04-31'), null);         // April has 30 days
  assert.equal(validateDate('invalid-date'), null);
});
