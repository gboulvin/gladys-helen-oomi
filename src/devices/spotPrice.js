// -----------------------------------------------------------------------------
// Device type: SPOT PRICE
// One virtual device carrying the Finnish spot price of the current slot, the
// statistics of the day and a "cheap now" flag, refreshed by polling.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { LEVELS, buildSnapshot, getPrices } from '../prices.js';
import { pricesOk, pricesOutdated } from '../messages.js';

const DEVICE_TYPE = 'spot-price';
const logger = createLogger({ name: DEVICE_TYPE });

// The platform has a single price zone (Finland): one stable id.
const PLATFORM_DEVICE_ID = 'fi';

// Scene trigger and widget keys, as declared in the manifest.
export const PRICE_LEVEL_TRIGGER = 'price_level_changed';
export const SPOT_PRICES_WIDGET = 'spot_prices';

export const FEATURE = {
  PRICE: 'price',
  AVERAGE: 'average',
  MIN: 'min',
  MAX: 'max',
  CHEAP: 'cheap',
};

// Last level seen, to fire the trigger on a CHANGE only (not on every poll,
// not on the first read after a start).
let lastLevel = null;

export function resetLevelMemory() {
  lastLevel = null;
}

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  // c/kWh has no unit constant in Gladys: the unit is in the name.
  min: -50,
  max: 500,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

/**
 * Read the prices and publish them. `notify` fires the level trigger: only the
 * poll does, never a scene or widget action (a scene bound to the trigger
 * would loop through the integration). Resolves the snapshot, or null when
 * the data does not cover the current time.
 */
export async function syncPrices(gladys, config, { force = false, notify = false } = {}) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const snapshot = buildSnapshot(await getPrices({ force }), config);
  if (!snapshot) {
    logger.warn('No price covers the current time');
    return null;
  }
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.PRICE), state: snapshot.price },
    { device_feature_external_id: ids.feature(FEATURE.AVERAGE), state: snapshot.average },
    { device_feature_external_id: ids.feature(FEATURE.MIN), state: snapshot.min },
    { device_feature_external_id: ids.feature(FEATURE.MAX), state: snapshot.max },
    {
      device_feature_external_id: ids.feature(FEATURE.CHEAP),
      state: snapshot.level === LEVELS.CHEAP ? 1 : 0,
    },
  ]);
  if (notify && lastLevel !== null && lastLevel !== snapshot.level) {
    await gladys.publishSceneEvent(PRICE_LEVEL_TRIGGER, {
      level: snapshot.level,
      previous_level: lastLevel,
      price: snapshot.price,
    });
  }
  lastLevel = snapshot.level;
  gladys.requestWidgetRefresh(SPOT_PRICES_WIDGET);
  return snapshot;
}

export const spotPrice = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Helen / Oomi spot price',
      external_id: ids.device,
      // Polled once a minute at most; the user's interval is applied by the
      // poll dispatcher (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.PRICE, 'Spot price now (c/kWh)'),
        priceFeature(ids, FEATURE.AVERAGE, 'Average price today (c/kWh)'),
        priceFeature(ids, FEATURE.MIN, 'Lowest price today (c/kWh)'),
        priceFeature(ids, FEATURE.MAX, 'Highest price today (c/kWh)'),
        {
          name: 'Cheap price now',
          external_id: ids.feature(FEATURE.CHEAP),
          category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  // Manifest action: the "test" button of the Configuration screen.
  actions: {
    async test_prices(gladys, { config }) {
      logger.info('Action test_prices -> live request to the price service');
      const snapshot = buildSnapshot(await getPrices({ force: true }), config);
      return snapshot ? pricesOk(snapshot) : pricesOutdated();
    },
  },

  async onPoll(gladys, config) {
    logger.info('Polling spot prices...');
    await syncPrices(gladys, config, { notify: true });
  },
};
