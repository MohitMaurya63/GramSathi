const FuelCityCache = require('../models/FuelCityCache');
const FuelRates = require('../models/FuelRates');
const SystemConfig = require('../models/SystemConfig');
const { resolveUpDistrictCity } = require('../data/upDistrictToApiCity');

const INDIAN_API_BASE = 'https://fuel.indianapi.in';
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const inFlightByRateCity = new Map();

function getCurrentIstFuelCycleKey(now = new Date()) {
  const istMs = now.getTime() + IST_OFFSET_MS;
  const istDate = new Date(istMs);
  const minutesSinceMidnight = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
  // Daily fuel cycle resets at 06:30 IST
  const cycleMs = minutesSinceMidnight < 6 * 60 + 30 ? istMs - 24 * 60 * 60 * 1000 : istMs;
  const cycleDate = new Date(cycleMs);
  const yyyy = cycleDate.getUTCFullYear();
  const mm = String(cycleDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(cycleDate.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseNumericPrice(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return Number.isFinite(val) && val > 0 ? val : null;
  const num = parseFloat(String(val).replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function parseIndianApiPayload(payload, targetCity) {
  const targetLower = String(targetCity || '').trim().toLowerCase();
  let petrol = null;
  let diesel = null;
  let priceDate = null;

  if (Array.isArray(payload)) {
    const cityRows = payload.filter(
      (item) => item && String(item.city || '').trim().toLowerCase() === targetLower
    );
    const rows = cityRows.length > 0 ? cityRows : payload;
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      if (!priceDate) priceDate = row.priceDate || row.date || row.updated_at || null;
      const pVal = parseNumericPrice(row.petrol ?? row.petrol_price);
      const dVal = parseNumericPrice(row.diesel ?? row.diesel_price);
      if (pVal !== null && petrol === null) petrol = pVal;
      if (dVal !== null && diesel === null) diesel = dVal;

      const fuelKind = String(row.fuel_type || row.fuelType || row.type || '').toLowerCase();
      const singlePrice = parseNumericPrice(row.price);
      if (singlePrice !== null) {
        if (fuelKind.includes('diesel') && diesel === null) diesel = singlePrice;
        else if (fuelKind.includes('petrol') && petrol === null) petrol = singlePrice;
        else if (petrol === null) petrol = singlePrice;
      }
    }
  } else if (payload && typeof payload === 'object') {
    priceDate = payload.priceDate || payload.date || payload.updated_at || null;
    petrol = parseNumericPrice(payload.petrol?.price ?? payload.petrol ?? payload.petrol_price);
    diesel = parseNumericPrice(payload.diesel?.price ?? payload.diesel ?? payload.diesel_price);
    if (petrol === null && payload.price !== undefined) {
      petrol = parseNumericPrice(payload.price);
    }
  }

  return { petrol, diesel, priceDate: priceDate ? String(priceDate) : null };
}

async function fetchFuelList(fuelType, apiKey) {
  const url = `${INDIAN_API_BASE}/live_fuel_price?fuel_type=${encodeURIComponent(fuelType)}&location_type=city`;
  const res = await fetch(url, {
    headers: {
      'X-Api-Key': apiKey,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const err = new Error(`IndianAPI (${fuelType}) returned HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

async function fetchFromIndianApi(rateCity) {
  const apiKey = process.env.INDIAN_API_KEY;
  if (!apiKey) {
    throw new Error('INDIAN_API_KEY is not configured');
  }

  const [petrolJson, dieselJson] = await Promise.all([
    fetchFuelList('petrol', apiKey),
    fetchFuelList('diesel', apiKey),
  ]);

  const parsedPetrol = parseIndianApiPayload(petrolJson, rateCity);
  const parsedDiesel = parseIndianApiPayload(dieselJson, rateCity);

  const petrol = parsedPetrol.petrol;
  const diesel = parsedDiesel.diesel ?? parsedDiesel.petrol;
  const priceDate = parsedPetrol.priceDate || parsedDiesel.priceDate || null;

  if (petrol === null && diesel === null) {
    throw new Error(`No petrol/diesel prices found in IndianAPI response for ${rateCity}`);
  }

  return { petrol, diesel, priceDate, petrolJson, dieselJson };
}

function formatFuelResponse({ enabled = true, requestedDistrict, rateCity, isFallbackCity, doc, source }) {
  return {
    enabled,
    requestedDistrict,
    rateCity,
    isFallbackCity,
    petrol: doc?.petrol ?? null,
    diesel: doc?.diesel ?? null,
    unit: 'INR/L',
    priceDate: doc?.priceDate ?? null,
    fetchedAt: doc?.fetchedAt ? new Date(doc.fetchedAt).toISOString() : null,
    source,
  };
}

async function cacheOtherEnabledCities(enabledMap, currentRateCityKey, petrolJson, dieselJson, cycleKey, fetchedAt) {
  if (!enabledMap || typeof enabledMap !== 'object') return;
  const enabledDistricts = Object.values(enabledMap).flat().filter(Boolean);
  const uniqueOtherRateCities = Array.from(
    new Set(enabledDistricts.map((d) => resolveUpDistrictCity(d).rateCity))
  ).filter((c) => c.toLowerCase() !== currentRateCityKey);

  if (uniqueOtherRateCities.length === 0) return;

  await Promise.all(
    uniqueOtherRateCities.map((otherCity) => {
      const p = parseIndianApiPayload(petrolJson, otherCity);
      const d = parseIndianApiPayload(dieselJson, otherCity);
      const petrol = p.petrol;
      const diesel = d.diesel ?? d.petrol;
      if (petrol === null && diesel === null) return Promise.resolve();
      const key = otherCity.toLowerCase();
      return FuelCityCache.findOneAndUpdate(
        { rateCityKey: key },
        {
          $set: {
            rateCityKey: key,
            rateCity: otherCity,
            petrol,
            diesel,
            unit: 'INR/L',
            priceDate: p.priceDate || d.priceDate || null,
            fetchedAt,
            cycleKey,
          },
        },
        { upsert: true, new: true, lean: true }
      ).catch(() => null);
    })
  );
}

async function isDistrictFuelEnabled(requestedDistrict, requestedState = '') {
  const cfg = await SystemConfig.findOne({ key: 'fuelEnabledDistricts' }).lean();
  const map = cfg?.value;
  if (!map || typeof map !== 'object') return { enabled: false, map: null };

  const targetDist = String(requestedDistrict || '').trim().toLowerCase();
  if (!targetDist) return { enabled: false, map };

  const targetState = String(requestedState || '').trim().toLowerCase();
  for (const [stateName, districts] of Object.entries(map)) {
    if (!Array.isArray(districts) || districts.length === 0) continue;
    if (targetState && stateName.trim().toLowerCase() !== targetState) continue;
    if (districts.some((d) => String(d || '').trim().toLowerCase() === targetDist)) {
      return { enabled: true, map };
    }
  }
  return { enabled: false, map };
}

async function getDistrictFuelPrice(requestedDistrict = 'Lucknow', { state = '', now = new Date() } = {}) {
  const cleanDistrict = String(requestedDistrict || '').trim() || 'Lucknow';

  // Default OFF everywhere: only fetch/return rates for districts enabled by SuperAdmin
  const { enabled, map: enabledMap } = await isDistrictFuelEnabled(cleanDistrict, state);
  if (!enabled) {
    return formatFuelResponse({
      enabled: false,
      requestedDistrict: cleanDistrict,
      rateCity: null,
      isFallbackCity: false,
      doc: null,
      source: 'disabled',
    });
  }

  const { requestedDistrict: resolvedDistrict, rateCity, isFallbackCity } =
    resolveUpDistrictCity(cleanDistrict);
  const rateCityKey = rateCity.toLowerCase();
  const cycleKey = getCurrentIstFuelCycleKey(now);

  // 1. Check persisted MongoDB cache for this unique rateCity
  const existing = await FuelCityCache.findOne({ rateCityKey }).lean();
  if (existing && existing.cycleKey === cycleKey) {
    return formatFuelResponse({
      enabled: true,
      requestedDistrict: resolvedDistrict,
      rateCity,
      isFallbackCity,
      doc: existing,
      source: 'cache',
    });
  }

  // 2. Deduplicate concurrent upstream fetches for the same rateCity
  if (!inFlightByRateCity.has(rateCityKey)) {
    const promise = (async () => {
      try {
        const live = await fetchFromIndianApi(rateCity);
        const fetchedAt = new Date();
        const saved = await FuelCityCache.findOneAndUpdate(
          { rateCityKey },
          {
            $set: {
              rateCityKey,
              rateCity,
              petrol: live.petrol,
              diesel: live.diesel,
              unit: 'INR/L',
              priceDate: live.priceDate,
              fetchedAt,
              cycleKey,
            },
          },
          { upsert: true, new: true, lean: true }
        );
        // Opportunistically cache other enabled UP districts from the same API payload (0 extra calls)
        await cacheOtherEnabledCities(enabledMap, rateCityKey, live.petrolJson, live.dieselJson, cycleKey, fetchedAt);
        return { doc: saved, source: 'live' };
      } catch (err) {
        if (existing) {
          return { doc: existing, source: 'stale-cache' };
        }
        throw err;
      } finally {
        inFlightByRateCity.delete(rateCityKey);
      }
    })();

    inFlightByRateCity.set(rateCityKey, promise);
  }

  const result = await inFlightByRateCity.get(rateCityKey);
  return formatFuelResponse({
    enabled: true,
    requestedDistrict: resolvedDistrict,
    rateCity,
    isFallbackCity,
    doc: result.doc,
    source: result.source,
  });
}

// Legacy compatibility wrapper for AdminCMS /dashboard/fuel-rates
async function refreshFuelRates({ district = 'Lucknow', state = 'Uttar Pradesh' } = {}) {
  const data = await getDistrictFuelPrice(district || state || 'Lucknow');
  const existingLegacy = await FuelRates.findOne({
    district: new RegExp(`^${String(data.requestedDistrict).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  });
  const payload = {
    petrol: data.petrol ?? existingLegacy?.petrol ?? 0,
    diesel: data.diesel ?? existingLegacy?.diesel ?? 0,
    cng: existingLegacy?.cng ?? 0,
    lpg: existingLegacy?.lpg ?? 0,
    district: data.requestedDistrict,
    state: state || 'Uttar Pradesh',
    source: `indianapi_${data.source}`,
    updatedAt: data.fetchedAt ? new Date(data.fetchedAt) : new Date(),
  };
  if (existingLegacy) {
    Object.assign(existingLegacy, payload);
    await existingLegacy.save();
    return existingLegacy;
  }
  return FuelRates.create(payload);
}

module.exports = {
  getCurrentIstFuelCycleKey,
  parseIndianApiPayload,
  getDistrictFuelPrice,
  refreshFuelRates,
  _inFlightByRateCity: inFlightByRateCity,
};
