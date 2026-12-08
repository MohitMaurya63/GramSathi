const supportedCitiesData = require('./upSupportedCities.json');

const SUPPORTED_UP_CITIES = Array.from(new Set(supportedCitiesData.upCities || []));
const SUPPORTED_BY_LOWER = new Map(
  SUPPORTED_UP_CITIES.map((city) => [city.trim().toLowerCase(), city])
);

// Same-city official renames / urban-district equivalents (exact city rate)
const EXACT_ALIASES = {
  prayagraj: 'Allahabad',
  ayodhya: 'Faizabad',
  'gautam buddha nagar': 'Noida',
  'kanpur nagar': 'Kanpur',
  'rae bareli': 'Raebareli',
  kheri: 'Lakhimpur Kheri',
};

// UP districts not directly present in IndianAPI /cities mapped to nearest supported UP city
const NEAREST_FALLBACK_MAP = {
  'ambedkar nagar': 'Faizabad',
  amethi: 'Sultanpur',
  bhadohi: 'Varanasi',
  'sant ravidas nagar': 'Varanasi',
  chitrakoot: 'Banda',
  'kanpur dehat': 'Kanpur',
  'sant kabir nagar': 'Basti',
  siddharthnagar: 'Basti',
  'siddharth nagar': 'Basti',
};

const ALL_UP_DISTRICTS = [
  'Agra', 'Aligarh', 'Ambedkar Nagar', 'Amethi', 'Amroha', 'Auraiya', 'Ayodhya', 'Azamgarh',
  'Baghpat', 'Bahraich', 'Ballia', 'Balrampur', 'Banda', 'Barabanki', 'Bareilly', 'Basti',
  'Bhadohi', 'Bijnor', 'Budaun', 'Bulandshahr', 'Chandauli', 'Chitrakoot', 'Deoria', 'Etah',
  'Etawah', 'Farrukhabad', 'Fatehpur', 'Firozabad', 'Gautam Buddha Nagar', 'Ghaziabad',
  'Ghazipur', 'Gonda', 'Gorakhpur', 'Hamirpur', 'Hapur', 'Hardoi', 'Hathras', 'Jalaun',
  'Jaunpur', 'Jhansi', 'Kannauj', 'Kanpur', 'Kanpur Dehat', 'Kasganj', 'Kaushambi',
  'Kushinagar', 'Lakhimpur Kheri', 'Lalitpur', 'Lucknow', 'Maharajganj', 'Mahoba', 'Mainpuri',
  'Mathura', 'Mau', 'Meerut', 'Mirzapur', 'Moradabad', 'Muzaffarnagar', 'Noida', 'Pilibhit',
  'Pratapgarh', 'Prayagraj', 'Raebareli', 'Rampur', 'Saharanpur', 'Sambhal', 'Sant Kabir Nagar',
  'Shahjahanpur', 'Shamli', 'Shravasti', 'Siddharthnagar', 'Sitapur', 'Sonbhadra', 'Sultanpur',
  'Unnao', 'Varanasi',
];

const districtToApiCity = Object.fromEntries(
  ALL_UP_DISTRICTS.map((dist) => {
    const lower = dist.toLowerCase();
    if (SUPPORTED_BY_LOWER.has(lower)) {
      return [lower, { rateCity: SUPPORTED_BY_LOWER.get(lower), isFallbackCity: false }];
    }
    if (EXACT_ALIASES[lower]) {
      return [lower, { rateCity: EXACT_ALIASES[lower], isFallbackCity: false }];
    }
    if (NEAREST_FALLBACK_MAP[lower]) {
      return [lower, { rateCity: NEAREST_FALLBACK_MAP[lower], isFallbackCity: true }];
    }
    return [lower, { rateCity: 'Lucknow', isFallbackCity: true }];
  })
);

function resolveUpDistrictCity(requestedDistrict = 'Lucknow') {
  const clean = String(requestedDistrict || '').trim() || 'Lucknow';
  const lower = clean.toLowerCase();

  if (SUPPORTED_BY_LOWER.has(lower)) {
    return { requestedDistrict: clean, rateCity: SUPPORTED_BY_LOWER.get(lower), isFallbackCity: false };
  }
  if (EXACT_ALIASES[lower]) {
    return { requestedDistrict: clean, rateCity: EXACT_ALIASES[lower], isFallbackCity: false };
  }
  if (NEAREST_FALLBACK_MAP[lower]) {
    return { requestedDistrict: clean, rateCity: NEAREST_FALLBACK_MAP[lower], isFallbackCity: true };
  }
  return { requestedDistrict: clean, rateCity: 'Lucknow', isFallbackCity: true };
}

module.exports = {
  SUPPORTED_UP_CITIES,
  ALL_UP_DISTRICTS,
  districtToApiCity,
  resolveUpDistrictCity,
};
