import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PRICE_LEVEL_TRIGGER, spotPrice } from '../src/devices/spotPrice.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { hourStart, mockPriceService, priceBody } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const declaration = (key) => manifest.scene_actions.find((a) => a.key === key);
const outputKeys = (key) => declaration(key).outputs.map((o) => o.key);

test('refresh_prices publishes the prices, returns the declared outputs, fires no event', async (t) => {
  mockPriceService(t, priceBody(hourStart(), [4, 20]));
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { price: 4, level: 'cheap', next_price: 20 });
  assert.deepEqual(Object.keys(outputs).sort(), outputKeys('refresh_prices').sort());
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a trigger');
});

test('refresh_prices fails when the data does not cover now', async (t) => {
  mockPriceService(t, priceBody(hourStart(5), [4]));
  await assert.rejects(
    SCENE_ACTIONS.refresh_prices(createFakeGladys(), { fields: {}, config }),
    /No price/,
  );
});

test('cheapest_window returns the cheapest period, with the declared outputs', async (t) => {
  mockPriceService(t, priceBody(hourStart(), [10, 8, 1, 2, 9]));
  const outputs = await SCENE_ACTIONS.cheapest_window(createFakeGladys(), {
    fields: { hours: 2 },
    config,
  });
  assert.equal(outputs.found, true);
  assert.equal(outputs.is_now, false);
  assert.equal(outputs.average_price, 1.5);
  assert.equal(outputs.start, new Date(hourStart() + 2 * 3_600_000).toISOString());
  assert.deepEqual(Object.keys(outputs).sort(), outputKeys('cheapest_window').sort());
});

test('cheapest_window says found: false when the prices are too short', async (t) => {
  mockPriceService(t, priceBody(hourStart(), [10]));
  const outputs = await SCENE_ACTIONS.cheapest_window(createFakeGladys(), {
    fields: { hours: 6 },
    config,
  });
  assert.equal(outputs.found, false);
  assert.deepEqual(Object.keys(outputs).sort(), outputKeys('cheapest_window').sort());
});

test('the price_level_changed data only carries declared keys, with valid filter values', async (t) => {
  const start = hourStart();
  mockPriceService(t, priceBody(start, [4, 20]));
  const gladys = createFakeGladys();
  await spotPrice.onPoll(gladys, config);
  mockPriceService(t, priceBody(start - 3_600_000, [4, 20]), { keepLevel: true });
  await spotPrice.onPoll(gladys, config);
  const event = gladys.fake.sceneEvents.at(-1);
  assert.equal(event.key, PRICE_LEVEL_TRIGGER);
  const trigger = manifest.scene_triggers.find((x) => x.key === PRICE_LEVEL_TRIGGER);
  const declared = [...trigger.fields, ...trigger.variables].map((e) => e.key);
  for (const key of Object.keys(event.data)) assert.ok(declared.includes(key), key);
  const levels = trigger.fields.find((f) => f.key === 'level').options.map((o) => o.value);
  assert.ok(levels.includes(event.data.level));
});
