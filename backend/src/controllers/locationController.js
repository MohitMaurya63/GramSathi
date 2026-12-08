const locationHierarchy = require('../config/locations.json');
const SystemConfig = require('../models/SystemConfig');
const Tractor = require('../models/Tractor');
const JCB = require('../models/JCB');
const Labour = require('../models/Labour');
const Electrician = require('../models/Electrician');
const Plumber = require('../models/Plumber');
const asyncHandler = require('../utils/asyncHandler');

// In-memory caches for fast repeated dropdown lookups (TTL 12 hours)
const CACHE_TTL = 12 * 60 * 60 * 1000;
let statesCache = { data: null, ts: 0 };
const districtsCache = new Map(); // state -> { data, ts }
const postOfficeCache = new Map(); // district -> { blocks, villagesByBlock, allVillages, ts }

// Helper: Levenshtein edit distance for merging India Post spelling typos (e.g. Tarabganjj -> Tarabganj)
function editDistance(a, b) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

// Helper: Fetch live India Post + data.gov.in Directory for a district/town
async function fetchDistrictPostOffices(district, state = '') {
  const cleanDistrict = district.trim();
  const cleanState = (state || '').trim();
  const key = `${cleanDistrict.toLowerCase()}|${cleanState.toLowerCase()}`;
  const cached = postOfficeCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached;
  }

  const queryPostOffice = async (url) => {
    try {
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) && json[0]?.Status === 'Success' && Array.isArray(json[0].PostOffice)
        ? json[0].PostOffice
        : [];
    } catch {
      return [];
    }
  };

  let offices = [];
  let uniquePins = [];
  let resolvedDistrictName = cleanDistrict;

  // 1. Primary: Official data.gov.in All-India Pincode Directory (1.55 Lakh+ offices, exact district filter)
  const dataGovKey = process.env.DATA_GOV_IN_API_KEY;
  if (dataGovKey) {
    try {
      const params = new URLSearchParams({
        'api-key': dataGovKey,
        format: 'json',
        limit: '500',
        'filters[district]': cleanDistrict.toUpperCase(),
      });
      if (cleanState) params.set('filters[statename]', cleanState.toUpperCase());
      const dgRes = await fetch(`https://api.data.gov.in/resource/5c2f62fe-5afa-4119-a499-fec9d604d5bd?${params.toString()}`);
      if (dgRes.ok) {
        const dgJson = await dgRes.json();
        const recs = dgJson?.records || [];
        if (recs.length > 0) {
          uniquePins = [...new Set(recs.map((r) => String(r.pincode || '').trim()).filter((p) => /^\d{6}$/.test(p)))];
          offices = recs.map((r) => ({
            Name: (r.officename || '').replace(/\s+(BO|SO|HO)$/i, '').trim(),
            Block: '',
            Division: (r.divisionname || '').replace(/\s+Division$/i, '').trim(),
            District: r.district || cleanDistrict,
            State: r.statename || cleanState,
            Pincode: r.pincode,
          }));
        }
      }
    } catch (e) {
      console.error('[LocationController] data.gov.in pincode dir error:', e.message);
    }
  }

  // 2. Fallback: India Post direct postoffice search
  if (offices.length === 0) {
    offices = await queryPostOffice(`https://api.postalpincode.in/postoffice/${encodeURIComponent(cleanDistrict)}`);
    if (offices.length > 0) {
      const exactDistrict = offices.filter((po) => {
        const distMatch = (po.District || '').trim().toLowerCase() === cleanDistrict.toLowerCase();
        const stateMatch = !cleanState || (po.State || '').trim().toLowerCase() === cleanState.toLowerCase();
        return distMatch && stateMatch;
      });
      if (exactDistrict.length > 0) offices = exactDistrict;
      else if (cleanState) offices = offices.filter((po) => (po.State || '').trim().toLowerCase() === cleanState.toLowerCase());
    }
  }

  // 3. Fallback for towns/tehsils (e.g., Chhachhrauli -> Yamunanagar / 135103) via Nominatim
  if (offices.length === 0) {
    try {
      const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent([cleanDistrict, cleanState, 'India'].filter(Boolean).join(', '))}&format=json&addressdetails=1&limit=1`;
      const geoRes = await fetch(geoUrl, { headers: { 'User-Agent': 'GramSathi-India/1.0' } });
      if (geoRes.ok) {
        const geoJson = await geoRes.json();
        const addr = geoJson?.[0]?.address || {};
        const postcode = (addr.postcode || '').replace(/\D/g, '');
        const parentDistrict = (addr.state_district || addr.county || '').replace(/\s*District$/i, '').trim();
        if (parentDistrict) resolvedDistrictName = parentDistrict;

        if (postcode.length === 6) {
          offices = await queryPostOffice(`https://api.postalpincode.in/pincode/${postcode}`);
        }
        if (offices.length === 0 && parentDistrict) {
          const parentOffices = await queryPostOffice(`https://api.postalpincode.in/postoffice/${encodeURIComponent(parentDistrict)}`);
          offices = parentOffices.filter((po) => {
            const distMatch = (po.District || '').trim().toLowerCase() === parentDistrict.toLowerCase();
            const stateMatch = !cleanState || (po.State || '').trim().toLowerCase() === cleanState.toLowerCase();
            return distMatch && stateMatch;
          });
        }
      }
    } catch (e) {
      console.error('[LocationController] Nominatim fallback error:', e.message);
    }
  }

  // 4. Enrich ALL unique Pincodes in this district (up to 40) to get real official Blocks + all Villages
  if (uniquePins.length === 0) {
    uniquePins = [...new Set(offices.map((po) => po.Pincode).filter((p) => p && /^\d{6}$/.test(p)))];
  }
  if (uniquePins.length > 0) {
    const pinsToQuery = uniquePins.slice(0, 40);
    const pinResults = await Promise.all(
      pinsToQuery.map((pin) => queryPostOffice(`https://api.postalpincode.in/pincode/${pin}`))
    );
    const enriched = pinResults.flat().filter((po) => {
      const d = (po.District || '').trim().toLowerCase();
      const s = (po.State || '').trim().toLowerCase();
      const distOk = d === resolvedDistrictName.toLowerCase() || d === cleanDistrict.toLowerCase();
      const stateOk = !cleanState || s === cleanState.toLowerCase();
      return distOk && stateOk;
    });
    if (enriched.length > 0) {
      offices = enriched;
    }
  }

  // 5. Fuzzy-deduplicate Block typos (keep the most frequent canonical spelling)
  const rawBlockCounts = new Map();
  offices.forEach((po) => {
    const raw = (po.Block && po.Block !== 'NA' ? po.Block : (po.Taluk && po.Taluk !== 'NA' ? po.Taluk : po.Division || 'Main Block')).trim();
    if (raw) rawBlockCounts.set(raw, (rawBlockCounts.get(raw) || 0) + 1);
  });

  const sortedByFreq = [...rawBlockCounts.entries()].sort((a, b) => b[1] - a[1]);
  const canonicalMap = new Map();
  const canonicalList = [];

  for (const [rawName] of sortedByFreq) {
    const norm = rawName.toLowerCase().replace(/\s+/g, '');
    const match = canonicalList.find((c) => {
      const cNorm = c.toLowerCase().replace(/\s+/g, '');
      return cNorm === norm || (norm.length >= 6 && cNorm.length >= 6 && editDistance(norm, cNorm) <= 2);
    });
    if (match) {
      canonicalMap.set(rawName, match);
    } else {
      canonicalList.push(rawName);
      canonicalMap.set(rawName, rawName);
    }
  }

  const blocksSet = new Set();
  const villagesByBlock = {};
  const allVillagesSet = new Set();

  offices.forEach((po) => {
    const raw = (po.Block && po.Block !== 'NA' ? po.Block : (po.Taluk && po.Taluk !== 'NA' ? po.Taluk : po.Division || 'Main Block')).trim();
    const blockName = canonicalMap.get(raw) || raw || 'Main Block';
    const villageName = (po.Name || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+(BO|SO|HO)$/i, '').trim();
    if (blockName) blocksSet.add(blockName);
    if (villageName) {
      allVillagesSet.add(villageName);
      if (!villagesByBlock[blockName]) villagesByBlock[blockName] = new Set();
      villagesByBlock[blockName].add(villageName);
    }
  });

  const blocks = Array.from(blocksSet).sort((a, b) => a.localeCompare(b));
  const serializedByBlock = {};
  Object.keys(villagesByBlock).forEach((b) => {
    serializedByBlock[b] = Array.from(villagesByBlock[b]).sort((a, b2) => a.localeCompare(b2));
  });
  const allVillages = Array.from(allVillagesSet).sort((a, b) => a.localeCompare(b));

  const entry = { blocks, villagesByBlock: serializedByBlock, allVillages, ts: Date.now() };
  if (blocks.length > 0 || allVillages.length > 0) {
    postOfficeCache.set(key, entry);
  }
  return entry;
}

