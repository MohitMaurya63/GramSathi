const WeatherService = require('../services/WeatherService');
const MandiCache = require('../models/MandiCache');
const MetalRates = require('../models/MetalRates');
const CurrencyRate = require('../models/CurrencyRate');
const FuelRates = require('../models/FuelRates');
const Announcement = require('../models/Announcement');
const SystemConfig = require('../models/SystemConfig');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');

// 1. Get Weather details for coordinates or district/state
exports.getWeather = asyncHandler(async (req, res) => {
  let lat = parseFloat(req.query.lat);
  let lon = parseFloat(req.query.lon);
  const district = (req.query.district || '').trim();
  const state = (req.query.state || '').trim();

  if ((Number.isNaN(lat) || Number.isNaN(lon)) && (district || state)) {
    try {
      const q = encodeURIComponent(district || state);
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${q}&count=5&language=en&format=json`);
      if (geoRes.ok) {
        const geoJson = await geoRes.json();
        const match = (geoJson?.results || []).find(r => r.country_code === 'IN') || geoJson?.results?.[0];
        if (match?.latitude && match?.longitude) {
          lat = match.latitude;
          lon = match.longitude;
        }
      }
    } catch (e) {
      console.error('[getWeather] Geocode lookup failed:', e.message);
    }
  }

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    lat = 28.6139;
    lon = 77.2090;
  }

  const weatherData = await WeatherService.getWeatherForCoordinates(lat, lon);
  res.status(200).json({ ...weatherData, city: district || state || weatherData?.city || 'India' });
});

// 2. Get Mandi Rates with live AGMARKNET (data.gov.in) API + MongoDB cache
exports.getMandiRates = asyncHandler(async (req, res) => {
  const { state, district, crop, search, page = 1, limit = 25 } = req.query;
  const targetDistrict = (district || '').trim();
  const targetState = (state || '').trim();
  const apiKey = process.env.DATA_GOV_IN_API_KEY;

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

  let usedLiveAgmarknet = Boolean(apiKey);

  // Fetch fresh live AGMARKNET records from data.gov.in (Resource: Variety-wise Daily Market Prices)
  if (apiKey && (targetState || targetDistrict)) {
    try {
      const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
      const cacheFilter = targetDistrict
        ? { district: new RegExp(`^${targetDistrict}$`, 'i'), createdAt: { $gte: sixHoursAgo } }
        : { state: new RegExp(`^${targetState}$`, 'i'), createdAt: { $gte: sixHoursAgo } };
      const freshCount = await MandiCache.countDocuments(cacheFilter);

      if (freshCount === 0) {
        const resourceBase = `https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24?api-key=${apiKey}&format=json`;
        const fetchLatestByFilter = async (filterQuery) => {
          // 1. Probe total count to jump straight to latest arrivals at the tail
          const probeRes = await fetch(`${resourceBase}&limit=1&${filterQuery}`);
          if (!probeRes.ok) return [];
          const probeJson = await probeRes.json();
          const totalCount = parseInt(probeJson?.total, 10) || 0;
          if (totalCount === 0) return [];
          const tailOffset = Math.max(0, totalCount - 60);
          const dataRes = await fetch(`${resourceBase}&limit=60&offset=${tailOffset}&${filterQuery}`);
          if (!dataRes.ok) return [];
          const dataJson = await dataRes.json();
          return (dataJson?.records || []).reverse();
        };

        let apiRecords = await fetchLatestByFilter(
          `filters[State]=${encodeURIComponent(targetState)}&filters[District]=${encodeURIComponent(targetDistrict)}`
        );

        // Fallback to state-wide latest live arrivals if district has no recent records
        if (apiRecords.length === 0) {
          apiRecords = await fetchLatestByFilter(`filters[State]=${encodeURIComponent(targetState)}`);
        }

        if (apiRecords.length > 0) {
          // Deduplicate by Commodity + Market keeping the most recent entry
          const seen = new Set();
          const formatted = [];
          for (const rec of apiRecords) {
            const commodity = rec.Commodity || rec.commodity || 'Commodity';
            const variety = rec.Variety || rec.variety || '';
            const market = rec.Market || rec.market || `${rec.District || targetDistrict} APMC`;
            const key = `${commodity}|${market}`.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);

            formatted.push({
              cropName: variety && variety !== 'Other' ? `${commodity} (${variety})` : commodity,
              marketName: market,
              minPrice: parseFloat(rec.Min_Price ?? rec.min_price) || 0,
              maxPrice: parseFloat(rec.Max_Price ?? rec.max_price) || 0,
              modalPrice: parseFloat(rec.Modal_Price ?? rec.modal_price) || 0,
              state: rec.State || rec.state || targetState,
              district: rec.District || rec.district || targetDistrict,
              date: parseArrivalDate(rec)
            });
          }

          if (formatted.length > 0) {
            await MandiCache.deleteMany({ district: new RegExp(`^${targetDistrict}$`, 'i') });
            await MandiCache.insertMany(formatted);
          }
        }
      }
    } catch (apiErr) {
      console.error('[getMandiRates] Live AGMARKNET API error:', apiErr.message);
    }
  }

  const query = {};
  if (state) query.state = new RegExp(targetState, 'i');
  if (targetDistrict) query.district = new RegExp(targetDistrict, 'i');
  if (crop) query.cropName = new RegExp(crop, 'i');

  if (search) {
    query.$or = [
      { cropName: new RegExp(search, 'i') },
      { marketName: new RegExp(search, 'i') }
    ];
  }

  const options = {
    page: parseInt(page, 10) || 1,
    limit: parseInt(limit, 10) || 25,
    sort: { createdAt: -1, cropName: 1 }
  };

  const skip = (options.page - 1) * options.limit;

  if (apiKey) {
    query.createdAt = { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  }

  let [records, total] = await Promise.all([
    MandiCache.find(query).sort(options.sort).skip(skip).limit(options.limit),
    MandiCache.countDocuments(query)
  ]);

  let scopeFallback = null;

  // If a specific crop/search was requested and fresh district cache has 0 matches, fetch LIVE from AGMARKNET
  if (records.length === 0 && (crop || search) && apiKey) {
    try {
      const targetCrop = (crop || search).trim();
      const commodityAliases = /^paddy$/i.test(targetCrop)
        ? ['Paddy(Dhan)(Common)', 'Paddy(Dhan)(Basmati)', 'Rice', 'Paddy']
        : /^mustard$/i.test(targetCrop)
        ? ['Mustard', 'Mustard Oil']
        : [targetCrop];

      const fetchByCommodity = async (resourceId, extraFilter) => {
        const url = `https://api.data.gov.in/resource/${resourceId}?api-key=${apiKey}&format=json&limit=25&${extraFilter}`;
        const resp = await fetch(url);
        if (!resp.ok) return [];
        const json = await resp.json();
        return json?.records || [];
      };

      let liveMatches = [];
      for (const alias of commodityAliases) {
        if (liveMatches.length > 0) break;
        // 1. Exact State + District + Commodity
        if (targetState && targetDistrict) {
          liveMatches = await fetchByCommodity(
            '9ef84268-d588-465a-a308-a864a43d0070',
            `filters[state]=${encodeURIComponent(targetState)}&filters[district]=${encodeURIComponent(targetDistrict)}&filters[commodity]=${encodeURIComponent(alias)}`
          );
          if (liveMatches.length > 0) scopeFallback = null;
        }
        // 2. State + Commodity
        if (liveMatches.length === 0 && targetState) {
          liveMatches = await fetchByCommodity(
            '9ef84268-d588-465a-a308-a864a43d0070',
            `filters[state]=${encodeURIComponent(targetState)}&filters[commodity]=${encodeURIComponent(alias)}`
          );
          if (liveMatches.length > 0 && targetDistrict) scopeFallback = 'state';
        }
        // 3. All India + Commodity (Resource 9ef84268)
        if (liveMatches.length === 0) {
          liveMatches = await fetchByCommodity(
            '9ef84268-d588-465a-a308-a864a43d0070',
            `filters[commodity]=${encodeURIComponent(alias)}`
          );
          if (liveMatches.length > 0 && targetState) scopeFallback = 'india';
        }
        // 4. Fallback to Resource 35985678 (State + Commodity -> All India)
        if (liveMatches.length === 0 && targetState) {
          liveMatches = await fetchByCommodity(
            '35985678-0d79-46b4-9ed6-6f13308a1d24',
            `filters[State]=${encodeURIComponent(targetState)}&filters[Commodity]=${encodeURIComponent(alias)}`
          );
          if (liveMatches.length > 0 && targetDistrict) scopeFallback = 'state';
        }
        if (liveMatches.length === 0) {
          liveMatches = await fetchByCommodity(
            '35985678-0d79-46b4-9ed6-6f13308a1d24',
            `filters[Commodity]=${encodeURIComponent(alias)}`
          );
          if (liveMatches.length > 0 && targetState) scopeFallback = 'india';
        }
      }

      if (liveMatches.length > 0) {
        const seenLive = new Set();
        const mapped = [];
        for (const rec of liveMatches) {
          const commodity = rec.Commodity || rec.commodity || targetCrop;
          const variety = rec.Variety || rec.variety || '';
          const market = rec.Market || rec.market || `${rec.District || rec.district || 'Mandi'} APMC`;
          const key = `${commodity}|${market}`.toLowerCase();
          if (seenLive.has(key)) continue;
          seenLive.add(key);
          mapped.push({
            cropName: variety && variety !== 'Other' ? `${commodity} (${variety})` : commodity,
            marketName: market,
            minPrice: parseFloat(rec.Min_Price ?? rec.min_price) || 0,
            maxPrice: parseFloat(rec.Max_Price ?? rec.max_price) || 0,
            modalPrice: parseFloat(rec.Modal_Price ?? rec.modal_price) || 0,
            state: rec.State || rec.state || targetState || 'India',
            district: rec.District || rec.district || '',
            date: parseArrivalDate(rec)
          });
        }
        records = mapped;
        total = mapped.length;
        usedLiveAgmarknet = true;
      }
    } catch (cropErr) {
      console.error('[getMandiRates] Crop live AGMARKNET fallback error:', cropErr.message);
    }
  }

  // Fallback to state-wide cache only if live AGMARKNET returned 0 (or apiKey missing)
  if (records.length === 0 && state) {
    usedLiveAgmarknet = false;
    const stateQuery = { state: new RegExp(targetState, 'i') };
    if (crop) stateQuery.cropName = new RegExp(crop, 'i');
    if (search) {
      stateQuery.$or = [
        { cropName: new RegExp(search, 'i') },
        { marketName: new RegExp(search, 'i') }
      ];
    }
    [records, total] = await Promise.all([
      MandiCache.find(stateQuery).sort(options.sort).skip(skip).limit(options.limit),
      MandiCache.countDocuments(stateQuery)
    ]);
    if (records.length > 0 && targetDistrict) scopeFallback = 'state';
  }

  // Also flag state fallback when all-crops district query fell back to state-wide cache
  if (!scopeFallback && targetDistrict && records.length > 0) {
    const hasExactDistrict = records.some(
      (r) => r.district && r.district.toLowerCase() === targetDistrict.toLowerCase()
    );
    if (!hasExactDistrict) scopeFallback = targetState ? 'state' : 'india';
  }

  res.status(200).json({
    data: records,
    source: usedLiveAgmarknet && records.length > 0 ? 'AGMARKNET (data.gov.in)' : 'Cached Mandi Rates',
    scopeFallback,
    pagination: {
      total,
      page: options.page,
      limit: options.limit,
      pages: Math.ceil(total / options.limit)
    }
  });
});


