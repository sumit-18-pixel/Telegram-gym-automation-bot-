// test/unit/locales.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { t, en, hi } from '../../src/locales/index.js';

test('en and hi dictionaries have matching key sets', () => {
  const enKeys = Object.keys(en);
  const hiKeys = Object.keys(hi);

  const missingInHi = enKeys.filter(k => !hiKeys.includes(k));
  const missingInEn = hiKeys.filter(k => !enKeys.includes(k));

  assert.deepEqual(missingInHi, [], `Keys missing in Hindi: ${missingInHi.join(', ')}`);
  assert.deepEqual(missingInEn, [], `Keys missing in English: ${missingInEn.join(', ')}`);
});

test('t() interpolates parameters cleanly', () => {
  const str = t('welcome_title', 'en', { gym_name: 'Iron Gym' });
  assert.match(str, /Welcome to Iron Gym/);

  const strHi = t('welcome_title', 'hi', { gym_name: 'आयरन जिम' });
  assert.match(strHi, /आयरन जिम में आपका स्वागत है/);
});

test('t() falls back gracefully to English when key is missing or language is unsupported', () => {
  const str = t('btn_add_member', 'es'); // Unsupported lang
  assert.equal(str, '➕ Add New Member');
});