// GET /api/locations/states — Live all Indian States & UTs (with SystemConfig + local JSON fallback, never 500)
exports.getStates = asyncHandler(async (req, res) => {
  if (statesCache.data && Date.now() - statesCache.ts < CACHE_TTL) {
    return res.status(200).json({ data: statesCache.data });
  }

  let states = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch('https://countriesnow.space/api/v0.1/countries/states', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ country: 'India' }),
    });
    clearTimeout(timer);
    if (response.ok) {
      const json = await response.json();
      states = (json?.data?.states || [])
        .map((s) => s.name)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
    }
  } catch { }

  if (states.length === 0) {
    try {
      const cfg = await SystemConfig.findOne({ key: 'lgd_states' }).lean();
      if (Array.isArray(cfg?.value) && cfg.value.length > 0) states = cfg.value;
    } catch { }
  }

  if (states.length === 0) {
    states = Object.keys(locationHierarchy || {}).sort((a, b) => a.localeCompare(b));
  } else {
    SystemConfig.findOneAndUpdate({ key: 'lgd_states' }, { $set: { value: states } }, { upsert: true }).catch(() => { });
  }

  statesCache = { data: states, ts: Date.now() };
  res.status(200).json({ data: states });
});

// GET /api/locations/districts?state=Uttar Pradesh — Live Districts (countriesnow + SystemConfig + Gemini/local fallback, never 500)
exports.getDistricts = asyncHandler(async (req, res) => {
  const state = (req.query.state || '').trim();
  if (!state) return res.status(200).json({ data: [] });

  const key = state.toLowerCase();
  const cached = districtsCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return res.status(200).json({ data: cached.data });
  }

  let districts = [];
  const cfgKey = `lgd_districts:${key}`;

  // 1. Check MongoDB SystemConfig cache first
  try {
    const cfg = await SystemConfig.findOne({ key: cfgKey }).lean();
    if (Array.isArray(cfg?.value) && cfg.value.length > 0) {
      districts = cfg.value;
    }
  } catch { }

  // 2. Try external countriesnow.space API (5s timeout)
  if (districts.length === 0) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const response = await fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ country: 'India', state }),
      });
      clearTimeout(timer);
      if (response.ok) {
        const json = await response.json();
        if (Array.isArray(json?.data) && json.data.length > 0) {
          districts = [...new Set(json.data.map((d) => String(d).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        }
      }
    } catch { }
  }

  // 3. Gemini official Indian Districts fallback if countriesnow.space fails
  if (districts.length === 0 && process.env.GEMINI_API_KEY) {
    const models = [
      process.env.GEMINI_MODEL,
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
    ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const resG = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: `Return ONLY a JSON array of all official districts in "${state}", India (e.g. ["Agra", "Lucknow", ...]).` }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
            }),
          }
        );
        clearTimeout(timer);
        if (!resG.ok) continue;
        const gJson = await resG.json();
        const txt = gJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const m = txt.match(/\[[\s\S]*\]/);
        if (m) {
          const arr = JSON.parse(m[0]);
          if (Array.isArray(arr) && arr.length > 0) {
            districts = [...new Set(arr.map((d) => String(d).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
            break;
          }
        }
      } catch { }
    }
  }

  // 4. Local hierarchy fallback
  if (districts.length === 0 && locationHierarchy?.[state]) {
    districts = Object.keys(locationHierarchy[state]).sort((a, b) => a.localeCompare(b));
  }

  if (districts.length > 0) {
    districtsCache.set(key, { data: districts, ts: Date.now() });
    SystemConfig.findOneAndUpdate({ key: cfgKey }, { $set: { value: districts } }, { upsert: true }).catch(() => { });
  }

  res.status(200).json({ data: districts });
});