// 3. Get Metal Rates (Global Spot XAU/XAG -> INR/g with 12h cache)
exports.getMetalRates = asyncHandler(async (req, res) => {
  const { refresh } = req.query;
  const cached = await MetalRates.findOne().sort({ updatedAt: -1 }).lean();
  const isStale = !cached || (Date.now() - new Date(cached.fetchedAt || cached.updatedAt).getTime()) > 12 * 60 * 60 * 1000;

  let rates = null;
  if (refresh === 'true' || isStale) {
    const MetalService = require('../services/MetalService');
    rates = await MetalService.refreshMetalRates();
  } else {
    rates = {
      ...cached,
      priceDate: cached.priceDate ?? null,
      fetchedAt: cached.fetchedAt || cached.updatedAt,
      source: 'cache',
    };
  }

  res.status(200).json(rates);
});

// Get Currency Rates
exports.getCurrencyRates = asyncHandler(async (req, res) => {
  const { refresh } = req.query;
  let rates = null;

  if (refresh === 'true') {
    const CurrencyService = require('../services/CurrencyService');
    rates = await CurrencyService.refreshCurrencyRates();
  } else {
    rates = await CurrencyRate.findOne().sort({ updatedAt: -1 });
    if (!rates) {
      const CurrencyService = require('../services/CurrencyService');
      rates = await CurrencyService.refreshCurrencyRates();
    }
  }

  res.status(200).json(rates);
});

