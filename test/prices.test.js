import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSnapshot, cheapestWindow, getPrices, levelOf, parsePrices } from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';
import { HOUR, mockPriceService, priceBody } from './helpers.js';

const config = normalizeConfig();
// 2026-06-10 06:00 UTC = 09:00 in Helsinki (summer time).
const T0 = Date.parse('2026-06-10T06:00:00Z');
const slots = parsePrices(priceBody(T0, [4, 8, 20, 2, 3, 12]));

test('parsePrices sorts slots and drops unusable entries', () => {
  const parsed = parsePrices({
    prices: [
      { price: 2, startDate: '2026-06-10T07:00:00Z', endDate: '2026-06-10T08:00:00Z' },
      { price: 'x', startDate: '2026-06-10T06:00:00Z', endDate: '2026-06-10T07:00:00Z' },
      { price: 1, startDate: '2026-06-10T05:00:00Z', endDate: '2026-06-10T06:00:00Z' },
    ],
  });
  assert.deepEqual(
    parsed.map((s) => s.price),
    [1, 2],
  );
  assert.deepEqual(parsePrices({}), []);
});

test('levelOf uses the two thresholds, inclusive', () => {
  assert.equal(levelOf(5, config), 'cheap');
  assert.equal(levelOf(-3, config), 'cheap');
  assert.equal(levelOf(10, config), 'normal');
  assert.equal(levelOf(15, config), 'expensive');
});

test('buildSnapshot reports the running slot, the day statistics and the next price', () => {
  const snapshot = buildSnapshot(slots, config, T0 + 30 * 60_000);
  assert.equal(snapshot.price, 4);
  assert.equal(snapshot.level, 'cheap');
  assert.equal(snapshot.min, 2);
  assert.equal(snapshot.max, 20);
  assert.equal(snapshot.average, 8.167);
  assert.equal(snapshot.nextPrice, 8);
});

test('the contract margin is added to every price', () => {
  const snapshot = buildSnapshot(slots, normalizeConfig({ margin: 1 }), T0);
  assert.equal(snapshot.price, 5);
  assert.equal(snapshot.max, 21);
});

test('buildSnapshot is null when no slot covers the instant', () => {
  assert.equal(buildSnapshot(slots, config, T0 + 10 * HOUR), null);
});

test('cheapestWindow finds the cheapest consecutive hours from now on', () => {
  const window = cheapestWindow(slots, config, 2, T0 + 30 * 60_000);
  assert.equal(window.start, new Date(T0 + 3 * HOUR).toISOString());
  assert.equal(window.end, new Date(T0 + 5 * HOUR).toISOString());
  assert.equal(window.average, 2.5);
  assert.equal(window.isNow, false);
});

test('cheapestWindow flags a window that includes the present, and ignores the past', () => {
  const now = T0 + 3 * HOUR + 1000;
  assert.equal(cheapestWindow(slots, config, 1, now).isNow, true);
  assert.equal(cheapestWindow(slots, config, 1, T0 + 5.5 * HOUR).average, 12);
});

test('cheapestWindow is null when the known prices are too short', () => {
  assert.equal(cheapestWindow(slots, config, 24, T0), null);
  assert.equal(cheapestWindow([], config, 1, T0), null);
});

test('getPrices caches the answer, then fetches again when forced', async (t) => {
  mockPriceService(t, priceBody(T0, [1]));
  await getPrices();
  await getPrices();
  assert.equal(globalThis.fetch.mock.callCount(), 1);
  await getPrices({ force: true });
  assert.equal(globalThis.fetch.mock.callCount(), 2);
});

test('getPrices throws on an HTTP error and on an empty answer', async (t) => {
  mockPriceService(t, {}, { status: 503 });
  await assert.rejects(getPrices(), /HTTP 503/);
  mockPriceService(t, { prices: [] });
  await assert.rejects(getPrices(), /no price/);
});
