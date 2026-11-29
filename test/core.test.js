import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/core/store.js';
import { resolveTheme } from '../js/core/theme.js';
import { greetingFor } from '../js/utils/format.js';

test('store merges partial state and notifies subscribers', () => {
  const store = createStore({ a: 1, b: 2 });
  const seen = [];
  const unsubscribe = store.subscribe((s) => seen.push(s.a));
  store.setState({ a: 5 });
  store.setState((s) => ({ a: s.a + 1 }));
  unsubscribe();
  store.setState({ a: 99 });
  assert.deepEqual(store.getState(), { a: 99, b: 2 });
  assert.deepEqual(seen, [5, 6]);
});

test('a throwing listener does not break other listeners', () => {
  const store = createStore({ n: 0 });
  const originalError = console.error;
  console.error = () => {};
  let called = false;
  store.subscribe(() => {
    throw new Error('boom');
  });
  store.subscribe(() => {
    called = true;
  });
  store.setState({ n: 1 });
  console.error = originalError;
  assert.equal(called, true);
});

test('resolveTheme honours explicit choice and falls back to system', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
});

test('greetingFor returns the right part of day', () => {
  assert.equal(greetingFor(new Date(2025, 0, 1, 8)), 'Good morning');
  assert.equal(greetingFor(new Date(2025, 0, 1, 14)), 'Good afternoon');
  assert.equal(greetingFor(new Date(2025, 0, 1, 21)), 'Good evening');
  assert.equal(greetingFor(new Date(2025, 0, 1, 2)), 'Good evening');
});