// 4. Get Fuel Rates (Live free public feed + MongoDB 6-hour cache)
exports.getFuelRates = asyncHandler(async (req, res) => {
  const district = (req.query.district || '').trim();
  const state = (req.query.state || '').trim();
  const forceRefresh = req.query.refresh === 'true';
  const lookupName = district || state || 'New Delhi';
  const escapedLookup = lookupName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let rates = await FuelRates.findOne({ district: new RegExp(`^${escapedLookup}$`, 'i') });
  const isStale = !rates || (Date.now() - new Date(rates.updatedAt).getTime()) > 6 * 60 * 60 * 1000;

  if (forceRefresh || isStale) {
    try {
      const FuelService = require('../services/FuelService');
      rates = await FuelService.refreshFuelRates({ district, state });
    } catch (err) {
      console.error('[getFuelRates] Live fetch fallback:', err.message);
      if (!rates) {
        rates = await FuelRates.findOne().sort({ updatedAt: -1 });
      }
    }
  }

  if (!rates) {
    return res.status(503).json({ message: 'Live fuel rates temporarily unavailable' });
  }

  res.status(200).json(rates);
});


// 5. Get Public Announcements (active and non-expired)
exports.getAnnouncements = asyncHandler(async (req, res) => {
  const { village } = req.query;
  const now = new Date();
  const andConditions = [
    {
      $or: [
        { expiryDate: { $exists: false } },
        { expiryDate: null },
        { expiryDate: { $gt: now } }
      ]
    }
  ];

  if (village) {
    // Return announcements targeted specifically to this village OR global broadcasts
    andConditions.push({
      $or: [
        { village: new RegExp(village, 'i') },
        { village: { $in: [null, ''] } }
      ]
    });
  }

  const list = await Announcement.find({ isActive: true, $and: andConditions }).sort({ createdAt: -1 });
  res.status(200).json(list);
});

