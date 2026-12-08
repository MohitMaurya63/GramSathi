/**
 * Manual one-time script to fetch supported cities from IndianAPI Fuel Price API
 * and save them to backend/src/data/upSupportedCities.json.
 * DO NOT call /cities at runtime (quota limit: 100 requests total).
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const UP_DISTRICT_CANDIDATES = new Set([
  'agra', 'aligarh', 'ambedkar nagar', 'amethi', 'amroha', 'auraiya', 'ayodhya', 'faizabad',
  'azamgarh', 'baghpat', 'bahraich', 'ballia', 'balrampur', 'banda', 'barabanki', 'bareilly',
  'basti', 'bhadohi', 'bijnor', 'budaun', 'bulandshahr', 'chandauli', 'chitrakoot', 'deoria',
  'etah', 'etawah', 'farrukhabad', 'fatehpur', 'firozabad', 'gautam buddha nagar', 'noida',
  'greater noida', 'ghaziabad', 'ghazipur', 'gonda', 'gorakhpur', 'hamirpur', 'hapur', 'hardoi',
  'hathras', 'jalaun', 'jaunpur', 'jhansi', 'kannauj', 'kanpur', 'kanpur dehat', 'kanpur nagar',
  'kasganj', 'kaushambi', 'kheri', 'lakhimpur kheri', 'kushinagar', 'lalitpur', 'lucknow',
  'maharajganj', 'mahoba', 'mainpuri', 'mathura', 'mau', 'meerut', 'mirzapur', 'moradabad',
  'muzaffarnagar', 'pilibhit', 'pratapgarh', 'prayagraj', 'allahabad', 'rae bareli', 'raebareli',
  'rampur', 'saharanpur', 'sambhal', 'sant kabir nagar', 'shahjahanpur', 'shamli', 'shravasti',
  'siddharthnagar', 'sitapur', 'sonbhadra', 'sultanpur', 'unnao', 'varanasi'
]);

(async () => {
  const apiKey = process.env.INDIAN_API_KEY;
  if (!apiKey) {
    console.error('Missing INDIAN_API_KEY in backend/.env');
    process.exit(1);
  }

  const res = await fetch('https://fuel.indianapi.in/cities', {
    headers: { 'X-Api-Key': apiKey, Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });

  const text = await res.text();
  if (!res.ok) {
    console.error(`HTTP ${res.status}:`, text.slice(0, 300));
    process.exit(1);
  }

  const parsed = JSON.parse(text);
  const allCities = Array.isArray(parsed)
    ? parsed.map((c) => (typeof c === 'string' ? c : (c?.city || c?.name || ''))).filter(Boolean)
    : Array.isArray(parsed?.cities)
      ? parsed.cities.map((c) => (typeof c === 'string' ? c : (c?.city || c?.name || ''))).filter(Boolean)
      : [];

  const upCities = allCities.filter((c) => UP_DISTRICT_CANDIDATES.has(String(c).trim().toLowerCase()));

  const outDir = path.resolve(__dirname, '../src/data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'upSupportedCities.json');
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        fetchedAt: new Date().toISOString(),
        totalApiCities: allCities.length,
        upCities,
        allCitiesSample: allCities.slice(0, 15),
      },
      null,
      2
    )
  );
  console.log(`Saved ${upCities.length} UP cities (out of ${allCities.length} total cities) to ${outPath}`);
  console.log('UP cities:', upCities);
})();
