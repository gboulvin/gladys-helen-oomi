// -----------------------------------------------------------------------------
// Scene actions (SDK v0.14+, Gladys 5.1+), declared in the manifest
// `scene_actions` and registered by index.js with `gladys.onSceneAction(key)`.
//
// Fields arrive resolved; the handler returns the declared scalar `outputs`.
// Throwing fails THIS action only. Never fire a scene event from here: a scene
// bound to that event would loop through the integration (so syncPrices is
// called without `notify`).
// The scene TRIGGER (`price_level_changed`) is fired by the poll, see
// src/devices/spotPrice.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { cheapestWindow, getPrices } from './prices.js';
import { syncPrices } from './devices/spotPrice.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the prices again now and publish them.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const snapshot = await syncPrices(gladys, config, { force: true });
    if (!snapshot) {
      throw new Error('No price covers the current time');
    }
    return {
      price: snapshot.price,
      level: snapshot.level,
      next_price: snapshot.nextPrice ?? -1,
    };
  },

  // Find the cheapest stretch of `hours` hours among the known prices (today
  // and, from the afternoon, tomorrow): "run the dishwasher when it is cheap".
  async cheapest_window(gladys, { fields, config }) {
    const hours = Number(fields.hours);
    logger.info(`Scene action cheapest_window <- ${hours} h`);
    const window = cheapestWindow(await getPrices(), config, hours);
    if (!window) {
      return { found: false, is_now: false, start: '', end: '', average_price: 0 };
    }
    return {
      found: true,
      is_now: window.isNow,
      start: window.start,
      end: window.end,
      average_price: window.average,
    };
  },
};
