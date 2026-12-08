const FuelRates = require('../models/FuelRates');

const toSlug = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');

const fetchSingleFuel = async (fuelType, slug) => {
  if (!slug) return null;
  const url = `https://www.goodreturns.in/${fuelType}-price-in-${slug}.html`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/(?:₹|Rs\.?)\s*([0-9]{2,4}(?:\.[0-9]{1,2})?)/i);
    if (!match) return null;
    const num = parseFloat(match[1]);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
};

exports.refreshFuelRates = async ({ district = '', state = '' } = {}) => {
  const cleanDistrict = district.trim();
  const cleanState = state.trim();
  const targetLabel = cleanDistrict || cleanState || 'New Delhi';

  const slugsToTry = Array.from(
    new Set([toSlug(cleanDistrict), toSlug(cleanState), 'new-delhi'].filter(Boolean))
  );

  const fuels = ['petrol', 'diesel', 'cng', 'lpg'];
  const resolved = { petrol: null, diesel: null, cng: null, lpg: null };

  for (const slug of slugsToTry) {
    const missing = fuels.filter((f) => resolved[f] === null);
    if (missing.length === 0) break;

    const results = await Promise.all(missing.map((f) => fetchSingleFuel(f, slug)));
    missing.forEach((f, idx) => {
      if (results[idx] !== null) resolved[f] = results[idx];
    });
  }

  if (resolved.petrol === null && resolved.diesel === null && resolved.cng === null && resolved.lpg === null) {
    throw new Error('Could not fetch live fuel prices from public feed');
  }

  const existing = await FuelRates.findOne({ district: new RegExp(`^${targetLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });

  const payload = {
    petrol: resolved.petrol ?? existing?.petrol ?? 0,
    diesel: resolved.diesel ?? existing?.diesel ?? 0,
    cng: resolved.cng ?? existing?.cng ?? 0,
    lpg: resolved.lpg ?? existing?.lpg ?? 0,
    district: targetLabel,
    state: cleanState || existing?.state || 'India',
    source: 'goodreturns_live',
    updatedAt: new Date(),
  };

  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return existing;
  }

  const created = await FuelRates.create(payload);
  return created;
};