// Helper: Fetch official Community Development Blocks (CD Blocks) via MongoDB SystemConfig + Gemini LGD lookup
async function fetchOfficialDistrictBlocks(district, state = '') {
  const cleanD = (district || '').trim();
  const cleanS = (state || '').trim();
  if (!cleanD) return [];

  const cacheKey = `lgd_blocks:${cleanS.toLowerCase()}:${cleanD.toLowerCase()}`;
  try {
    const existing = await SystemConfig.findOne({ key: cacheKey }).lean();
    if (Array.isArray(existing?.value) && existing.value.length > 0) {
      return existing.value;
    }
  } catch { }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return [];

  const prompt = `List ALL official Community Development Blocks (CD Blocks / Vikas Khand) currently inside "${cleanD}" district${cleanS ? `, "${cleanS}"` : ''}, India according to the Local Government Directory (LGD) / Census of India.
Rules:
1. Include EVERY official development block of ${cleanD} district.
2. Do NOT include blocks/tehsils that belong to neighboring or carved-out separate districts (for example, do not list Balrampur or Tulsipur under Gonda).
3. Return ONLY a JSON array of clean English block names (e.g. ["Belsar", "Chhapia", ...]). No markdown, no explanations.`;

  const models = [
    process.env.GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-flash-lite-latest',
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
          }),
        }
      );
      clearTimeout(timer);
      if (!res.ok) continue;

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const arrMatch = rawText.match(/\[[\s\S]*\]/);
      if (!arrMatch) continue;

      const parsed = JSON.parse(arrMatch[0]);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleanBlocks = Array.from(
          new Set(
            parsed
              .map((b) => String(b || '').replace(/\s+(Block|CD Block|Vikas Khand)$/i, '').trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b));

        if (cleanBlocks.length > 0) {
          await SystemConfig.findOneAndUpdate(
            { key: cacheKey },
            { $set: { value: cleanBlocks } },
            { upsert: true }
          ).catch(() => { });
          return cleanBlocks;
        }
      }
    } catch { }
  }
  return [];
}

