const axios = require('axios');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');
const BusinessListing = require('../models/BusinessListing');

// Live DB-Driven Fallback (used only if Gemini AI is unavailable)
async function buildLiveFallbackAnswer(message = '') {
  const query = message.toLowerCase();

  if (/(scheme|yojana|योजना|pm kisan|subsidy|bima|kcc)/i.test(query)) {
    const GovernmentScheme = require('../models/GovernmentScheme');
    const schemes = await GovernmentScheme.find({ status: 'active' }).limit(5).lean();
    if (schemes.length > 0) {
      return `### Government Schemes (सरकारी योजनाएं):\n` +
        schemes.map((s, i) => `${i + 1}. **${s.title}** (${s.department || 'Govt'}): ${s.benefits || s.eligibility || 'Available in Schemes tab.'}`).join('\n');
    }
    return `Aap **Schemes** tab mein sabhi active sarkari yojanaon ki eligibility aur apply link dekh sakte hain.`;
  }

  if (/(tractor|jcb|rent|booking|किराया|मजदूर|labour|electrician|plumber)/i.test(query)) {
    const Tractor = require('../models/Tractor');
    const JCB = require('../models/JCB');
    const [tractors, jcbs] = await Promise.all([
      Tractor.find({ isAvailable: true }).limit(3).lean(),
      JCB.find({ isAvailable: true }).limit(3).lean()
    ]);
    const lines = ['### Live Village Machinery & Services:'];
    tractors.forEach((t) => lines.push(`* **Tractor (${t.tractorType})** — ${t.village}: ₹${t.ratePerHour}/hr`));
    jcbs.forEach((j) => lines.push(`* **JCB (${j.jcbType})** — ${j.village}: ₹${j.ratePerHour}/hr`));
    if (lines.length === 1) {
      lines.push('* **Services** tab par jaakar apne area ke Tractor, JCB, Labour, Electrician aur Plumber live rates ke saath book karein.');
    }
    return lines.join('\n');
  }

  if (/(mandi|price|rate|भाव|मंडी)/i.test(query)) {
    const MandiCache = require('../models/MandiCache');
    const latest = await MandiCache.find().sort({ updatedAt: -1 }).limit(5).lean();
    if (latest.length > 0) {
      return `### Latest Mandi Rates (ताजा मंडी भाव):\n` +
        latest.map((m) => `* **${m.cropName || m.commodity}** (${m.marketName || m.district || 'Mandi'}): ₹${m.modalPrice || m.maxPrice || '—'}/quintal`).join('\n');
    }
    return `Live mandi bhav aur price alerts ke liye **Mandi** tab kholen.`;
  }

  if (/(emergency|police|ambulance|sos|danger|आपातकालीन|मदद)/i.test(query)) {
    const EmergencyContact = require('../models/EmergencyContact');
    const contacts = await EmergencyContact.find({ status: 'active' }).limit(4).lean();
    const lines = [
      '### Emergency Help Directory (आपातकालीन निर्देश):',
      '* Top Navbar mein red **SOS Button** par click karke apni live GPS location emergency responders ko bhejein.',
      '* **All-in-One Emergency / Police**: 112',
      '* **Ambulance**: 108',
      '* **Kisan Call Centre**: 1551'
    ];
    contacts.forEach((c) => lines.push(`* **${c.name}** (${c.category}): ${c.number}`));
    return lines.join('\n');
  }

  return `Abhi AI server busy hai, lekin aap GramSathi ke live tabs use kar sakte hain:\n\n* **Services**: Tractor, JCB, Labour, Electrician, Plumber booking\n* **Mandi**: Live mandi bhav & alerts\n* **Schemes**: Sarkari yojana eligibility check\n* **Top Navbar SOS**: Instant 112/108 emergency help`;
}

