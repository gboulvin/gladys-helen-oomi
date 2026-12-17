// Shared test data: a fake price service, no network.
import { resetPriceCache } from '../src/prices.js';
import { resetLevelMemory } from '../src/devices/spotPrice.js';

export const HOUR = 3_600_000;

/** Hourly API body starting at `start` (epoch ms), one price (c/kWh) per hour. */
export function priceBody(start, prices) {
  return {
    prices: prices.map((price, i) => ({
      price,
      startDate: new Date(start + i * HOUR).toISOString(),
      endDate: new Date(start + (i + 1) * HOUR).toISOString(),
    })),
  };
}

/** Replace fetch by a fake service answering `body` (or an HTTP error). */
export function mockPriceService(t, body, { status = 200, keepLevel = false } = {}) {
  resetPriceCache();
  if (!keepLevel) resetLevelMemory();
  globalThis.fetch.mock?.restore();
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: status === 200,
    status,
    json: async () => body,
  }));
}

/** Start of the current hour, minus `back` hours. */
export const hourStart = (back = 0) => Math.floor(Date.now() / HOUR) * HOUR - back * HOUR;
