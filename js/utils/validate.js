// Pure input validation / sanitisation. No DOM, no storage.
import { THEMES, NAME_MAX_LENGTH } from '../config.js';

export const DEFAULT_PREFERENCES = Object.freeze({
  theme: 'system',
  onboarded: false,
  displayName: ''
});

const ok = (value) => ({ ok: true, value });
const fail = (error) => ({ ok: false, error });

/** Strips control characters, collapses whitespace, trims and truncates. */
export function sanitizeText(value, maxLength = 100) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

const validators = {
  theme: (v) => (THEMES.includes(v) ? ok(v) : fail('Choose light, dark or system.')),
  onboarded: (v) => (typeof v === 'boolean' ? ok(v) : fail('Invalid onboarding value.')),
  displayName: (v) => {
    if (typeof v !== 'string') return fail('Please enter a valid name.');
    const clean = sanitizeText(v, NAME_MAX_LENGTH + 1);
    if (clean.length > NAME_MAX_LENGTH) return fail(`Name must be ${NAME_MAX_LENGTH} characters or fewer.`);
    return ok(clean); // empty is allowed: the name is optional
  }
};

/** @returns {{ok: true, value: any} | {ok: false, error: string}} */
export function validatePreference(key, value) {
  const validator = Object.hasOwn(validators, key) ? validators[key] : null;
  return validator ? validator(value) : fail('Unknown preference.');
}
