const MandiCache = require('../models/MandiCache');

const parseArrivalDate = (rec) => {
  const raw = rec?.Arrival_Date || rec?.arrival_date || '';
  if (typeof raw === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(raw.trim())) {
    const [dd, mm, yyyy] = raw.trim().split('/');
    const parsed = new Date(`${yyyy}-${mm}-${dd}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
};

exports.refreshMandiRates = async () => {
  try {
    const apiKey = process.env.DATA_GOV_IN_API_KEY;
    if (!apiKey) {
      console.warn('[MandiService] DATA_GOV_IN_API_KEY not configured — skipping refresh.');
      return [];
    }

    console.log('[MandiService] Fetching live Agmarknet Mandi rates from data.gov.in API...');
    const base = `https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24?api-key=${apiKey}&format=json`;
    const probe = await fetch(`${base}&limit=1`);
    const probeJson = probe.ok ? await probe.json() : null;
    const total = parseInt(probeJson?.total, 10) || 0;
    const tailOffset = Math.max(0, total - 150);

    const response = await fetch(`${base}&limit=150&offset=${tailOffset}`);
    let records = [];
    if (response.ok) {
      const data = await response.json();
      if (data.records && data.records.length > 0) {
        records = data.records.reverse().map((rec) => ({
          cropName: rec.Variety && rec.Variety !== 'Other' ? `${rec.Commodity} (${rec.Variety})` : (rec.Commodity || 'Commodity'),
          marketName: rec.Market || 'Local APMC',
          minPrice: parseFloat(rec.Min_Price) || 0,
          maxPrice: parseFloat(rec.Max_Price) || 0,
          modalPrice: parseFloat(rec.Modal_Price) || 0,
          state: rec.State || '',
          district: rec.District || '',
          date: parseArrivalDate(rec),
        }));
      }
    }

    if (records.length === 0) return [];

    // Clean up records older than 3 days
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    await MandiCache.deleteMany({ createdAt: { $lt: threeDaysAgo } });

    await MandiCache.insertMany(records);
    console.log(`[MandiService] Successfully cached ${records.length} live all-India AGMARKNET rates.`);

    // Trigger user price alerts
    try {
      const { checkMandiAlerts } = require('../controllers/mandiAlertController');
      await checkMandiAlerts();
    } catch (alertErr) {
      console.warn('[MandiService] Alert trigger check failed:', alertErr.message);
    }

    return records;
  } catch (error) {
    console.error('[MandiService] Refresh failed:', error.message);
    return [];
  }
};
