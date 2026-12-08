const MetalRates = require('../models/MetalRates');

exports.refreshMetalRates = async () => {
  try {
    const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/inr.json');
    if (!res.ok) {
      throw new Error(`Metal API returned status ${res.status}`);
    }

    const data = await res.json();
    const xau = Number(data?.inr?.xau);
    const xag = Number(data?.inr?.xag);
    const priceDate = data?.date ? String(data.date) : null;

    if (!(xau > 0 && xag > 0)) {
      throw new Error('Invalid XAU/XAG values from Metal API');
    }

    // 1 troy ounce = 31.1034768 grams (International Global Spot, ex-duty & ex-GST)
    const gold24K = Math.round((1 / xau) / 31.1034768);
    const gold22K = Math.round(gold24K * (22 / 24));
    const silver = Math.round((1 / xag) / 31.1034768);

    if (!(gold24K > 0 && gold22K > 0 && silver > 0)) {
      throw new Error('Computed metal rates were invalid');
    }

    const prev = await MetalRates.findOne().sort({ updatedAt: -1 }).lean();
    const calcChange = (curr, oldVal, oldChange) => {
      if (!(oldVal > 0)) return 0;
      if (curr === oldVal) return Number(oldChange) || 0;
      return parseFloat((((curr - oldVal) / oldVal) * 100).toFixed(2));
    };

    const gold24KChange = calcChange(gold24K, prev?.gold24K, prev?.gold24KChange);
    const gold22KChange = calcChange(gold22K, prev?.gold22K, prev?.gold22KChange);
    const silverChange = calcChange(silver, prev?.silver, prev?.silverChange);

    await MetalRates.deleteMany({});

    const now = new Date();
    const freshRates = new MetalRates({
      gold24K,
      gold22K,
      silver,
      gold24KChange,
      gold22KChange,
      silverChange,
      priceDate,
      fetchedAt: now,
      source: 'live',
      updatedAt: now
    });

    await freshRates.save();
    console.log(`[MetalService] Global Spot Metal Rates updated (${priceDate || 'no-date'}): Gold 24K ₹${gold24K}/g, Gold 22K ₹${gold22K}/g, Silver ₹${silver}/g`);
    return { ...freshRates.toObject(), source: 'live' };
  } catch (error) {
    console.error('[MetalService] Error refreshing metal rates:', error.message);
    const lastSaved = await MetalRates.findOne().sort({ updatedAt: -1 }).lean();
    return lastSaved ? { ...lastSaved, source: 'fallback' } : null;
  }
};
