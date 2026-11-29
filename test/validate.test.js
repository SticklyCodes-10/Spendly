import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeText, validatePreference, DEFAULT_PREFERENCES } from '../js/utils/validate.js';

test('sanitizeText trims, collapses whitespace and strips control characters', () => {
  assert.equal(sanitizeText('  Sam \n\t  Lee\u0000 '), 'Sam Lee');
  assert.equal(sanitizeText(42), '');
  assert.equal(sanitizeText('abcdef', 3), 'abc');
});

test('theme preference accepts only known themes', () => {
  for (const theme of ['light', 'dark', 'system']) assert.equal(validatePreference('theme', theme).ok, true);
  assert.equal(validatePreference('theme', 'neon').ok, false);
  assert.equal(validatePreference('theme', undefined).ok, false);
});

test('onboarded must be a boolean', () => {
  assert.equal(validatePreference('onboarded', true).ok, true);
  assert.equal(validatePreference('onboarded', 'yes').ok, false);
});

test('displayName is optional, cleaned and length-limited', () => {
  assert.deepEqual(validatePreference('displayName', '  Ana   Maria '), { ok: true, value: 'Ana Maria' });
  assert.deepEqual(validatePreference('displayName', ''), { ok: true, value: '' });
  assert.equal(validatePreference('displayName', 'x'.repeat(31)).ok, false);
  assert.equal(validatePreference('displayName', 123).ok, false);
});

test('unknown preference keys are rejected (including prototype keys)', () => {
  assert.equal(validatePreference('nope', 1).ok, false);
  assert.equal(validatePreference('constructor', 1).ok, false);
});

test('defaults are themselves valid', () => {
  for (const [key, value] of Object.entries(DEFAULT_PREFERENCES)) assert.equal(validatePreference(key, value).ok, true, key);
});
