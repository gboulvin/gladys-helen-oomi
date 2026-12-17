import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SPOT_PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { hourStart, mockPriceService, priceBody } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[SPOT_PRICES_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the spot_prices content is rendered exactly as sent', async (t) => {
  mockPriceService(t, priceBody(hourStart(1), [3, 4, 20, 8, 7]));
  // [] = nothing the core would drop, truncate or trim to the content budget.
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the content still validates when the data is outdated', async (t) => {
  mockPriceService(t, priceBody(hourStart(10), [3, 4]));
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(!content.components.some((c) => c.type === 'status'));
});

test('the live tiles reference features the integration publishes', async (t) => {
  mockPriceService(t, priceBody(hourStart(), [3, 4]));
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the refresh button is handled and answers a short toast', async (t) => {
  mockPriceService(t, priceBody(hourStart(), [3, 4]));
  const { action } = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: action.key, params: {}, config });
  assert.ok(message.en.length <= 200 && message.de && message.es && message.fr);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
