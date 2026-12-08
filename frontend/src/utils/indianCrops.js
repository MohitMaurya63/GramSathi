export const MANDI_CROP_OPTIONS = [
  { value: '', label: 'All Crops (सभी फसलें)' },
  // Grains & Millets
  { value: 'gehu', label: 'Wheat / Gehu (गेहूं)' },
  { value: 'dhan', label: 'Paddy / Dhan (धान)' },
  { value: 'chawal', label: 'Rice / Chawal (चावल)' },
  { value: 'makka', label: 'Maize / Makka (मक्का)' },
  { value: 'bajra', label: 'Bajra / Pearl Millet (बाजरा)' },
  { value: 'jowar', label: 'Jowar / Sorghum (ज्वार)' },
  { value: 'jau', label: 'Barley / Jau (जौ)' },
  { value: 'ragi', label: 'Ragi / Finger Millet (रागी)' },
  // Pulses
  { value: 'chana', label: 'Gram / Chana (चना)' },
  { value: 'arhar', label: 'Arhar / Tur Dal (अरहर/तूर)' },
  { value: 'moong', label: 'Moong / Green Gram (मूंग)' },
  { value: 'urad', label: 'Urad / Black Gram (उड़द)' },
  { value: 'masoor', label: 'Masoor / Lentil (मसूर)' },
  { value: 'matar', label: 'Pea / Matar (मटर)' },
  // Oilseeds
  { value: 'sarso', label: 'Mustard / Sarson (सरसों)' },
  { value: 'soyabean', label: 'Soyabean (सोयाबीन)' },
  { value: 'moongfali', label: 'Groundnut (मूंगफली)' },
  { value: 'til', label: 'Sesame / Til (तिल)' },
  { value: 'surajmukhi', label: 'Sunflower (सूरजमुखी)' },
  // Vegetables
  { value: 'aloo', label: 'Potato / Aloo (आलू)' },
  { value: 'pyaaz', label: 'Onion / Pyaaz (प्याज)' },
  { value: 'tamatar', label: 'Tomato / Tamatar (टमाटर)' },
  { value: 'lahsun', label: 'Garlic / Lahsun (लहसुन)' },
  { value: 'adrak', label: 'Ginger / Adrak (अदरक)' },
  { value: 'mirch', label: 'Green Chilli / Mirch (मिर्च)' },
  { value: 'baingan', label: 'Brinjal / Baingan (बैंगन)' },
  { value: 'bhindi', label: 'Okra / Bhindi (भिंडी)' },
  { value: 'gobhi', label: 'Cauliflower / Gobhi (फूलगोभी)' },
  { value: 'pattagobhi', label: 'Cabbage (पत्तागोभी)' },
  { value: 'lauki', label: 'Bottle Gourd / Lauki (लौकी)' },
  { value: 'karela', label: 'Bitter Gourd / Karela (करेला)' },
  { value: 'gajar', label: 'Carrot / Gajar (गाजर)' },
  { value: 'mooli', label: 'Radish / Mooli (मूली)' },
  // Fruits
  { value: 'aam', label: 'Mango / Aam (आम)' },
  { value: 'kela', label: 'Banana / Kela (केला)' },
  { value: 'seb', label: 'Apple / Seb (सेब)' },
  { value: 'amrood', label: 'Guava / Amrood (अमरूद)' },
  { value: 'papita', label: 'Papaya / Papita (पपीता)' },
  { value: 'anar', label: 'Pomegranate / Anar (अनार)' },
  { value: 'tarbooj', label: 'Watermelon (तरबूज)' },
  // Cash Crops & Spices
  { value: 'ganna', label: 'Sugarcane / Ganna (गन्ना)' },
  { value: 'kapas', label: 'Cotton / Kapas (कपास)' },
  { value: 'haldi', label: 'Turmeric / Haldi (हल्दी)' },
  { value: 'dhaniya', label: 'Coriander / Dhaniya (धनिया)' },
  { value: 'jeera', label: 'Cumin / Jeera (जीरा)' },
  { value: 'gur', label: 'Jaggery / Gur (गुड़)' }
];

export const KHATA_CROP_SUGGESTIONS = MANDI_CROP_OPTIONS
  .filter((c) => c.value !== '')
  .map((c) => c.label);