// ==========================================
// ADMIN DASHBOARD MODULE FUNCTIONS
// ==========================================

// 6. Update Fuel Rates
exports.updateFuelRates = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') {
    return res.status(403).json({ message: 'Only admins can manage fuel rates' });
  }

  const { petrol, diesel, cng, lpg, district = 'All India', state = 'India' } = req.body;
  const targetDistrict = String(district || 'All India').trim();
  
  let rates = await FuelRates.findOne({ district: new RegExp(`^${targetDistrict}$`, 'i') });
  
  if (rates) {
    rates.petrol = petrol;
    rates.diesel = diesel;
    rates.cng = cng;
    rates.lpg = lpg;
    rates.state = state || rates.state;
    rates.updatedAt = new Date();
    await rates.save();
  } else {
    rates = new FuelRates({
      petrol,
      diesel,
      cng,
      lpg,
      district: targetDistrict,
      state: state || 'India'
    });
    await rates.save();
  }

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'DASHBOARD_FUEL_UPDATE',
    details: `Updated ${targetDistrict} fuel rates: Petrol: ₹${petrol}, Diesel: ₹${diesel}, CNG: ₹${cng}`,
    metadata: { district: targetDistrict, petrol, diesel, cng, lpg }
  });

  res.status(200).json({ message: 'Fuel rates updated successfully', data: rates });
});

