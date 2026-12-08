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

    if (!(xau > 0 && xag > 0)) {
      throw new Error('Invalid XAU/XAG values from Metal API');
    }

    // 1 troy ounce = 31.1034768 grams
    const gold24K = Math.round((1 / xau) / 31.1034768);
    const gold22K = Math.round(gold24K * (22 / 24));
    const silver = Math.round((1 / xag) / 31.1034768);

    if (!(gold24K > 0 && gold22K > 0 && silver > 0)) {
      throw new Error('Computed metal rates were invalid');
    }

    const prev = await MetalRates.findOne().sort({ updatedAt: -1 });
    const gold24KChange = prev?.gold24K > 0
      ? parseFloat((((gold24K - prev.gold24K) / prev.gold24K) * 100).toFixed(2))
      : 0;
    const gold22KChange = prev?.gold22K > 0
      ? parseFloat((((gold22K - prev.gold22K) / prev.gold22K) * 100).toFixed(2))
      : 0;
    const silverChange = prev?.silver > 0
      ? parseFloat((((silver - prev.silver) / prev.silver) * 100).toFixed(2))
      : 0;

    await MetalRates.deleteMany({});

    const freshRates = new MetalRates({
      gold24K,
      gold22K,
      silver,
      gold24KChange,
      gold22KChange,
      silverChange,
      updatedAt: new Date()
    });

    await freshRates.save();
    console.log(`[MetalService] Live Metal Rates updated: Gold 24K: ₹${gold24K}/g (${gold24KChange}%), Gold 22K: ₹${gold22K}/g, Silver: ₹${silver}/g (${silverChange}%)`);
    return freshRates;
  } catch (error) {
    console.error('[MetalService] Error refreshing metal rates:', error.message);
    const lastSaved = await MetalRates.findOne().sort({ updatedAt: -1 });
    return lastSaved || null;
  }
};
