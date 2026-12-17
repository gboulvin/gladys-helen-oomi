// -----------------------------------------------------------------------------
// Integration configuration.
//
// The configuration is filled in by the user in Gladys, from the `config_schema`
// declared in `gladys-assistant-integration.json`. The SDK fetches it
// (`gladys.getConfig()`) and notifies every change (`gladys.onConfigUpdated()`).
// This module provides the defaults and normalizes the received object, so the
// rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  // Contract margin added to the market price, in c/kWh (VAT included).
  margin: 0,
  // A price at or below this is "cheap", at or above the second one
  // "expensive", in c/kWh.
  cheap_threshold: 5,
  expensive_threshold: 15,
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

const numberOr = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // Force the types: config may arrive as strings from a form.
    margin: numberOr(raw.margin, DEFAULT_CONFIG.margin),
    cheap_threshold: numberOr(raw.cheap_threshold, DEFAULT_CONFIG.cheap_threshold),
    expensive_threshold: numberOr(raw.expensive_threshold, DEFAULT_CONFIG.expensive_threshold),
    poll_frequency: numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
