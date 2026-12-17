import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { FEATURE, PRICE_LEVEL_TRIGGER, spotPrice } from '../src/devices/spotPrice.js';
import { normalizeConfig } from '../src/config.js';
import { HOUR, hourStart, mockPriceService, priceBody } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const featureId = (g, key) => g.externalIds('spot-price', 'fi').feature(key);

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does (prefixes, known
  // categories/types, poll_frequency, NOT NULL columns).
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, config));
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.ok(device.external_id);
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the device is polled every minute and implements onPoll', () => {
  const device = spotPrice.buildDevice(gladys, config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(typeof spotPrice.onPoll, 'function');
});

test('findBlueprintByDevice routes an external_id, and ignores unknown ones', () => {
  const external_id = spotPrice.deviceExternalId(gladys);
  assert.equal(findBlueprintByDevice(gladys, { external_id }), spotPrice);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  mockPriceService(t, priceBody(hourStart(), [4, 5]));
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: spotPrice.deviceExternalId(fresh) };
  const everyFive = normalizeConfig({ poll_frequency: 300 });
  assert.equal(await pollDevice(fresh, device, everyFive), true);
  t.mock.timers.tick(HOUR / 60);
  assert.equal(await pollDevice(fresh, device, everyFive), false);
  t.mock.timers.tick(HOUR / 12 - 50);
  assert.equal(await pollDevice(fresh, device, everyFive), true);
  assert.equal(await pollDevice(fresh, { external_id: 'nope' }, everyFive), false);
});

test('a poll publishes the prices of the current slot', async (t) => {
  const start = hourStart();
  mockPriceService(t, priceBody(start, [4, 20]));
  const fresh = createFakeGladys();
  await spotPrice.onPoll(fresh, config);
  assert.equal(fresh.fake.lastState(featureId(fresh, FEATURE.PRICE)), 4);
  assert.equal(fresh.fake.lastState(featureId(fresh, FEATURE.CHEAP)), 1);
  assert.ok(fresh.fake.lastState(featureId(fresh, FEATURE.MAX)) >= 4);
  assert.equal(fresh.fake.sceneEvents.length, 0, 'the first read fires nothing');
});

test('the level trigger fires once per change, with declared data', async (t) => {
  const start = hourStart();
  mockPriceService(t, priceBody(start, [4, 20]));
  const fresh = createFakeGladys();
  await spotPrice.onPoll(fresh, config); // baseline: cheap
  await spotPrice.onPoll(fresh, config);
  assert.equal(fresh.fake.sceneEvents.length, 0, 'same level, no event');

  // An hour later, the running slot is the expensive one.
  mockPriceService(t, priceBody(start - HOUR, [4, 20]), { keepLevel: true });
  await spotPrice.onPoll(fresh, config);
  await spotPrice.onPoll(fresh, config);
  assert.equal(fresh.fake.sceneEvents.length, 1);
  const [event] = fresh.fake.sceneEvents;
  assert.equal(event.key, PRICE_LEVEL_TRIGGER);
  assert.deepEqual(event.data, { level: 'expensive', previous_level: 'cheap', price: 20 });
});

test('the test_prices action answers in the four languages', async (t) => {
  mockPriceService(t, priceBody(hourStart(), [4]));
  const message = await spotPrice.actions.test_prices(gladys, { fields: {}, config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /4\.00/);
});

test('the test_prices action reports outdated data', async (t) => {
  mockPriceService(t, priceBody(hourStart(5), [4]));
  const message = await spotPrice.actions.test_prices(gladys, { fields: {}, config });
  assert.ok(message.en && message.de);
});