// Resilient multi-model Gemini caller (auto-fails over on 503 high-demand spikes)
async function callGeminiWithFallback(parts, options = {}) {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return null;

  const models = [
    process.env.GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-flash-lite-latest',
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  const generationConfig = {
    maxOutputTokens: 2048,
    temperature: options.jsonMode ? 0.3 : 0.7,
    ...(options.jsonMode ? { responseMimeType: 'application/json' } : {}),
  };

  for (const model of models) {
    try {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
        {
          contents: [{ role: 'user', parts }],
          generationConfig,
        },
        { timeout: 20000 }
      );
      const candidate = response.data?.candidates?.[0];
      const allParts = candidate?.content?.parts || [];
      const text = allParts
        .filter((p) => !p.thought && typeof p.text === 'string')
        .map((p) => p.text)
        .join('')
        .trim();
      const finishReason = candidate?.finishReason;

      // Reject broken/cut-off tiny fragments and retry next model
      if (text && (text.length >= 25 || finishReason === 'STOP')) {
        return { text, model };
      }
      console.warn(`[Gemini] Model ${model} returned incomplete output (${finishReason}, len=${text.length}), trying next...`);
    } catch (err) {
      const status = err.response?.status;
      console.warn(`[Gemini] Model ${model} failed (${status || err.message}), trying next...`);
    }
  }
  return null;
}

