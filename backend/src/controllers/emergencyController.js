const axios = require('axios');
const EmergencyContact = require('../models/EmergencyContact');
const { buildSearchQuery } = require('../utils/searchBuilder');
const { paginateQuery } = require('../utils/paginate');
const asyncHandler = require('../utils/asyncHandler');

const nearbyCache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
};

const AMENITY_TO_CATEGORY = {
  police: { category: 'Police', fallbackNumber: '112' },
  hospital: { category: 'Hospital', fallbackNumber: '108' },
  clinic: { category: 'Hospital', fallbackNumber: '108' },
  doctors: { category: 'Hospital', fallbackNumber: '108' },
  fire_station: { category: 'Fire', fallbackNumber: '101' },
  pharmacy: { category: 'Ambulance', fallbackNumber: '108' }
};

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

const queryOverpassWithFallback = async (overpassQuery) => {
  for (const url of OVERPASS_ENDPOINTS) {
    try {
      const res = await axios.post(url, `data=${encodeURIComponent(overpassQuery)}`, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'GramSathi-EmergencyDirectory/1.0'
        },
        timeout: 9000
      });
      if (Array.isArray(res.data?.elements)) {
        return res.data.elements;
      }
    } catch (err) {
      console.warn(`Overpass mirror ${url} failed:`, err.message);
    }
  }
  return [];
};