// GET /api/locations/blocks?district=Gonda&state=Uttar Pradesh — Official CD Blocks with India Post fallback
exports.getBlocks = asyncHandler(async (req, res) => {
  const district = (req.query.district || '').trim();
  const state = (req.query.state || '').trim();
  if (!district) return res.status(200).json({ data: [] });

  let blocks = await fetchOfficialDistrictBlocks(district, state);
  if (blocks.length === 0) {
    const poData = await fetchDistrictPostOffices(district, state);
    blocks = poData.blocks || [];
  }
  res.status(200).json({ data: blocks });
});

// Helper: Fetch from VoiceOfVillage Open Data API (free tier: 60 req/hr without key, 5000/day with VOV_API_KEY)
async function vovFetch(apiPath) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const headers = { Accept: 'application/json' };
    if (process.env.VOV_API_KEY) {
      headers.Authorization = `Bearer ${process.env.VOV_API_KEY}`;
    }
    const res = await fetch(`https://www.voiceofvillage.com/api/v1${apiPath}`, { headers, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchVovDistrictMandals(district, state = '') {
  const cleanD = (district || '').trim();
  const cleanS = (state || '').trim();
  if (!cleanD || !cleanS) return [];

  const cacheKey = `vov_mandals_v1:${cleanS.toLowerCase()}:${cleanD.toLowerCase()}`;
  try {
    const existing = await SystemConfig.findOne({ key: cacheKey }).lean();
    if (Array.isArray(existing?.value) && existing.value.length > 0) return existing.value;
  } catch { }

  const stateSlug = cleanS.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dRes = await vovFetch(`/states/${encodeURIComponent(stateSlug)}/districts?limit=100`);
  const dList = Array.isArray(dRes?.data) ? dRes.data : [];
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const matched = dList.find((d) => norm(d.name_en) === norm(cleanD))
    || dList.find((d) => norm(d.name_en).includes(norm(cleanD)) || norm(cleanD).includes(norm(d.name_en)));
  if (!matched?.id) return [];

  const mRes = await vovFetch(`/districts/${matched.id}/mandals`);
  const mandals = (Array.isArray(mRes?.data) ? mRes.data : []).map((m) => ({ id: m.id, name: m.name_en }));
  if (mandals.length > 0) {
    await SystemConfig.findOneAndUpdate({ key: cacheKey }, { $set: { value: mandals } }, { upsert: true }).catch(() => { });
  }
  return mandals;
}

async function fetchVovMandalVillages(mandalId) {
  if (!mandalId) return [];
  const cacheKey = `vov_mandal_villages_v1:${mandalId}`;
  try {
    const existing = await SystemConfig.findOne({ key: cacheKey }).lean();
    if (Array.isArray(existing?.value) && existing.value.length > 0) return existing.value;
  } catch { }

  const first = await vovFetch(`/mandals/${mandalId}/villages?limit=100&page=1`);
  if (!first?.data) return [];
  const totalPages = Math.min(Number(first.pages || 1), 15);
  const allRows = [...first.data];

  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => vovFetch(`/mandals/${mandalId}/villages?limit=100&page=${i + 2}`))
    );
    rest.forEach((r) => {
      if (Array.isArray(r?.data)) allRows.push(...r.data);
    });
  }

  const names = new Set();
  allRows.forEach((v) => {
    const en = (v?.name?.en || v?.name_en || '').trim();
    const gp = (v?.gram_panchayat?.name || '').trim();
    if (en) names.add(en);
    if (gp) names.add(gp);
  });

  const sorted = Array.from(names).sort((a, b) => a.localeCompare(b));
  if (sorted.length > 0) {
    await SystemConfig.findOneAndUpdate({ key: cacheKey }, { $set: { value: sorted } }, { upsert: true }).catch(() => { });
  }
  return sorted;
}