// Helper: Fetch real local shops from GramSathi DB + live OpenStreetMap Overpass API
async function fetchLocalShopsContext(location = {}) {
  const district = (location?.district || '').trim();
  const state = (location?.state || '').trim();
  let lat = parseFloat(location?.lat);
  let lon = parseFloat(location?.lon);

  const lines = [];

  // 1. GramSathi Registered Shops (MongoDB BusinessListing)
  try {
    const dbQuery = { isActive: true };
    if (district) dbQuery.district = new RegExp(district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    else if (state) dbQuery.state = new RegExp(state.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const dbShops = await BusinessListing.find(dbQuery)
      .select('businessName category ownerName phone village district')
      .limit(8)
      .lean();

    if (dbShops.length > 0) {
      lines.push('GramSathi Verified Local Shops:');
      dbShops.forEach((s) => {
        lines.push(`- ${s.businessName} (${s.category}) — ${s.village}, ${s.district}${s.phone ? ` | Phone: ${s.phone}` : ''}`);
      });
    }
  } catch (err) {
    console.warn('[AI Local Shops DB Error]', err.message);
  }

  // 2. Resolve coordinates via Open-Meteo Geocoding if GPS coords not supplied
  if ((Number.isNaN(lat) || Number.isNaN(lon)) && (district || state)) {
    try {
      const geoRes = await axios.get(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(district || state)}&count=3&language=en&format=json`,
        { timeout: 4000 }
      );
      const match = (geoRes.data?.results || []).find((r) => r.country_code === 'IN') || geoRes.data?.results?.[0];
      if (match?.latitude && match?.longitude) {
        lat = match.latitude;
        lon = match.longitude;
      }
    } catch {}
  }

  // 3. Free Live OpenStreetMap Overpass API (real named agro/hardware/market/vet shops within 12km)
  if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
    try {
      const overpassQuery = `[out:json][timeout:6];(node["shop"~"agrarian|farm|garden_centre|hardware|chemist|general"](around:12000,${lat},${lon})["name"];node["amenity"~"marketplace|veterinary"](around:12000,${lat},${lon})["name"];);out body 12;`;
      const osmRes = await axios.post(
        'https://overpass-api.de/api/interpreter',
        `data=${encodeURIComponent(overpassQuery)}`,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 6500 }
      );
      const elements = osmRes.data?.elements || [];
      const uniqueNames = new Set();
      const osmLines = [];
      for (const el of elements) {
        const name = (el.tags?.name || '').trim();
        if (!name || uniqueNames.has(name.toLowerCase())) continue;
        uniqueNames.add(name.toLowerCase());
        const kind = el.tags?.shop || el.tags?.amenity || 'Shop';
        const addr = [el.tags?.['addr:street'], el.tags?.['addr:suburb'], el.tags?.['addr:city']].filter(Boolean).join(', ');
        const phone = el.tags?.phone || el.tags?.['contact:phone'] || '';
        osmLines.push(`- ${name} (${kind})${addr ? ` — ${addr}` : ''}${phone ? ` | Phone: ${phone}` : ''}`);
        if (osmLines.length >= 6) break;
      }
      if (osmLines.length > 0) {
        lines.push('Live Nearby Map Shops (OpenStreetMap):');
        lines.push(...osmLines);
      }
    } catch (err) {
      console.warn('[AI Overpass OSM Lookup Skipped]', err.message);
    }
  }

  return lines.join('\n');
}

exports.chatAssistant = asyncHandler(async (req, res) => {
  const { message, history = [], location = {} } = req.body;

  if (!message) {
    return res.status(400).json({ message: "Message is required" });
  }

  const currentMonthYear = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const locText = [location?.village, location?.district, location?.state].filter(Boolean).join(', ');
  const recentContext = Array.isArray(history) && history.length > 0
    ? `\nRecent conversation:\n${history.slice(-4).map(h => `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join('\n')}\n`
    : '';

  // Ground AI with REAL local shops whenever user asks where to buy / best shop / mandi / agro store
  const needsShopLookup = /(shop|dukan|dukaan|bhandar|store|market|mandi|kaha|kahan|milega|milta|buy|khareed|kharid|beej|seed|khad|fertilizer|dawai|pesticide|clinic|vet|hardware|best|jagah|milenge)/i.test(message);
  const localShopsContext = needsShopLookup ? await fetchLocalShopsContext(location) : '';

  // Ground AI with LIVE tractor/JCB rental rates from MongoDB when asked
  let liveServiceContext = '';
  if (/(tractor|ट्रैक्टर|jcb|जेसीबी|rent|किराया|booking|बुकिंग)/i.test(message)) {
    try {
      const Tractor = require('../models/Tractor');
      const JCB = require('../models/JCB');
      const [tractors, jcbs] = await Promise.all([
        Tractor.find({ isAvailable: true }).limit(4).select('tractorType village district ratePerHour ratePerBigha').lean(),
        JCB.find({ isAvailable: true }).limit(3).select('jcbType village district ratePerHour').lean(),
      ]);
      const svcLines = [];
      tractors.forEach((t) => svcLines.push(`- Tractor (${t.tractorType}) at ${t.village || t.district || 'Local'}: ₹${t.ratePerHour || 'N/A'}/hr${t.ratePerBigha ? `, ₹${t.ratePerBigha}/bigha` : ''}`));
      jcbs.forEach((j) => svcLines.push(`- JCB (${j.jcbType}) at ${j.village || j.district || 'Local'}: ₹${j.ratePerHour || 'N/A'}/hr`));
      if (svcLines.length > 0) liveServiceContext = svcLines.join('\n');
    } catch { }
  }

  const aiResult = await callGeminiWithFallback([
    {
      text: `You are GramSathi AI, an expert rural India agriculture & village assistant.
Current date: ${currentMonthYear}.${locText ? `\nUser's current location: ${locText}.` : ''}${localShopsContext ? `\n\nREAL LOCAL SHOPS DATA (Use these exact names/phones first — NEVER invent fake shop names):\n${localShopsContext}\n` : ''}${liveServiceContext ? `\n\nLIVE PORTAL MACHINERY RATES (Use these real database rates first):\n${liveServiceContext}\n` : ''}
GramSathi Portal Features (refer to these accurately whenever asked):
- Red "SOS" Button in the top-right header: Instantly shares user's live GPS location for emergency help and gives 112 (Police/All-in-One), 108 (Ambulance), 1551 (Kisan Call Centre).
- Mandi Bhav (/mandi): Live AGMARKNET crop rates per quintal & per kg with Price Alerts.
- Crop Doctor (/crop-doctor): Upload leaf photo for AI disease diagnosis, dosage & nearby khad-beej shops.
- Khad & Khata (/kisan-tools): Per-bigha/acre Seed & Urea/DAP/Potash calculator + crop expense ledger.
- Book Services (/services): Local Tractor, JCB, Labour, Electrician, Plumber booking.
- Gram Panchayat (/panchayat): Village notice board, Vikas Karya & ward complaint tracker.
- Schemes (/scheme-checker): PM-KISAN, PMFBY, KCC, PM Kusum eligibility & official links.

Rules:
1. NEVER say "Namaste", "Hello", or introduce yourself — the greeting was already shown.
2. Always give a complete, finished, helpful answer (never stop mid-sentence).
3. If REAL LOCAL SHOPS DATA is provided above, recommend those exact real shops (with address/phone if present) first, plus well-known government centers (Sarkari Beej Bhandar, IFFCO Bazar, Krishi Vigyan Kendra) in ${locText || 'their area'}. Never fabricate fake shop names or phone numbers.
4. Match the user's language (Hindi, Hinglish, or English) and keep it practical and concise.${recentContext}
User question: ${message}`
    }
  ]);

  if (aiResult?.text) {
    return res.status(200).json({ answer: aiResult.text, model: aiResult.model });
  }

  // Live DB-driven fallback (zero hardcoded prices or schemes)
  const matchedAnswer = await buildLiveFallbackAnswer(message);
  res.status(200).json({ answer: matchedAnswer });
});

exports.diagnoseCrop = asyncHandler(async (req, res) => {
  const { base64Image, cropName } = req.body;

  if (!base64Image) {
    return res.status(400).json({ message: "Crop image is required for diagnosis" });
  }

  const isAuto = !cropName || /auto-detect/i.test(cropName);
  const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, "");
  const visionResult = await callGeminiWithFallback([
    {
      text: `You are GramSathi Crop Doctor AI. Analyze this crop leaf/plant photo${isAuto ? ' and automatically identify the crop' : ` for "${cropName}"`}.
Return ONLY valid JSON (no markdown, no backticks, no ** or ### symbols). Every field MUST include BOTH clear English AND simple Hindi (Devanagari) so rural Indian farmers can read it easily:
{
  "crop": "Detected crop name in English & Hindi (e.g. Rice / Paddy (धान))",
  "diseaseName": "Exact disease or pest name (or Healthy Crop) in English & Hindi",
  "severity": "High | Moderate | Low | Healthy",
  "symptoms": "English sentence(s). हिंदी: सरल हिंदी में लक्षण लिखें।",
  "chemicalTreatment": "English medicine/spray recommendation. हिंदी: सरल हिंदी में दवा और छिड़काव का तरीका लिखें।",
  "dosage": "Exact dosage per liter of water in English & Hindi",
  "sprayTiming": "Best time to spray & safety tip in English & Hindi (e.g. Spray early morning or evening. हिंदी: सुबह या शाम को छिड़काव करें, तेज धूप या बारिश में नहीं।)",
  "organicTreatment": "Organic/bio treatment in English & Hindi",
  "prevention": "2-3 practical prevention tips in English & Hindi"
}`
    },
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: cleanBase64
      }
    }
  ], { jsonMode: true });

  if (visionResult?.text) {
    const stripMd = (s = '') =>
      String(s).replace(/```json|```/gi, '').replace(/[#*_`]+/g, '').replace(/\s{2,}/g, ' ').trim();

    let parsed = null;
    try {
      const jsonMatch = visionResult.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    } catch {
      parsed = null;
    }

    if (parsed && parsed.diseaseName) {
      return res.status(200).json({
        diagnosis: "AI Multimodal Vision Diagnosis Successful",
        crop: stripMd(parsed.crop || cropName || "Detected Crop"),
        diseaseName: stripMd(parsed.diseaseName),
        severity: stripMd(parsed.severity || "Moderate"),
        symptoms: stripMd(parsed.symptoms || ""),
        chemicalTreatment: stripMd(parsed.chemicalTreatment || ""),
        dosage: stripMd(parsed.dosage || ""),
        sprayTiming: stripMd(parsed.sprayTiming || ""),
        organicTreatment: stripMd(parsed.organicTreatment || ""),
        prevention: stripMd(parsed.prevention || ""),
        model: visionResult.model
      });
    }

    return res.status(200).json({
      diagnosis: "AI Multimodal Vision Diagnosis Successful",
      crop: cropName || "Detected Crop",
      diseaseName: "Crop Leaf Analysis Complete",
      severity: "Moderate",
      symptoms: stripMd(visionResult.text),
      model: visionResult.model
    });
  }

  return res.status(503).json({
    message: "AI Vision diagnosis is temporarily busy. Please try again in a few seconds or call Kisan Call Centre 1551."
  });
});

// @desc    Get nearby agriculture, seed, fertilizer & pesticide shops (DB + Overpass + Nominatim)
// @route   GET /api/ai/nearby-shops
// @access  Public / Optional Auth
exports.getNearbyAgriShops = asyncHandler(async (req, res) => {
  const lat = req.query.lat ? parseFloat(req.query.lat) : null;
  const lng = req.query.lng ? parseFloat(req.query.lng) : null;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  let areaHint = [req.query.village, req.query.district, req.query.state].find((v) => v && String(v).trim()) || '';

  const haversineKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const formatDist = (sLat, sLng, fallback) => {
    if (hasCoords && Number.isFinite(sLat) && Number.isFinite(sLng)) {
      const km = haversineKm(lat, lng, sLat, sLng);
      if (Number.isFinite(km)) {
        return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
      }
    }
    return fallback || 'Nearby';
  };

  const combined = [];
  const seen = new Set();
  const pushShop = (shop) => {
    const key = (shop.name || '').toLowerCase().trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    combined.push(shop);
  };

  // 1. MongoDB BusinessListing
  try {
    const regex = /agri|seed|fert|krishi|pesticide|khad|farm|nursery/i;
    const bizList = await BusinessListing.find({
      $or: [{ category: regex }, { name: regex }, { description: regex }],
    })
      .limit(6)
      .lean();

    bizList.forEach((b, i) => {
      const bLat = b.location?.coordinates?.[1];
      const bLng = b.location?.coordinates?.[0];
      pushShop({
        id: String(b._id || `biz-${i}`),
        name: b.name || b.businessName,
        type: b.category || 'Village Directory Shop',
        distance: formatDist(bLat, bLng, b.village || 'Local'),
        mobile: b.phone || b.contactPhone || b.mobile || '1551',
        address: b.address || [b.village, b.district].filter(Boolean).join(', ') || 'Local Market',
        lat: bLat || (hasCoords ? lat : undefined),
        lng: bLng || (hasCoords ? lng : undefined),
      });
    });
  } catch { }

  // 2. Parallel Overpass + Reverse Geocode (when coordinates are available)
  const osmHeaders = { 'User-Agent': 'GramSathi-Portal/1.0 (support@gramsathi.in)' };
  if (hasCoords && combined.length < 4) {
    const overpassQuery = `[out:json][timeout:4];(node["shop"~"agrarian|farm|garden_centre|seeds|fertilizer|agro"](around:30000,${lat},${lng});way["shop"~"agrarian|farm|garden_centre|seeds|fertilizer|agro"](around:30000,${lat},${lng}););out center 8;`;
    const tasks = [
      axios
        .get(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`, {
          timeout: 4500,
          headers: osmHeaders,
        })
        .catch(() => null),
    ];
    if (!areaHint) {
      tasks.push(
        axios
          .get(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
            timeout: 4000,
            headers: osmHeaders,
          })
          .catch(() => null)
      );
    }

    const [overpassRes, reverseRes] = await Promise.all(tasks);
    if (overpassRes?.data?.elements) {
      overpassRes.data.elements.slice(0, 6).forEach((el) => {
        if (el.tags?.name) {
          const elLat = el.lat ?? el.center?.lat;
          const elLng = el.lon ?? el.center?.lon;
          const addrParts = [
            el.tags['addr:street'],
            el.tags['addr:suburb'] || el.tags['addr:village'],
            el.tags['addr:city'] || el.tags['addr:district'],
          ].filter(Boolean);
          pushShop({
            id: `osm-${el.id}`,
            name: el.tags.name,
            type: 'Verified Agri / Seed Store',
            distance: formatDist(elLat, elLng, 'Nearby'),
            mobile: el.tags.phone || el.tags['contact:phone'] || el.tags['contact:mobile'] || '1551',
            address: el.tags['addr:full'] || addrParts.join(', ') || areaHint || 'Nearby Market (OpenStreetMap)',
            lat: elLat,
            lng: elLng,
          });
        }
      });
    }

    if (!areaHint && reverseRes?.data?.address) {
      const addr = reverseRes.data.address;
      areaHint = addr.city || addr.town || addr.village || addr.county || addr.state_district || addr.state || '';
    }
  }

  // 3. Nominatim Search Fallback (always runs if < 4 stores and areaHint is known)
  if (combined.length < 4 && areaHint) {
    for (const q of [`fertilizer seed krishi ${areaHint} India`, `nursery agriculture pesticide ${areaHint} India`]) {
      if (combined.length >= 4) break;
      try {
        const nomRes = await axios.get(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&extratags=1&limit=5&countrycodes=in`,
          { timeout: 4500, headers: osmHeaders }
        );
        (nomRes.data || []).forEach((p) => {
          const title = p.display_name?.split(',')[0]?.trim();
          if (title) {
            const pLat = parseFloat(p.lat);
            const pLng = parseFloat(p.lon);
            pushShop({
              id: `nom-${p.place_id}`,
              name: title,
              type: 'Agri / Krishi Store',
              distance: formatDist(pLat, pLng, areaHint),
              mobile: p.extratags?.phone || p.extratags?.['contact:phone'] || p.extratags?.['contact:mobile'] || '1551',
              address: p.display_name?.split(',').slice(1, 4).join(', ').trim() || areaHint,
              lat: pLat,
              lng: pLng,
            });
          }
        });
      } catch { }
    }
  }

  return res.status(200).json({
    success: true,
    area: areaHint || null,
    data: combined.slice(0, 4),
  });
});

// In-memory 6-hour cache for live AGMARKNET + DB crops
let liveCropsCache = { data: null, expiresAt: 0 };

const CROP_HINDI_MAP = {
  wheat: ['गेहूं', 'Grains & Millets (अनाज व मोटे अनाज)'],
  paddy: ['धान / चावल', 'Grains & Millets (अनाज व मोटे अनाज)'],
  rice: ['धान / चावल', 'Grains & Millets (अनाज व मोटे अनाज)'],
  maize: ['मक्का', 'Grains & Millets (अनाज व मोटे अनाज)'],
  bajra: ['बाजरा', 'Grains & Millets (अनाज व मोटे अनाज)'],
  jowar: ['ज्वार', 'Grains & Millets (अनाज व मोटे अनाज)'],
  barley: ['जौ', 'Grains & Millets (अनाज व मोटे अनाज)'],
  ragi: ['रागी', 'Grains & Millets (अनाज व मोटे अनाज)'],
  gram: ['चना', 'Pulses & Oilseeds (दालें व तिलहन)'],
  bengal: ['चना', 'Pulses & Oilseeds (दालें व तिलहन)'],
  arhar: ['अरहर / तूर', 'Pulses & Oilseeds (दालें व तिलहन)'],
  tur: ['अरहर / तूर', 'Pulses & Oilseeds (दालें व तिलहन)'],
  moong: ['मूंग', 'Pulses & Oilseeds (दालें व तिलहन)'],
  urad: ['उड़द', 'Pulses & Oilseeds (दालें व तिलहन)'],
  masoor: ['मसूर', 'Pulses & Oilseeds (दालें व तिलहन)'],
  lentil: ['मसूर', 'Pulses & Oilseeds (दालें व तिलहन)'],
  mustard: ['सरसों', 'Pulses & Oilseeds (दालें व तिलहन)'],
  soyabean: ['सोयाबीन', 'Pulses & Oilseeds (दालें व तिलहन)'],
  soybean: ['सोयाबीन', 'Pulses & Oilseeds (दालें व तिलहन)'],
  groundnut: ['मूंगफली', 'Pulses & Oilseeds (दालें व तिलहन)'],
  sesame: ['तिल', 'Pulses & Oilseeds (दालें व तिलहन)'],
  sunflower: ['सूरजमुखी', 'Pulses & Oilseeds (दालें व तिलहन)'],
  peas: ['मटर', 'Vegetables (सब्जियां)'],
  potato: ['आलू', 'Vegetables (सब्जियां)'],
  onion: ['प्याज', 'Vegetables (सब्जियां)'],
  tomato: ['टमाटर', 'Vegetables (सब्जियां)'],
  brinjal: ['बैंगन', 'Vegetables (सब्जियां)'],
  cabbage: ['पत्ता गोभी', 'Vegetables (सब्जियां)'],
  cauliflower: ['फूल गोभी', 'Vegetables (सब्जियां)'],
  bhindi: ['भिंडी', 'Vegetables (सब्जियां)'],
  okra: ['भिंडी', 'Vegetables (सब्जियां)'],
  chilli: ['मिर्च', 'Vegetables (सब्जियां)'],
  garlic: ['लहसुन', 'Vegetables (सब्जियां)'],
  carrot: ['गाजर', 'Vegetables (सब्जियां)'],
  radish: ['मूली', 'Vegetables (सब्जियां)'],
  spinach: ['पालक', 'Vegetables (सब्जियां)'],
  bottle: ['लौकी', 'Vegetables (सब्जियां)'],
  bitter: ['करेला', 'Vegetables (सब्जियां)'],
  pumpkin: ['कद्दू', 'Vegetables (सब्जियां)'],
  cucumber: ['खीरा', 'Vegetables (सब्जियां)'],
  capsicum: ['शिमला मिर्च', 'Vegetables (सब्जियां)'],
  mango: ['आम', 'Fruits (फल)'],
  banana: ['केला', 'Fruits (फल)'],
  apple: ['सेब', 'Fruits (फल)'],
  papaya: ['पपीता', 'Fruits (फल)'],
  guava: ['अमरूद', 'Fruits (फल)'],
  orange: ['संतरा', 'Fruits (फल)'],
  grapes: ['अंगूर', 'Fruits (फल)'],
  pomegranate: ['अनार', 'Fruits (फल)'],
  watermelon: ['तरबूज', 'Fruits (फल)'],
  sugarcane: ['गन्ना', 'Cash & Commercial Crops (नकदी फसलें)'],
  cotton: ['कपास', 'Cash & Commercial Crops (नकदी फसलें)'],
  jute: ['जूट', 'Cash & Commercial Crops (नकदी फसलें)'],
  tobacco: ['तंबाकू', 'Cash & Commercial Crops (नकदी फसलें)'],
  ginger: ['अदरक', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
  turmeric: ['हल्दी', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
  coriander: ['धनिया', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
  cumin: ['जीरा', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
  fennel: ['सौंफ', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
  rose: ['गुलाब', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
  marigold: ['गेंदा फूल', 'Spices, Medicinal & Flowers (मसाले व फूल)'],
};

// @desc    Get all live crops/commodities from AGMARKNET (data.gov.in) + MongoDB MandiCache
// @route   GET /api/ai/crops
// @access  Public / Optional Auth
exports.getLiveCrops = asyncHandler(async (req, res) => {
  if (liveCropsCache.data && Date.now() < liveCropsCache.expiresAt) {
    return res.status(200).json(liveCropsCache.data);
  }

  const rawNames = new Set();
  let source = 'MongoDB MandiCache';

  // 1. Live AGMARKNET (data.gov.in) free Govt API (using native fetch with 10s timeout)
  const apiKey = process.env.DATA_GOV_IN_API_KEY;
  let addedFromGov = 0;
  if (apiKey) {
    const urls = [
      `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${apiKey}&format=json&limit=2000`,
      `https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24?api-key=${apiKey}&format=json&limit=2000`,
      `https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24?api-key=${apiKey}&format=json&limit=2000&offset=50000`,
    ];
    const results = await Promise.all(
      urls.map(async (u) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
          const resp = await fetch(u, { signal: controller.signal });
          if (!resp.ok) return null;
          return await resp.json();
        } catch {
          return null;
        } finally {
          clearTimeout(timer);
        }
      })
    );
    results.forEach((data) => {
      const records = data?.records || [];
      records.forEach((rec) => {
        const cName = (rec.commodity || rec.Commodity || '').trim();
        if (cName && !/^\d+$/.test(cName)) {
          rawNames.add(cName);
          addedFromGov++;
        }
      });
    });
    if (addedFromGov > 0) source = 'AGMARKNET Live (data.gov.in) + DB';
  }

  // 2. Merge with distinct crops already in MongoDB MandiCache
  try {
    const MandiCache = require('../models/MandiCache');
    const dbCrops = await MandiCache.distinct('cropName');
    (dbCrops || []).forEach((c) => {
      if (c && String(c).trim()) rawNames.add(String(c).trim());
    });
  } catch { }

  // 3. Normalize, deduplicate, categorize & attach Hindi names
  const grouped = new Map();
  const flatCrops = [];
  const seenNormalized = new Set();

  Array.from(rawNames)
    .sort((a, b) => a.localeCompare(b))
    .forEach((raw) => {
      // Remove redundant duplicate variety like "Garlic (Garlic)" -> "Garlic"
      const basePart = raw.split('(')[0].trim().toLowerCase();
      const cleanEnglish = raw
        .replace(/\s*\(([^)]+)\)/g, (m, inner) =>
          inner.trim().toLowerCase() === basePart ? '' : m
        )
        .replace(/\s+/g, ' ')
        .trim();

      const lower = cleanEnglish.toLowerCase();
      if (!lower || seenNormalized.has(lower)) return;
      seenNormalized.add(lower);

      let hindi = '';
      let category = 'Other Crops & Commodities (अन्य फसलें)';

      for (const [kw, [hi, cat]] of Object.entries(CROP_HINDI_MAP)) {
        if (lower.includes(kw)) {
          hindi = hi;
          category = cat;
          break;
        }
      }

      const displayName = hindi && !cleanEnglish.includes(hindi) ? `${cleanEnglish} (${hindi})` : cleanEnglish;
      const item = {
        id: lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        english: cleanEnglish,
        name: displayName,
        hindi: hindi || cleanEnglish,
        category,
      };
      flatCrops.push(item);
      if (!grouped.has(category)) grouped.set(category, []);
      grouped.get(category).push(item);
    });

  const categories = Array.from(grouped.entries()).map(([category, crops]) => ({
    category,
    crops,
  }));

  const payload = {
    success: true,
    total: flatCrops.length,
    source,
    categories,
    crops: flatCrops,
  };

  if (flatCrops.length > 0) {
    const ttlMs = addedFromGov > 0 ? 6 * 60 * 60 * 1000 : 60 * 1000;
    liveCropsCache = { data: payload, expiresAt: Date.now() + ttlMs };
  }

  return res.status(200).json(payload);
});
