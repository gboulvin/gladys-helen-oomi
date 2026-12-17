// -----------------------------------------------------------------------------
// Dashboard widgets (SDK v0.14+, Gladys 5.1+): a declarative content the core
// renders (no HTML, no CSS). Each entry is keyed by the manifest widget `key`
// and exposes `get` (registered with `gladys.onWidgetGet`) and an optional
// `action` for the tapped buttons (`gladys.onWidgetAction`).
// Contents are checked in the tests with the SDK's `validateWidgetContent`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { buildSnapshot, getPrices } from './prices.js';
import { LEVEL_LABELS, pricesRefreshed } from './messages.js';
import { FEATURE, SPOT_PRICES_WIDGET, spotPrice, syncPrices } from './devices/spotPrice.js';

const logger = createLogger({ name: 'widgets' });

export { SPOT_PRICES_WIDGET };

const ACTIONS = { REFRESH: 'refresh' };

const LEVEL_COLORS = {
  cheap: WIDGET_COLORS.SUCCESS,
  normal: WIDGET_COLORS.NEUTRAL,
  expensive: WIDGET_COLORS.DANGER,
};

// The chart shows the slots from the start of the previous hour to the end of
// the known prices, at most this many points (the widget budget is 300).
const MAX_POINTS = 200;

// A live tile references a feature by external_id: read it from the discovery
// payload itself, so the widget and the device never disagree.
const featureId = (gladys, key) =>
  spotPrice.buildDevice(gladys).features.find((f) => f.external_id.endsWith(key)).external_id;

export const WIDGETS = {
  [SPOT_PRICES_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${SPOT_PRICES_WIDGET}`);
      const slots = await getPrices();
      const now = Date.now();
      const snapshot = buildSnapshot(slots, config, now);
      const points = slots
        .filter((slot) => slot.end > now - 3_600_000)
        .slice(0, MAX_POINTS)
        .map((slot) => ({
          t: new Date(slot.start).toISOString(),
          v: Math.round((slot.price + config.margin) * 1000) / 1000,
        }));
      const components = [
        ...(points.length === 0
          ? []
          : [
              {
                type: 'chart',
                title: { en: 'Spot price', fr: 'Prix spot', de: 'Spotpreis', es: 'Precio spot' },
                chart_type: 'stepline',
                unit: 'c/kWh',
                now_marker: true,
                series: [
                  {
                    name: { en: 'Price', fr: 'Prix', de: 'Preis', es: 'Precio' },
                    points,
                  },
                ],
              },
            ]),
        {
          type: 'value',
          label: { en: 'Now', fr: 'Maintenant', de: 'Jetzt', es: 'Ahora' },
          icon: 'zap',
          device_feature: featureId(gladys, FEATURE.PRICE),
        },
        {
          type: 'value',
          label: { en: 'Average today', fr: 'Moyenne du jour', de: 'Ø heute', es: 'Media de hoy' },
          icon: 'bar-chart-2',
          device_feature: featureId(gladys, FEATURE.AVERAGE),
        },
      ];
      if (snapshot) {
        components.push({
          type: 'status',
          items: [
            {
              label: { en: 'Price level', fr: 'Niveau de prix', de: 'Preisniveau', es: 'Nivel' },
              icon: 'activity',
              value: LEVEL_LABELS[snapshot.level],
              color: LEVEL_COLORS[snapshot.level],
            },
            ...(snapshot.nextPrice === null
              ? []
              : [
                  {
                    label: {
                      en: 'Next slot',
                      fr: 'Créneau suivant',
                      de: 'Nächster Slot',
                      es: 'Siguiente',
                    },
                    icon: 'clock',
                    value: `${snapshot.nextPrice.toFixed(2)} c/kWh`,
                    color: WIDGET_COLORS.NEUTRAL,
                  },
                ]),
          ],
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // The slot changes every hour or quarter: a short TTL, plus the nudge
      // syncPrices sends after every poll.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${SPOT_PRICES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const snapshot = await syncPrices(gladys, config, { force: true });
        if (!snapshot) throw new Error('No price covers the current time');
        return pricesRefreshed(snapshot);
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Freshness nudge for every widget (after a config change or a reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
