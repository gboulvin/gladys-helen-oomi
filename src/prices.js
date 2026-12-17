// -----------------------------------------------------------------------------
// Finnish spot electricity prices: the "driver" of the integration.
//
// Helen / Oomi spot contracts are billed on the Nord Pool day-ahead price of
// the Finnish bidding zone, plus the supplier margin. The market price is
// public, so no account or key is needed: it is read from the porssisahko.net
// API, which serves the prices in c/kWh, VAT (25.5 %) included, per slot (one
// hour, or fifteen minutes since the market moved to 15-minute periods). The
// contract margin the user types in the configuration is added on top.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'prices' });

export const PRICES_URL = 'https://api.porssisahko.net/v1/latest-prices.json';
export const MARKET_TIME_ZONE = 'Europe/Helsinki';

// The prices of the next day are published once a day: no need to ask more
// often than every few minutes, whatever the number of surfaces asking.
const CACHE_MS = 5 * 60 * 1000;

export const LEVELS = { CHEAP: 'cheap', NORMAL: 'normal', EXPENSIVE: 'expensive' };

let cache = null;

/** Forget the cached prices (tests, and the "refresh" actions). */
export function resetPriceCache() {
  cache = null;
}

/**
 * Parse the API body into slots sorted by start, prices in c/kWh.
 * @returns {{ start: number, end: number, price: number }[]} epoch milliseconds
 */
export function parsePrices(body) {
  const slots = (body?.prices ?? [])
    .map((entry) => ({
      start: Date.parse(entry.startDate),
      end: Date.parse(entry.endDate),
      price: Number(entry.price),
    }))
    .filter((slot) => Number.isFinite(slot.start) && Number.isFinite(slot.end))
    .filter((slot) => Number.isFinite(slot.price) && slot.end > slot.start);
  return slots.sort((a, b) => a.start - b.start);
}

/**
 * Fetch the spot prices (cached for a few minutes unless `force`).
 * Throws when the service answers an error or no usable price.
 */
export async function getPrices({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache && now - cache.at < CACHE_MS) {
    return cache.slots;
  }
  logger.debug('Spot price request ->', PRICES_URL);
  const response = await fetch(PRICES_URL, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`Spot price service HTTP ${response.status}`);
  }
  const slots = parsePrices(await response.json());
  if (slots.length === 0) {
    throw new Error('Spot price service returned no price');
  }
  cache = { at: now, slots };
  return slots;
}

// Calendar day ("YYYY-MM-DD") of an instant in the Finnish market time zone.
function marketDay(time) {
  return new Date(time).toLocaleDateString('sv-SE', { timeZone: MARKET_TIME_ZONE });
}

/** Contract price of a slot: the market price plus the user's margin. */
export function contractPrice(slot, config) {
  return slot.price + config.margin;
}

/** Cheap / normal / expensive, from the two thresholds of the configuration. */
export function levelOf(price, config) {
  if (price <= config.cheap_threshold) return LEVELS.CHEAP;
  if (price >= config.expensive_threshold) return LEVELS.EXPENSIVE;
  return LEVELS.NORMAL;
}

const round = (value) => Math.round(value * 1000) / 1000;

/**
 * Everything the integration publishes, for an instant: current price and
 * level, statistics of the current Finnish day, and the next slot's price.
 * Returns null when no slot covers the instant (the data is out of date).
 */
export function buildSnapshot(slots, config, now = Date.now()) {
  const current = slots.find((slot) => slot.start <= now && now < slot.end);
  if (!current) return null;
  const today = slots
    .filter((slot) => marketDay(slot.start) === marketDay(now))
    .map((slot) => contractPrice(slot, config));
  const next = slots.find((slot) => slot.start >= current.end);
  const price = contractPrice(current, config);
  return {
    price: round(price),
    level: levelOf(price, config),
    average: round(today.reduce((sum, value) => sum + value, 0) / today.length),
    min: round(Math.min(...today)),
    max: round(Math.max(...today)),
    nextPrice: next ? round(contractPrice(next, config)) : null,
    slotEnd: new Date(current.end).toISOString(),
  };
}

/**
 * Cheapest run of consecutive slots lasting at least `hours`, starting now
 * (the running slot included) or later. Null when the known prices do not
 * cover that long.
 * @returns {{ start: string, end: string, average: number, isNow: boolean } | null}
 */
export function cheapestWindow(slots, config, hours, now = Date.now()) {
  const upcoming = slots.filter((slot) => slot.end > now);
  if (upcoming.length === 0) return null;
  const needed = Math.max(1, Math.round(hours)) * 3_600_000;
  let best = null;
  for (let first = 0; first < upcoming.length; first += 1) {
    let covered = 0;
    let sum = 0;
    let count = 0;
    let last = first;
    while (last < upcoming.length && covered < needed) {
      if (last > first && upcoming[last].start !== upcoming[last - 1].end) break; // a gap
      covered += upcoming[last].end - upcoming[last].start;
      sum += contractPrice(upcoming[last], config);
      count += 1;
      last += 1;
    }
    if (covered < needed) continue;
    const average = sum / count;
    if (!best || average < best.average) {
      best = { start: upcoming[first].start, end: upcoming[last - 1].end, average };
    }
  }
  if (!best) return null;
  return {
    start: new Date(best.start).toISOString(),
    end: new Date(best.end).toISOString(),
    average: round(best.average),
    isNow: best.start <= now && now < best.end,
  };
}