// Update Metal Rates (Admin Override / Fallback)
exports.updateMetalRates = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') {
    return res.status(403).json({ message: 'Only admins can manage metal rates' });
  }

  const { gold24K, gold22K, silver } = req.body;
  
  let rates = await MetalRates.findOne().sort({ updatedAt: -1 });
  
  let gold24KChange = 0;
  let gold22KChange = 0;
  let silverChange = 0;
  
  if (rates) {
    gold24KChange = parseFloat((((gold24K - rates.gold24K) / rates.gold24K) * 100).toFixed(2));
    gold22KChange = parseFloat((((gold22K - rates.gold22K) / rates.gold22K) * 100).toFixed(2));
    silverChange = parseFloat((((silver - rates.silver) / rates.silver) * 100).toFixed(2));
    
    rates.gold24K = gold24K;
    rates.gold22K = gold22K;
    rates.silver = silver;
    rates.gold24KChange = gold24KChange;
    rates.gold22KChange = gold22KChange;
    rates.silverChange = silverChange;
    rates.updatedAt = new Date();
    await rates.save();
  } else {
    rates = new MetalRates({
      gold24K,
      gold22K,
      silver,
      gold24KChange,
      gold22KChange,
      silverChange,
      updatedAt: new Date()
    });
    await rates.save();
  }

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'DASHBOARD_METALS_UPDATE',
    details: `Updated live metal rates: Gold 24K: ₹${gold24K}, Gold 22K: ₹${gold22K}, Silver: ₹${silver}`,
    metadata: { gold24K, gold22K, silver }
  });

  res.status(200).json({ message: 'Metal rates updated successfully', data: rates });
});

// 7. Get Announcements for Admin view (returns expired and draft items too)
exports.getAnnouncementsAdmin = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  const list = await Announcement.find({}).sort({ createdAt: -1 });
  res.status(200).json(list);
});

// 8. Create Announcement
exports.createAnnouncement = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') {
    return res.status(403).json({ message: 'Only admins can publish announcements' });
  }

  const { expiryDate } = req.body;
  if (!expiryDate) {
    return res.status(400).json({ message: 'Expiry date is required for announcements' });
  }
  const parsedExpiry = new Date(expiryDate);
  if (Number.isNaN(parsedExpiry.getTime())) {
    return res.status(400).json({ message: 'Invalid expiry date' });
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(expiryDate).trim())) {
    parsedExpiry.setHours(23, 59, 59, 999);
  }
  if (parsedExpiry < new Date()) {
    return res.status(400).json({ message: 'Expiry date cannot be in the past' });
  }

  const ann = new Announcement({ ...req.body, expiryDate: parsedExpiry });
  await ann.save();

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'ANNOUNCEMENT_CREATE',
    details: `Published announcement "${ann.title}" for village: ${ann.village || 'All'}`,
    metadata: { announcementId: ann._id, title: ann.title }
  });

  res.status(201).json(ann);
});

// 9. Update Announcement
exports.updateAnnouncement = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') {
    return res.status(403).json({ message: 'Only admins can modify announcements' });
  }

  const ann = await Announcement.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!ann) return res.status(404).json({ message: 'Announcement not found' });

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'ANNOUNCEMENT_UPDATE',
    details: `Modified announcement "${ann.title}"`,
    metadata: { announcementId: ann._id, title: ann.title }
  });

  res.status(200).json(ann);
});

// 10. Delete Announcement
exports.deleteAnnouncement = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') {
    return res.status(403).json({ message: 'Only admins can delete announcements' });
  }

  const ann = await Announcement.findByIdAndDelete(req.params.id);
  if (!ann) return res.status(404).json({ message: 'Announcement not found' });

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'ANNOUNCEMENT_DELETE',
    details: `Deleted announcement "${ann.title}"`,
    metadata: { title: ann.title }
  });

  res.status(200).json({ message: 'Announcement deleted successfully' });
});

// 11. Dynamic Govt MSP Rates (stored in SystemConfig, no hardcoded prices)
exports.getMandiMsp = asyncHandler(async (_req, res) => {
  const cfg = await SystemConfig.findOne({ key: 'govt_msp_rates' }).lean();
  res.status(200).json({ data: cfg?.value && typeof cfg.value === 'object' ? cfg.value : {} });
});

exports.updateMandiMsp = asyncHandler(async (req, res) => {
  const incoming = req.body?.rates;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return res.status(400).json({ message: 'Valid rates object is required' });
  }
  const clean = {};
  for (const [k, v] of Object.entries(incoming)) {
    const key = String(k || '').trim().toLowerCase();
    const num = Number(v);
    if (key && Number.isFinite(num) && num > 0) clean[key] = num;
  }
  const cfg = await SystemConfig.findOneAndUpdate(
    { key: 'govt_msp_rates' },
    { $set: { value: clean } },
    { upsert: true, new: true }
  );
  res.status(200).json({ data: cfg.value, message: 'MSP rates updated' });
});
