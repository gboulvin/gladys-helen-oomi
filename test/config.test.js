import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces form strings', () => {
  const config = normalizeConfig({ margin: '0.59', cheap_threshold: 3, poll_frequency: '600' });
  assert.equal(config.margin, 0.59);
  assert.equal(config.cheap_threshold, 3);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  const config = normalizeConfig({ margin: 'abc' });
  assert.equal(config.margin, DEFAULT_CONFIG.margin);
});
