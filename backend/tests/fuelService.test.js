const test = require('node:test');
const assert = require('node:assert/strict');

const FuelCityCache = require('../src/models/FuelCityCache');
const SystemConfig = require('../src/models/SystemConfig');
const FuelService = require('../src/services/FuelService');
const { resolveUpDistrictCity } = require('../src/data/upDistrictToApiCity');

test('IST 06:30 daily fuel cycle boundary', () => {
  // 2026-12-09 06:29 IST = 2026-12-09 00:59 UTC
  const beforeReset = new Date('2026-12-09T00:59:00.000Z');
  assert.equal(FuelService.getCurrentIstFuelCycleKey(beforeReset), '2026-12-08');

  // 2026-12-09 06:30 IST = 2026-12-09 01:00 UTC
  const atReset = new Date('2026-12-09T01:00:00.000Z');
  assert.equal(FuelService.getCurrentIstFuelCycleKey(atReset), '2026-12-09');
});

test('districtToApiCity resolves exact and fallback UP districts', () => {
  const gonda = resolveUpDistrictCity('Gonda');
  assert.deepEqual(gonda, { requestedDistrict: 'Gonda', rateCity: 'Gonda', isFallbackCity: false });

  const siddharthnagar = resolveUpDistrictCity('Siddharthnagar');
  assert.deepEqual(siddharthnagar, { requestedDistrict: 'Siddharthnagar', rateCity: 'Basti', isFallbackCity: true });

  const santKabir = resolveUpDistrictCity('Sant Kabir Nagar');
  assert.deepEqual(santKabir, { requestedDistrict: 'Sant Kabir Nagar', rateCity: 'Basti', isFallbackCity: true });
});

test('default OFF everywhere when fuelEnabledDistricts is empty/unset (0 API calls)', async () => {
  const originalFetch = global.fetch;
  const originalCfgFindOne = SystemConfig.findOne;
  let fetchCount = 0;

  SystemConfig.findOne = () => ({ lean: async () => null });
  global.fetch = async () => {
    fetchCount += 1;
    return { ok: true, status: 200, json: async () => ({}) };
  };

  try {
    const res = await FuelService.getDistrictFuelPrice('Gonda');
    assert.equal(fetchCount, 0, 'Disabled district must never call IndianAPI');
    assert.equal(res.enabled, false);
    assert.equal(res.source, 'disabled');
    assert.equal(res.petrol, null);
    assert.equal(res.diesel, null);
  } finally {
    global.fetch = originalFetch;
    SystemConfig.findOne = originalCfgFindOne;
  }
});

test('lazy on-demand fetch, shared rateCity cache, in-flight dedup, null priceDate, and stale-cache on 429', async () => {
  const originalFetch = global.fetch;
  const originalFindOne = FuelCityCache.findOne;
  const originalFindOneAndUpdate = FuelCityCache.findOneAndUpdate;
  const originalCfgFindOne = SystemConfig.findOne;
  const originalKey = process.env.INDIAN_API_KEY;

  process.env.INDIAN_API_KEY = 'test-mock-key-only';
  const dbStore = new Map();
  let fetchCount = 0;

  SystemConfig.findOne = () => ({
    lean: async () => ({
      key: 'fuelEnabledDistricts',
      value: { 'Uttar Pradesh': ['Basti', 'Sant Kabir Nagar', 'Siddharthnagar'] },
    }),
  });

  FuelCityCache.findOne = ({ rateCityKey }) => ({
    lean: async () => dbStore.get(rateCityKey) || null,
  });

  FuelCityCache.findOneAndUpdate = async ({ rateCityKey }, { $set }) => {
    const record = { ...$set };
    dbStore.set(rateCityKey, record);
    return record;
  };

  global.fetch = async (url, opts) => {
    fetchCount += 1;
    assert.equal(opts.headers['X-Api-Key'], 'test-mock-key-only');
    const isDiesel = String(url).includes('fuel_type=diesel');
    await new Promise((r) => setTimeout(r, 15));
    return {
      ok: true,
      status: 200,
      json: async () => [
        {
          city: 'Basti',
          price: isDiesel ? '87.76' : '94.69',
          change: '0.00',
          // priceDate intentionally omitted to verify it stays null
        },
      ],
    };
  };

  try {
    const cycleNow = new Date('2026-12-09T03:00:00.000Z'); // 08:30 IST

    // 1. Concurrent requests for same rateCity ("basti") via 2 different fallback districts
    const [r1, r2, r3] = await Promise.all([
      FuelService.getDistrictFuelPrice('Siddharthnagar', { now: cycleNow }),
      FuelService.getDistrictFuelPrice('Sant Kabir Nagar', { now: cycleNow }),
      FuelService.getDistrictFuelPrice('Basti', { now: cycleNow }),
    ]);

    assert.equal(fetchCount, 2, 'Concurrent requests for shared rateCity must deduplicate to 1 petrol + 1 diesel upstream call');
    assert.equal(r1.rateCity, 'Basti');
    assert.equal(r1.isFallbackCity, true);
    assert.equal(r3.isFallbackCity, false);
    assert.equal(r1.petrol, 94.69);
    assert.equal(r1.diesel, 87.76);
    assert.equal(r1.unit, 'INR/L');
    assert.equal(r1.priceDate, null, 'Missing priceDate must remain null');
    assert.equal(r1.source, 'live');

    // 2. Subsequent call in same IST cycle hits DB cache (0 additional upstream calls)
    const cachedRes = await FuelService.getDistrictFuelPrice('Siddharthnagar', { now: cycleNow });
    assert.equal(fetchCount, 2);
    assert.equal(cachedRes.source, 'cache');

    // 3. Next IST cycle with upstream 429 falls back to stale-cache
    global.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
    const nextCycle = new Date('2026-12-10T03:00:00.000Z');
    const staleRes = await FuelService.getDistrictFuelPrice('Siddharthnagar', { now: nextCycle });
    assert.equal(staleRes.source, 'stale-cache');
    assert.equal(staleRes.petrol, 94.69);
  } finally {
    global.fetch = originalFetch;
    FuelCityCache.findOne = originalFindOne;
    FuelCityCache.findOneAndUpdate = originalFindOneAndUpdate;
    SystemConfig.findOne = originalCfgFindOne;
    process.env.INDIAN_API_KEY = originalKey;
  }
});