async function resolveMandalsForBlock(district, state, block, mandals) {
  if (!mandals.length) return [];
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanB = norm(block);
  const direct = mandals.filter((m) => norm(m.name) === cleanB || norm(m.name).includes(cleanB) || cleanB.includes(norm(m.name)));
  if (direct.length > 0) return direct;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return mandals;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const prompt = `In "${district}" district${state ? `, "${state}"` : ''}, India, which Tehsil/Sub-district from [${mandals.map(m => `"${m.name}"`).join(', ')}] does the Development Block "${block}" fall under? Return ONLY a JSON array of matching Tehsil names from the list (e.g. ["${mandals[0].name}"]).`;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }),
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const arr = JSON.parse((raw.match(/\[[\s\S]*\]/) || ['[]'])[0]);
      const matched = mandals.filter((m) => arr.some((x) => norm(x) === norm(m.name)));
      if (matched.length > 0) return matched;
    }
  } catch { }
  return [];
}

// Helper: Fetch official Gram Panchayats / Villages for a specific Block via VoiceOfVillage (Census 2011/LGD) + India Post + Gemini
async function fetchOfficialBlockVillages(district, state = '', block = '') {
  const cleanD = (district || '').trim();
  const cleanS = (state || '').trim();
  const cleanB = (block || '').trim();
  if (!cleanD || !cleanB) return [];

  const cacheKey = `lgd_villages_v3:${cleanS.toLowerCase()}:${cleanD.toLowerCase()}:${cleanB.toLowerCase()}`;
  try {
    const existing = await SystemConfig.findOne({ key: cacheKey }).lean();
    if (Array.isArray(existing?.value) && existing.value.length > 0) {
      return existing.value;
    }
  } catch { }

  const villageSet = new Set();

  // 0. VoiceOfVillage official Census 2011 / LGD villages for the Block's Tehsil(s)
  try {
    const mandals = await fetchVovDistrictMandals(cleanD, cleanS);
    const targetMandals = await resolveMandalsForBlock(cleanD, cleanS, cleanB, mandals);
    const mandalVillageLists = await Promise.all(targetMandals.map((m) => fetchVovMandalVillages(m.id)));
    mandalVillageLists.forEach((list) => list.forEach((v) => villageSet.add(v)));
  } catch { }

  // 1. India Post search by block name (filtered strictly by district/state)
  try {
    const poRes = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(cleanB)}`);
    if (poRes.ok) {
      const poJson = await poRes.json();
      const offices = Array.isArray(poJson) && poJson[0]?.Status === 'Success' ? (poJson[0].PostOffice || []) : [];
      offices.forEach((po) => {
        const dOk = (po.District || '').trim().toLowerCase() === cleanD.toLowerCase();
        const sOk = !cleanS || (po.State || '').trim().toLowerCase() === cleanS.toLowerCase();
        if (dOk && sOk && po.Name) {
          villageSet.add(po.Name.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+(BO|SO|HO)$/i, '').trim());
        }
      });
    }
  } catch { }

  // 2. Gemini LGD Gram Panchayats & Villages for this exact Block (comprehensive list)
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const prompt = `List ALL official Gram Panchayats and Revenue Villages (as complete a list as possible, typically 60 to 250+) located specifically inside "${cleanB}" Development Block of "${cleanD}" district${cleanS ? `, "${cleanS}"` : ''}, India (LGD / Census of India).
Rules:
1. Include EVERY Gram Panchayat and revenue village that belongs to "${cleanB}" block—do NOT truncate to 25-40 items.
2. Return ONLY a valid JSON array of clean English village/Gram Panchayat names (e.g. ["Adampur", "Aihar", ...]). No markdown or explanations.`;

    const models = [
      process.env.GEMINI_MODEL,
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-flash-latest',
      'gemini-flash-lite-latest',
    ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

    for (const model of models) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 8192 },
            }),
          }
        );
        clearTimeout(timer);
        if (!res.ok) continue;

        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const arrMatch = rawText.match(/\[[\s\S]*\]/);
        if (!arrMatch) continue;
        const parsed = JSON.parse(arrMatch[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          parsed.forEach((v) => {
            const name = String(v || '').trim();
            if (name) villageSet.add(name);
          });
          break;
        }
      } catch { }
    }
  }

  const cleanVillages = Array.from(villageSet).sort((a, b) => a.localeCompare(b));
  if (cleanVillages.length > 0) {
    await SystemConfig.findOneAndUpdate(
      { key: cacheKey },
      { $set: { value: cleanVillages } },
      { upsert: true }
    ).catch(() => { });
  }
  return cleanVillages;
}

// GET /api/locations/villages?district=Gonda&state=Uttar Pradesh&block=... — Block-specific Villages + District fallback
exports.getVillages = asyncHandler(async (req, res) => {
  const district = (req.query.district || '').trim();
  const state = (req.query.state || '').trim();
  const block = (req.query.block || '').trim();
  if (!district) return res.status(200).json({ data: [] });

  if (block && block.toLowerCase() !== 'all blocks') {
    const blockVillages = await fetchOfficialBlockVillages(district, state, block);
    if (blockVillages.length > 0) {
      return res.status(200).json({ data: blockVillages });
    }
  }

  const { villagesByBlock, allVillages } = await fetchDistrictPostOffices(district, state);
  let villages = block && villagesByBlock[block] ? villagesByBlock[block] : allVillages;

  if (!villages || villages.length === 0) {
    try {
      const User = require('../models/User');
      const dbVillages = await User.distinct('village', {
        district: new RegExp(`^${district}$`, 'i'),
        village: { $nin: [null, ''] }
      });
      villages = dbVillages.filter(Boolean).sort();
    } catch {}
  }

  res.status(200).json({ data: villages || [] });
});

// GET /api/locations/hierarchy (backward-compatible)
exports.getHierarchy = asyncHandler(async (req, res) => {
  res.status(200).json(locationHierarchy);
});

// GET /api/locations/search?query=... — Live India Post + VoiceOfVillage search across India
exports.searchLocations = asyncHandler(async (req, res) => {
  const query = req.query.query ? req.query.query.trim() : '';
  if (!query || query.length < 2) {
    return res.status(200).json([]);
  }

  const results = [];
  const seen = new Set();

  const [poResult, vovResult] = await Promise.allSettled([
    fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(query)}`).then((r) => (r.ok ? r.json() : null)),
    vovFetch(`/villages?q=${encodeURIComponent(query)}&limit=15`),
  ]);

  if (vovResult.status === 'fulfilled' && Array.isArray(vovResult.value?.data)) {
    vovResult.value.data.forEach((v) => {
      const name = (v?.name?.en || '').trim();
      const sub = (v?.hierarchy?.subdistrict?.name || '').trim();
      const dist = (v?.hierarchy?.district?.name || '').trim();
      const st = (v?.hierarchy?.state?.name || '').trim();
      if (!name || !dist) return;
      const key = `${name.toLowerCase()}|${dist.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          village: name,
          block: sub || 'Main Block',
          district: dist,
          state: st,
          pincode: v.pincode || '',
          fullPath: `${name}, ${sub ? `${sub}, ` : ''}${dist}, ${st}`,
        });
      }
    });
  }

  if (poResult.status === 'fulfilled' && Array.isArray(poResult.value) && poResult.value[0]?.Status === 'Success') {
    const offices = Array.isArray(poResult.value[0].PostOffice) ? poResult.value[0].PostOffice : [];
    offices.slice(0, 12).forEach((po) => {
      const block = po.Block && po.Block !== 'NA' ? po.Block : (po.Taluk || po.Division || 'Main Block');
      const key = `${(po.Name || '').toLowerCase()}|${(po.District || '').toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          village: po.Name,
          block,
          district: po.District,
          state: po.State,
          pincode: po.Pincode,
          fullPath: `${po.Name}, ${block}, ${po.District}, ${po.State}`,
        });
      }
    });
  }

  res.status(200).json(results.slice(0, 20));
});