exports.getNearbyEmergency = asyncHandler(async (req, res) => {
  const query = String(req.query.query || req.query.village || '').trim();
  const category = String(req.query.category || 'All').trim();

  if (!query || query.length < 2) {
    return res.status(200).json({ location: null, data: [] });
  }

  const cacheKey = `${query.toLowerCase()}|${category.toLowerCase()}`;
  const cached = nearbyCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.status(200).json(cached.payload);
  }

  // 1. Geocode any Indian village / town / district via Nominatim
  let lat = null;
  let lon = null;
  let resolvedName = query;
  let districtHint = query;
  try {
    const geoRes = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: { q: `${query}, India`, format: 'json', addressdetails: 1, limit: 1, countrycodes: 'in' },
      headers: { 'User-Agent': 'GramSathi-EmergencyDirectory/1.0' },
      timeout: 7000
    });
    const best = geoRes.data?.[0];
    if (best) {
      lat = parseFloat(best.lat);
      lon = parseFloat(best.lon);
      resolvedName = best.display_name?.split(',').slice(0, 3).join(', ') || query;
      districtHint = best.address?.state_district || best.address?.county || best.address?.city || query;
    }
  } catch (err) {
    console.warn('Emergency geocode failed:', err.message);
  }

  if (lat === null || lon === null) {
    return res.status(200).json({ location: null, data: [], message: 'Location not found on map' });
  }

  // 2. Fetch real nearby Police, Hospitals, CHC, Clinics, Doctors, Pharmacy & Fire Stations (30 km for rural India)
  const radius = 30000;
  let amenityRegex = 'police|hospital|clinic|doctors|fire_station|pharmacy';
  if (category === 'Police') amenityRegex = 'police';
  else if (category === 'Hospital' || category === 'Ambulance') amenityRegex = 'hospital|clinic|doctors|pharmacy';
  else if (category === 'Fire') amenityRegex = 'fire_station';

  const overpassQuery = `[out:json][timeout:10];(node["amenity"~"${amenityRegex}"](around:${radius},${lat},${lon});way["amenity"~"${amenityRegex}"](around:${radius},${lat},${lon});node["healthcare"~"hospital|clinic|doctor|centre"](around:${radius},${lat},${lon}););out center 40;`;

  let results = [];
  const seen = new Set();

  const elements = await queryOverpassWithFallback(overpassQuery);
  for (const el of elements) {
    const tags = el.tags || {};
    const amenity = tags.amenity || (tags.healthcare ? 'hospital' : 'other');
    const name = tags.name || tags['name:en'] || tags['name:hi'] || (tags.amenity === 'police' ? 'Police Station' : null);
    if (!name) continue;
    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (elLat === undefined || elLon === undefined) continue;

    const dedupKey = `${name.toLowerCase()}|${amenity}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const meta = AMENITY_TO_CATEGORY[amenity] || { category: 'Other', fallbackNumber: '112' };
    const phone = tags.phone || tags['contact:phone'] || tags['phone:mobile'] || meta.fallbackNumber;
    const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city'] || tags['addr:district']].filter(Boolean);

    results.push({
      _id: `osm_${el.type}_${el.id}`,
      name,
      category: meta.category,
      number: phone,
      isDirectPhone: Boolean(tags.phone || tags['contact:phone'] || tags['phone:mobile']),
      village: resolvedName,
      address: addressParts.join(', ') || resolvedName,
      distanceKm: haversineKm(lat, lon, elLat, elLon),
      mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${elLat},${elLon}`,
      source: 'openstreetmap'
    });
  }

  // 3. Fallback: Nominatim POI search for district hospitals & police stations if Overpass returned < 3 items
  if (results.length < 3) {
    const poiQueries =
      category === 'Police'
        ? [`police station ${districtHint} India`]
        : category === 'Hospital' || category === 'Ambulance'
        ? [`hospital ${districtHint} India`]
        : [`hospital ${districtHint} India`, `police station ${districtHint} India`];

    for (const pq of poiQueries) {
      try {
        const poiRes = await axios.get('https://nominatim.openstreetmap.org/search', {
          params: { q: pq, format: 'json', limit: 6, countrycodes: 'in' },
          headers: { 'User-Agent': 'GramSathi-EmergencyDirectory/1.0' },
          timeout: 6000
        });
        for (const p of poiRes.data || []) {
          const pName = p.display_name?.split(',')[0]?.trim();
          if (!pName) continue;
          const isPolice = pq.startsWith('police');
          const catName = isPolice ? 'Police' : 'Hospital';
          const dedupKey = `${pName.toLowerCase()}|${catName.toLowerCase()}`;
          if (seen.has(dedupKey)) continue;
          seen.add(dedupKey);
          const pLat = parseFloat(p.lat);
          const pLon = parseFloat(p.lon);
          results.push({
            _id: `nom_${p.place_id}`,
            name: pName,
            category: catName,
            number: isPolice ? '112' : '108',
            isDirectPhone: false,
            village: resolvedName,
            address: p.display_name?.split(',').slice(1, 4).join(', ').trim() || districtHint,
            distanceKm: haversineKm(lat, lon, pLat, pLon),
            mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLon}`,
            source: 'nominatim'
          });
        }
      } catch (err) {
        console.warn('Nominatim POI fallback failed:', err.message);
      }
    }
  }

  results.sort((a, b) => a.distanceKm - b.distanceKm);
  results = results.slice(0, 18);

  const payload = { location: { name: resolvedName, lat, lon }, data: results };
  if (results.length > 0) {
    nearbyCache.set(cacheKey, { ts: Date.now(), payload });
  }
  res.status(200).json(payload);
});

exports.createContact = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') return res.status(403).json({ message: 'Admin only' });
  const contact = new EmergencyContact(req.body);
  await contact.save();
  res.status(201).json(contact);
});

exports.getContacts = asyncHandler(async (req, res) => {
  const { category, village } = req.query;
  const { mongoQuery, pagination } = buildSearchQuery(req.query, null, 'active');
  
  if (category && category !== 'All') mongoQuery.category = category;
  
  const result = await paginateQuery(EmergencyContact, mongoQuery, pagination, { sort: { category: 1, name: 1 } });
  res.status(200).json(result);
});

exports.updateContact = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') return res.status(403).json({ message: 'Admin only' });
  const contact = await EmergencyContact.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!contact) return res.status(404).json({ message: 'Not found' });
  res.status(200).json(contact);
});

exports.deleteContact = asyncHandler(async (req, res) => {
  if (req.userData.role !== 'admin' && req.userData.role !== 'super_admin') return res.status(403).json({ message: 'Admin only' });
  const contact = await EmergencyContact.findByIdAndDelete(req.params.id);
  if (!contact) return res.status(404).json({ message: 'Not found' });
  res.status(200).json({ message: 'Deleted' });
});