// GET /api/locations/availability — Live aggregated service counts by village from MongoDB
exports.getAvailability = asyncHandler(async (req, res) => {
  const [tractors, jcbs, labours, electricians, plumbers] = await Promise.all([
    Tractor.find({ status: 'approved', isAvailable: true }),
    JCB.find({ status: 'approved', isAvailable: true }),
    Labour.find({ status: 'approved', isAvailable: true }),
    Electrician.find({ status: 'approved', isAvailable: true }),
    Plumber.find({ status: 'approved', isAvailable: true }),
  ]);

  const map = new Map();

  const addDoc = (serviceName, doc) => {
    if (!doc.village) return;
    const key = `${(doc.village || '').trim().toLowerCase()}|${(doc.district || '').trim().toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, {
        village: doc.village.trim(),
        block: (doc.block || '').trim(),
        district: (doc.district || '').trim(),
        state: (doc.state || '').trim(),
        services: { Tractor: 0, JCB: 0, Labour: 0, Electrician: 0, Plumber: 0 },
        totalCount: 0,
      });
    }
    const entry = map.get(key);
    entry.services[serviceName]++;
    entry.totalCount++;
  };

  tractors.forEach((doc) => addDoc('Tractor', doc));
  jcbs.forEach((doc) => addDoc('JCB', doc));
  labours.forEach((doc) => addDoc('Labour', doc));
  electricians.forEach((doc) => addDoc('Electrician', doc));
  plumbers.forEach((doc) => addDoc('Plumber', doc));

  const results = Array.from(map.values()).sort((a, b) => b.totalCount - a.totalCount);
  res.status(200).json(results);
});
