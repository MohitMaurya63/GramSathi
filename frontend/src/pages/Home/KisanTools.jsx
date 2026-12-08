import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Calculator, Wallet, Sprout, Plus, Trash2, TrendingUp,
  TrendingDown, Scale, IndianRupee, CheckCircle2, Info, FlaskConical
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useSelector } from 'react-redux';
import api from '../../api/axios';
import { KHATA_CROP_SUGGESTIONS } from '../../utils/indianCrops';

// Recommended per-acre dosages (ICAR / North India standard estimates)
const CROP_DOSES = [
  { id: 'wheat', name: 'Wheat / Gehu (गेहूं)', seedKg: 45, ureaKg: 105, dapKg: 55, mopKg: 25, tip: 'DAP + Potash + 1/3 Urea at sowing; remaining Urea in 2 splits after 1st & 2nd irrigation.' },
  { id: 'paddy', name: 'Paddy / Dhan (धान)', seedKg: 16, ureaKg: 100, dapKg: 50, mopKg: 30, tip: 'Apply full DAP + Potash at transplanting; Urea in 3 splits (basal, tillering, panicle).' },
  { id: 'mustard', name: 'Mustard / Sarso (सरसों)', seedKg: 2.5, ureaKg: 65, dapKg: 40, mopKg: 20, tip: 'Add Sulphur (10 kg/acre) for higher oil content. Half Urea at sowing, half after 1st irrigation.' },
  { id: 'potato', name: 'Potato / Aloo (आलू)', seedKg: 1000, ureaKg: 120, dapKg: 90, mopKg: 65, tip: 'Use certified disease-free seed tubers. Half Urea + full DAP/MOP at planting; rest at earthing up.' },
  { id: 'sugarcane', name: 'Sugarcane / Ganna (गन्ना)', seedKg: 2400, ureaKg: 160, dapKg: 70, mopKg: 50, tip: 'Apply DAP & MOP in furrows at planting; split Urea across 3 doses within 90 days.' },
  { id: 'maize', name: 'Maize / Makka (मक्का)', seedKg: 8, ureaKg: 95, dapKg: 50, mopKg: 25, tip: 'Apply Zinc Sulphate (8 kg/acre) if leaves turn pale. Split Urea at knee-high & tasseling.' },
  { id: 'bajra', name: 'Bajra / Pearl Millet (बाजरा)', seedKg: 2, ureaKg: 60, dapKg: 35, mopKg: 15, tip: 'Apply half Nitrogen + full Phosphorus at sowing; rest at 25-30 days after sowing.' },
  { id: 'jowar', name: 'Jowar / Sorghum (ज्वार)', seedKg: 4, ureaKg: 70, dapKg: 40, mopKg: 20, tip: 'Avoid waterlogging at seedling stage; apply top-dress Urea 30 days after sowing.' },
  { id: 'barley', name: 'Barley / Jau (जौ)', seedKg: 40, ureaKg: 55, dapKg: 30, mopKg: 15, tip: 'Requires less fertilizer than wheat; apply basal DAP + half Urea at sowing.' },
  { id: 'gram', name: 'Gram / Chana (चना)', seedKg: 32, ureaKg: 18, dapKg: 45, mopKg: 15, tip: 'Pulse crop fixes nitrogen — apply full DAP & minimal Urea as basal dose before sowing.' },
  { id: 'arhar', name: 'Arhar / Tur Dal (अरहर)', seedKg: 6, ureaKg: 18, dapKg: 45, mopKg: 15, tip: 'Treat seeds with Rhizobium culture before sowing; apply DAP in furrows.' },
  { id: 'moong', name: 'Moong / Green Gram (मूंग)', seedKg: 8, ureaKg: 15, dapKg: 40, mopKg: 15, tip: 'Short-duration pulse; basal DAP + Sulphur improves pod filling.' },
  { id: 'urad', name: 'Urad / Black Gram (उड़द)', seedKg: 8, ureaKg: 15, dapKg: 40, mopKg: 15, tip: 'Apply full basal fertilizer at sowing; avoid excess nitrogen.' },
  { id: 'masoor', name: 'Masoor / Lentil (मसूर)', seedKg: 16, ureaKg: 18, dapKg: 40, mopKg: 15, tip: 'Light irrigation at pod formation increases grain weight.' },
  { id: 'peas', name: 'Pea / Matar (मटर)', seedKg: 30, ureaKg: 20, dapKg: 50, mopKg: 20, tip: 'Apply full Phosphorus & Potash at sowing for healthy root nodules.' },
  { id: 'soyabean', name: 'Soyabean (सोयाबीन)', seedKg: 30, ureaKg: 20, dapKg: 60, mopKg: 25, tip: 'Add 10 kg Sulphur/acre with basal DAP for higher oil & protein.' },
  { id: 'groundnut', name: 'Groundnut / Moongfali (मूंगफली)', seedKg: 45, ureaKg: 20, dapKg: 45, mopKg: 25, tip: 'Apply Gypsum (150 kg/acre) at flowering for proper pod development.' },
  { id: 'cotton', name: 'Cotton / Kapas (कपास)', seedKg: 2, ureaKg: 100, dapKg: 50, mopKg: 30, tip: 'Split Urea at 30, 60 & 90 days; spray Magnesium Sulphate if leaves redden.' },
  { id: 'mentha', name: 'Mentha / Mint (मेंथा)', seedKg: 150, ureaKg: 90, dapKg: 50, mopKg: 30, tip: 'Apply Zinc + Sulphur at planting; split Urea after every 2 irrigations.' },
  { id: 'tomato', name: 'Tomato (टमाटर)', seedKg: 0.2, ureaKg: 90, dapKg: 70, mopKg: 50, tip: 'Mix 4-5 tonnes well-rotted FYM/compost per acre before transplanting seedlings.' },
  { id: 'onion', name: 'Onion / Pyaaz (प्याज)', seedKg: 4, ureaKg: 85, dapKg: 55, mopKg: 40, tip: 'Avoid excess Urea after 60 days to prevent thick necks and improve storage life.' },
  { id: 'chilli', name: 'Chilli / Mirch (मिर्च)', seedKg: 0.4, ureaKg: 85, dapKg: 55, mopKg: 40, tip: 'Apply neem cake with basal dose to prevent root grubs and wilt.' },
  { id: 'okra', name: 'Okra / Bhindi (भिंडी)', seedKg: 4, ureaKg: 70, dapKg: 45, mopKg: 25, tip: 'Split Urea after 25 days and first picking for continuous yield.' },
  { id: 'garlic', name: 'Garlic / Lahsun (लहसुन)', seedKg: 200, ureaKg: 90, dapKg: 60, mopKg: 40, tip: 'Apply Sulphur + Potash for bigger, firmer bulbs and longer storage.' }
];

// Area conversion to Acres
const UNIT_TO_ACRE = {
  bigha: 0.625, // Standard UP/Bihar Pucca Bigha ≈ 0.625 acre
  acre: 1,
  hectare: 2.471,
};

// Approx subsidized govt MRP (₹ per kg)
const FERT_PRICE = {
  ureaPerKg: 266.5 / 45, // ₹266.50 per 45kg bag
  dapPerKg: 1350 / 50,   // ₹1,350 per 50kg bag
  mopPerKg: 1650 / 50,   // ₹1,650 per 50kg bag
};

const KHATA_STORAGE_KEY = 'gramsathi_kisan_khata_v1';

const CROP_TIPS_HI = {
  wheat: 'बुवाई के समय डीएपी + पोटाश + 1/3 यूरिया डालें; शेष यूरिया पहली व दूसरी सिंचाई के बाद 2 बार में दें।',
  paddy: 'रोपाई के समय पूरा डीएपी + पोटाश डालें; यूरिया को 3 भागों (रोपाई, कल्ले फूटते समय, बाली निकलते समय) में दें।',
  mustard: 'अधिक तेल मात्रा के लिए सल्फर (10 किग्रा/एकड़) मिलाएं। आधा यूरिया बुवाई पर और आधा पहली सिंचाई के बाद दें।',
  potato: 'प्रमाणित रोग-मुक्त बीज कंद का उपयोग करें। रोपाई पर आधा यूरिया + पूरा डीएपी/पोटाश; शेष मिट्टी चढ़ाते समय दें।',
  sugarcane: 'बुवाई के समय नालियों में डीएपी व पोटाश डालें; यूरिया को 90 दिनों के भीतर 3 खुराकों में बांटकर दें।',
  maize: 'पत्तियां पीली पड़ें तो जिंक सल्फेट (8 किग्रा/एकड़) डालें। घुटने तक ऊंचाई और नर मंजरी निकलते समय यूरिया दें।',
  bajra: 'बुवाई पर आधा नाइट्रोजन + पूरा फॉस्फोरस दें; शेष बुवाई के 25-30 दिन बाद डालें।',
  jowar: 'अंकुरण अवस्था में जलभराव से बचें; बुवाई के 30 दिन बाद यूरिया की टॉप-ड्रेसिंग करें।',
  barley: 'गेहूं की तुलना में कम खाद की आवश्यकता होती है; बुवाई पर बेसल डीएपी + आधा यूरिया डालें।',
  gram: 'दलहनी फसल नाइट्रोजन स्थिरीकरण करती है — बुवाई से पहले बेसल खुराक के रूप में पूरा डीएपी व न्यूनतम यूरिया दें।',
  arhar: 'बुवाई से पहले बीजों को राइजोबियम कल्चर से उपचारित करें; नालियों में डीएपी डालें।',
  moong: 'कम अवधि की दलहन; बेसल डीएपी + सल्फर से फलियां अच्छी भरती हैं।',
  urad: 'बुवाई के समय पूरी बेसल खाद डालें; अधिक नाइट्रोजन देने से बचें।',
  masoor: 'फली बनते समय हल्की सिंचाई करने से दाने का वजन बढ़ता है।',
  peas: 'स्वस्थ जड़ गांठों के लिए बुवाई के समय पूरा फॉस्फोरस व पोटाश डालें।',
  soyabean: 'अधिक तेल व प्रोटीन के लिए बेसल डीएपी के साथ 10 किग्रा/एकड़ सल्फर मिलाएं।',
  groundnut: 'फूल आने पर फली विकास के लिए जिप्सम (150 किग्रा/एकड़) डालें।',
  cotton: '30, 60 और 90 दिनों पर यूरिया बांटकर दें; पत्तियां लाल हों तो मैग्नीशियम सल्फेट का छिड़काव करें।',
  mentha: 'रोपाई पर जिंक + सल्फर डालें; हर 2 सिंचाई के बाद यूरिया बांटकर दें।',
  tomato: 'पौध रोपाई से पहले प्रति एकड़ 4-5 टन सड़ी हुई गोबर खाद/कम्पोस्ट मिलाएं।',
  onion: 'भंडारण क्षमता बढ़ाने और मोटी गर्दन से बचने के लिए 60 दिनों बाद अतिरिक्त यूरिया न डालें।',
  chilli: 'जड़ कीड़ा और उकठा रोग से बचाव के लिए बेसल खुराक के साथ नीम की खली मिलाएं।',
  okra: 'लगातार उपज के लिए 25 दिन बाद और पहली तुड़ाई के बाद यूरिया बांटकर दें।',
  garlic: 'बड़े, ठोस कंद और लंबे भंडारण के लिए सल्फर + पोटाश डालें।',
};

const CATEGORIES = [
  { value: 'Beej (Seeds)', labelEn: 'Seeds', labelHi: 'बीज' },
  { value: 'Khad / Fertilizer', labelEn: 'Fertilizer', labelHi: 'खाद / उर्वरक' },
  { value: 'Tractor / JCB Rent', labelEn: 'Tractor / JCB Rent', labelHi: 'ट्रैक्टर / जेसीबी किराया' },
  { value: 'Mazdoori (Labour)', labelEn: 'Labour', labelHi: 'मजदूरी' },
  { value: 'Diesel / Irrigation', labelEn: 'Diesel / Irrigation', labelHi: 'डीजल / सिंचाई' },
  { value: 'Dawai (Pesticide)', labelEn: 'Pesticide', labelHi: 'दवाई / कीटनाशक' },
  { value: 'Fasal Bikri (Crop Sale)', labelEn: 'Crop Sale', labelHi: 'फसल बिक्री' },
  { value: 'Other', labelEn: 'Other', labelHi: 'अन्य' },
];

const KisanTools = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('calculator'); // 'calculator' | 'khata'

  // Calculator state
  const [selectedCropId, setSelectedCropId] = useState('wheat');
  const [area, setArea] = useState('2');
  const [unit, setUnit] = useState('bigha');

  // Khata state
  const [entries, setEntries] = useState(() => {
    try {
      const saved = localStorage.getItem(KHATA_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [entryType, setEntryType] = useState('expense'); // 'expense' | 'income'
  const [entryCategory, setEntryCategory] = useState('Khad / Fertilizer');
  const [entryCrop, setEntryCrop] = useState('Wheat (गेहूं)');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [entryNote, setEntryNote] = useState('');
  const [filterType, setFilterType] = useState('all');

  const [liveCrops, setLiveCrops] = useState([]);

  useEffect(() => {
    document.title = isHi
      ? 'किसान टूलकिट — खाद-बीज कैलकुलेटर व खाता | ग्रामसाथी'
      : 'Kisan Toolkit — Khad-Beej Calculator & Khata | GramSathi';
    api.get('/ai/crops')
      .then((res) => {
        if (Array.isArray(res.data?.crops)) setLiveCrops(res.data.crops);
      })
      .catch(() => { });
  }, [isHi]);

  const allCropOptions = useMemo(() => {
    const merged = [...CROP_DOSES];
    const seen = new Set(CROP_DOSES.map((c) => c.id.toLowerCase()));
    liveCrops.forEach((lc) => {
      const lower = (lc.english || lc.name || '').toLowerCase();
      const matched = CROP_DOSES.find((d) => lower.includes(d.id));
      if (!matched && !seen.has(lc.id)) {
        seen.add(lc.id);
        const isPulse = /pulses|dal|gram|bean|lentil/i.test(`${lc.category} ${lower}`);
        const isVeg = /veg|gourd|melon|chilli|onion|potato|tomato/i.test(`${lc.category} ${lower}`);
        const isFruit = /fruit|mango|banana|apple|citrus|grape/i.test(`${lc.category} ${lower}`);
        merged.push({
          id: lc.id,
          name: lc.name,
          seedKg: isPulse ? 12 : isVeg ? 2 : isFruit ? 10 : 20,
          ureaKg: isPulse ? 18 : isVeg ? 80 : isFruit ? 75 : 85,
          dapKg: isPulse ? 45 : isVeg ? 55 : isFruit ? 50 : 45,
          mopKg: isPulse ? 15 : isVeg ? 35 : isFruit ? 40 : 25,
          tip: 'Standard ICAR balanced NPK estimate. Adjust slightly based on local Soil Health Card.',
          tipHi: 'मानक ICAR संतुलित NPK अनुमान। स्थानीय मिट्टी जांच कार्ड के अनुसार थोड़ा बदलाव करें।',
        });
      }
    });
    return merged;
  }, [liveCrops]);

  // Sync Kisan Khata from MongoDB when logged in (falls back to localStorage offline)
  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchKhata = async () => {
      try {
        const res = await api.get('/khata');
        const list = res.data?.data || [];
        if (list.length > 0) {
          setEntries(
            list.map((item) => ({
              id: item._id,
              type: item.type,
              category: item.category,
              crop: item.crop,
              amount: Number(item.amount),
              date: item.date,
              note: item.note || '',
              synced: true,
            }))
          );
        }
      } catch { }
    };
    fetchKhata();
  }, [isAuthenticated]);

  useEffect(() => {
    try {
      localStorage.setItem(KHATA_STORAGE_KEY, JSON.stringify(entries));
    } catch { }
  }, [entries]);

  // Offline-first auto-sync: push unsynced Khata entries when network comes back
  useEffect(() => {
    const syncOfflineKhata = async () => {
      if (!isAuthenticated || !navigator.onLine) return;
      const unsynced = entries.filter((e) => !e.synced);
      if (unsynced.length === 0) return;

      let syncedCount = 0;
      const updatedMap = new Map();
      for (const item of unsynced) {
        try {
          const res = await api.post('/khata', {
            type: item.type,
            category: item.category,
            crop: item.crop,
            amount: item.amount,
            date: item.date,
            note: item.note || '',
          });
          if (res.data?.data?._id) {
            updatedMap.set(item.id, res.data.data._id);
            syncedCount++;
          }
        } catch { }
      }
      if (syncedCount > 0) {
        setEntries((prev) =>
          prev.map((e) =>
            updatedMap.has(e.id) ? { ...e, id: updatedMap.get(e.id), synced: true } : e
          )
        );
        toast.success(
          isHi
            ? `${syncedCount} ऑफ़लाइन खाता प्रविष्टि${syncedCount === 1 ? '' : 'यां'} सिंक हो गई!`
            : `${syncedCount} offline Khata ${syncedCount === 1 ? 'entry' : 'entries'} synced!`
        );
      }
    };

    syncOfflineKhata();
    window.addEventListener('online', syncOfflineKhata);
    return () => window.removeEventListener('online', syncOfflineKhata);
  }, [isAuthenticated, entries.length]);

  const crop = allCropOptions.find((c) => c.id === selectedCropId) || allCropOptions[0];
  const numericArea = Math.max(0, parseFloat(area) || 0);
  const acres = numericArea * UNIT_TO_ACRE[unit];

  // Soil Health Card (मिट्टी जांच) state
  const [soilPh, setSoilPh] = useState('7.2');
  const [soilN, setSoilN] = useState('low');     // 'low' | 'medium' | 'high'
  const [soilP, setSoilP] = useState('medium');
  const [soilK, setSoilK] = useState('medium');

  const soilPlan = useMemo(() => {
    const mult = { low: 1.25, medium: 1.0, high: 0.7 };
    const phNum = parseFloat(soilPh) || 7.0;
    const ureaKg = +(crop.ureaKg * acres * mult[soilN]).toFixed(1);
    const dapKg = +(crop.dapKg * acres * mult[soilP]).toFixed(1);
    const mopKg = +(crop.mopKg * acres * mult[soilK]).toFixed(1);

    let phAdvice = isHi
      ? 'मिट्टी का pH संतुलित (उत्तम) है।'
      : 'Soil pH is balanced and ideal for most crops.';
    let amendment = isHi ? 'कोई विशेष सुधार आवश्यक नहीं' : 'No special pH amendment needed';

    if (phNum < 6.0) {
      phAdvice = isHi
        ? 'मिट्टी अम्लीय (Acidic) है — बुवाई से पहले कृषि चूना (Lime) मिलाएं।'
        : 'Acidic soil — apply Agricultural Lime before sowing.';
      amendment = `${(150 * acres).toFixed(0)} kg ${isHi ? 'कृषि चूना (Lime)' : 'Agricultural Lime'}`;
    } else if (phNum > 8.2) {
      phAdvice = isHi
        ? 'मिट्टी क्षारीय/ऊसर (Alkaline) है — जिप्सम और गोबर की खाद डालें।'
        : 'Alkaline/Usar soil — apply Gypsum + organic compost (FYM).';
      amendment = `${(200 * acres).toFixed(0)} kg ${isHi ? 'जिप्सम (Gypsum)' : 'Gypsum'}`;
    }

    return { ureaKg, dapKg, mopKg, phAdvice, amendment, fymTon: +(2.5 * acres).toFixed(1) };
  }, [crop, acres, soilPh, soilN, soilP, soilK, isHi]);

  const calc = useMemo(() => {
    const seedKg = +(crop.seedKg * acres).toFixed(1);
    const ureaKg = +(crop.ureaKg * acres).toFixed(1);
    const dapKg = +(crop.dapKg * acres).toFixed(1);
    const mopKg = +(crop.mopKg * acres).toFixed(1);
    const fertCost = Math.round(
      ureaKg * FERT_PRICE.ureaPerKg +
      dapKg * FERT_PRICE.dapPerKg +
      mopKg * FERT_PRICE.mopPerKg
    );
    return {
      seedKg,
      ureaKg,
      ureaBags: +(ureaKg / 45).toFixed(1),
      dapKg,
      dapBags: +(dapKg / 50).toFixed(1),
      mopKg,
      mopBags: +(mopKg / 50).toFixed(1),
      fertCost,
    };
  }, [crop, acres]);

  const handleAddEntry = async (e) => {
    e.preventDefault();
    const amt = parseFloat(entryAmount);
    if (!amt || amt <= 0) {
      toast.error(isHi ? 'कृपया सही राशि दर्ज करें' : 'Please enter a valid amount');
      return;
    }

    const payload = {
      type: entryType,
      category: entryCategory,
      crop: entryCrop,
      amount: amt,
      date: entryDate,
      note: entryNote.trim(),
    };

    if (isAuthenticated) {
      try {
        const res = await api.post('/khata', payload);
        const saved = res.data?.data;
        setEntries((prev) => [{ ...payload, id: saved._id, synced: true }, ...prev]);
        setEntryAmount('');
        setEntryNote('');
        toast.success(
          entryType === 'income'
            ? (isHi ? 'आमदनी खाते में सिंक हो गई' : 'Aamdani synced to Khata')
            : (isHi ? 'खर्च खाते में सिंक हो गया' : 'Kharch synced to Khata')
        );
        return;
      } catch { }
    }

    setEntries((prev) => [{ ...payload, id: Date.now(), synced: false }, ...prev]);
    setEntryAmount('');
    setEntryNote('');
    toast.success(
      entryType === 'income'
        ? (isHi ? 'आमदनी खाते में सहेजी गई' : 'Aamdani saved to Khata')
        : (isHi ? 'खर्च खाते में सहेजा गया' : 'Kharch saved to Khata')
    );
  };

  const handleDeleteEntry = async (id) => {
    const target = entries.find((item) => item.id === id);
    setEntries((prev) => prev.filter((item) => item.id !== id));
    if (isAuthenticated && target?.synced) {
      try {
        await api.delete(`/khata/${id}`);
      } catch { }
    }
    toast.success(isHi ? 'प्रविष्टि हटाई गई' : 'Entry removed');
  };

  const khataSummary = useMemo(() => {
    const expense = entries.filter((e) => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const income = entries.filter((e) => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    return { expense, income, net: income - expense };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (filterType === 'all') return entries;
    return entries.filter((e) => e.type === filterType);
  }, [entries, filterType]);

  return (
    <div className="space-y-3">
      {/* Compact Header & Tab Switcher */}
      <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
            <Sprout className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'किसान टूलकिट (खाद-बीज व खाता)' : 'Kisan Toolkit (किसान टूलकिट)'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? '100% ऑफ़लाइन भी चले — खाद-बीज कैलकुलेटर और फसल आय-व्यय खाता'
                : 'Works 100% offline — Fertilizer & Seed Calculator + Crop Khata Book'}
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-secondary border border-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('calculator')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${activeTab === 'calculator'
              ? 'bg-background text-primary shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            {isHi ? 'खाद-बीज गणना' : 'Khad-Beej Calc'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('khata')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${activeTab === 'khata'
              ? 'bg-background text-primary shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            {isHi ? 'किसान खाता' : 'Kisan Khata'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('soil')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${activeTab === 'soil'
              ? 'bg-background text-primary shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {isHi ? 'मिट्टी जांच' : 'Soil Health'}
          </button>
        </div>
      </div>

      {/* TAB 1: KHAD-BEEJ CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Input Panel */}
          <div className="bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
              {isHi ? '1. खेत और फसल का विवरण दर्ज करें' : '1. Enter Field & Crop Details'}
            </h2>

            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                {isHi ? 'फसल चुनें' : 'Select Crop'}
              </label>
              <select
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none cursor-pointer"
              >
                {allCropOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  {isHi ? 'भूमि क्षेत्रफल (रकबा)' : 'Land Area'}
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  {isHi ? 'इकाई' : 'Unit'}
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none cursor-pointer"
                >
                  <option value="bigha">{isHi ? 'बीघा' : 'Bigha'}</option>
                  <option value="acre">{isHi ? 'एकड़' : 'Acre'}</option>
                  <option value="hectare">{isHi ? 'हेक्टेयर' : 'Hectare'}</option>
                </select>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/60 text-[11px] text-muted-foreground flex items-center justify-between">
              <span className="flex items-center gap-1"><Scale className="w-3.5 h-3.5 text-emerald-600" /> {isHi ? 'समतुल्य क्षेत्रफल' : 'Equivalent Area'}</span>
              <strong className="text-foreground">{acres.toFixed(2)} {isHi ? 'एकड़' : 'Acres'}</strong>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
                {isHi ? `2. ${crop.name} के लिए अनुशंसित मात्रा` : `2. Recommended Dose for ${crop.name}`}
              </h2>
              <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                {isHi ? 'अनुमानित खाद खर्च:' : 'Est. Khad Cost:'} ₹{calc.fertCost.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">{isHi ? 'बीज' : 'Beej (Seed)'}</div>
                <div className="text-lg font-black text-foreground mt-0.5">{calc.seedKg} <span className="text-[11px] font-semibold text-muted-foreground">{isHi ? 'किग्रा' : 'kg'}</span></div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{isHi ? 'प्रमाणित बीज' : 'Certified seed'}</div>
              </div>

              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20">
                <div className="text-[10px] font-bold text-sky-700 dark:text-sky-400 uppercase">{isHi ? 'यूरिया' : 'Urea'}</div>
                <div className="text-lg font-black text-foreground mt-0.5">{calc.ureaKg} <span className="text-[11px] font-semibold text-muted-foreground">{isHi ? 'किग्रा' : 'kg'}</span></div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{isHi ? `≈ ${calc.ureaBags} बोरी (45 किग्रा)` : `≈ ${calc.ureaBags} bags (45kg)`}</div>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase">{isHi ? 'डी.ए.पी.' : 'DAP'}</div>
                <div className="text-lg font-black text-foreground mt-0.5">{calc.dapKg} <span className="text-[11px] font-semibold text-muted-foreground">{isHi ? 'किग्रा' : 'kg'}</span></div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{isHi ? `≈ ${calc.dapBags} बोरी (50 किग्रा)` : `≈ ${calc.dapBags} bags (50kg)`}</div>
              </div>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <div className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase">{isHi ? 'पोटाश (MOP)' : 'Potash (MOP)'}</div>
                <div className="text-lg font-black text-foreground mt-0.5">{calc.mopKg} <span className="text-[11px] font-semibold text-muted-foreground">{isHi ? 'किग्रा' : 'kg'}</span></div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{isHi ? `≈ ${calc.mopBags} बोरी (50 किग्रा)` : `≈ ${calc.mopBags} bags (50kg)`}</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/60 flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground">{isHi ? 'उपयोग सलाह: ' : 'Application Tip: '}</strong>
                {isHi ? (CROP_TIPS_HI[crop.id] || crop.tipHi || crop.tip) : crop.tip}
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                {isHi
                  ? 'मानक ICAR दिशानिर्देशों पर आधारित। स्थानीय मिट्टी जांच रिपोर्ट के अनुसार थोड़ा समायोजन करें।'
                  : 'Based on standard ICAR guidelines. Adjust slightly after local Soil Health Card testing.'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KISAN KHATA (CROP EXPENSE & INCOME TRACKER) */}
      {activeTab === 'khata' && (
        <div className="space-y-3">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-card rounded-2xl border border-border p-3 shadow-xs">
              <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase flex items-center gap-1">
                <TrendingDown className="w-3 h-3" /> {isHi ? 'कुल खर्च' : 'Total Kharch'}
              </div>
              <div className="text-base sm:text-lg font-black text-foreground mt-0.5">
                ₹{khataSummary.expense.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-3 shadow-xs">
              <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> {isHi ? 'कुल आमदनी' : 'Total Aamdani'}
              </div>
              <div className="text-base sm:text-lg font-black text-foreground mt-0.5">
                ₹{khataSummary.income.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-3 shadow-xs">
              <div className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase flex items-center gap-1">
                <IndianRupee className="w-3 h-3" /> {isHi ? 'शुद्ध शेष' : 'Net Balance'}
              </div>
              <div className={`text-base sm:text-lg font-black mt-0.5 ${khataSummary.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {khataSummary.net >= 0 ? '+' : ''}₹{khataSummary.net.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Add Entry Form */}
            <form onSubmit={handleAddEntry} className="bg-card rounded-2xl border border-border p-4 shadow-xs space-y-2.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
                {isHi ? 'खाता एंट्री जोड़ें' : 'Add Khata Entry'}
              </h2>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-secondary rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('expense');
                    setEntryCategory('Khad / Fertilizer');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${entryType === 'expense'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  {isHi ? '− खर्च (Expense)' : '− Kharch (Expense)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('income');
                    setEntryCategory('Fasal Bikri (Crop Sale)');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${entryType === 'income'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  {isHi ? '+ आमदनी (Income)' : '+ Aamdani (Income)'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-muted-foreground mb-1">{isHi ? 'राशि (₹)' : 'Amount (₹)'}</label>
                  <input
                    type="number"
                    min="1"
                    placeholder={isHi ? 'जैसे 1500' : 'e.g. 1500'}
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-muted-foreground mb-1">{isHi ? 'तारीख' : 'Date'}</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-muted-foreground mb-1">{isHi ? 'श्रेणी' : 'Category'}</label>
                  <select
                    value={entryCategory}
                    onChange={(e) => setEntryCategory(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{isHi ? cat.labelHi : cat.labelEn}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-muted-foreground mb-1">{isHi ? 'फसल (चुनें या लिखें)' : 'Crop (Pick or Type Any)'}</label>
                  <input
                    type="text"
                    list="khata-crops-list"
                    value={entryCrop}
                    onChange={(e) => setEntryCrop(e.target.value)}
                    placeholder={isHi ? 'जैसे गेहूं, मेंथा, लीची...' : 'e.g. Wheat, Mentha, Litchi...'}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                  />
                  <datalist id="khata-crops-list">
                    {(liveCrops.length > 0 ? liveCrops.map((c) => c.name) : KHATA_CROP_SUGGESTIONS).map((name) => (
                      <option key={name} value={name} />
                    ))}
                    <option value={isHi ? 'सामान्य / अन्य' : 'General / Other'} />
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-muted-foreground mb-1">{isHi ? 'टिप्पणी (वैकल्पिक)' : 'Note (Optional)'}</label>
                <input
                  type="text"
                  placeholder={isHi ? 'जैसे इफको से 2 बोरी डीएपी...' : 'e.g. 2 bags DAP from IFFCO...'}
                  value={entryNote}
                  onChange={(e) => setEntryNote(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> {isHi ? 'खाते में सहेजें' : 'Save to Khata'}
              </button>
            </form>

            {/* Ledger List */}
            <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-4 shadow-xs flex flex-col">
              <div className="flex items-center justify-between border-b border-border/60 pb-2 mb-2.5">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
                  {isHi ? `खाता इतिहास (${filteredEntries.length})` : `Khata History (${filteredEntries.length})`}
                </h2>
                <div className="flex items-center gap-1">
                  {[
                    { value: 'all', labelEn: 'All', labelHi: 'सभी' },
                    { value: 'expense', labelEn: 'Expense', labelHi: 'खर्च' },
                    { value: 'income', labelEn: 'Income', labelHi: 'आमदनी' },
                  ].map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => setFilterType(f.value)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase cursor-pointer transition-colors ${filterType === f.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-muted-foreground hover:text-foreground'
                        }`}
                    >
                      {isHi ? f.labelHi : f.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-muted-foreground">
                  <Wallet className="w-7 h-7 mb-1.5 opacity-40" />
                  <p className="text-xs font-semibold">{isHi ? 'अभी कोई खाता प्रविष्टि नहीं है' : 'No Khata entries yet'}</p>
                  <p className="text-[11px]">
                    {isHi ? 'बाईं ओर अपने बीज, खाद, डीजल या फसल बिक्री का रिकॉर्ड जोड़ें।' : 'Add your seed, fertilizer, diesel, or crop sale records on the left.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto thin-scrollbar pr-1">
                  {filteredEntries.map((item) => {
                    const matchedCat = CATEGORIES.find((c) => c.value === item.category);
                    const catDisplay = matchedCat ? (isHi ? matchedCat.labelHi : matchedCat.labelEn) : item.category;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-border/60"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-foreground truncate">{catDisplay}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-semibold shrink-0">
                              {item.crop.split(' ')[0]}
                            </span>
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {item.date}{item.note ? ` • ${item.note}` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs font-black ${item.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {item.type === 'income' ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(item.id)}
                            className="p-1 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title={isHi ? 'प्रविष्टि हटाएं' : 'Delete entry'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* TAB 3: SOIL HEALTH CARD ADVISOR */}
      {activeTab === 'soil' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
              {isHi ? '1. मिट्टी जांच रिपोर्ट भरें' : '1. Enter Soil Health Card Values'}
            </h2>

            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1">
                {isHi ? 'फसल चुनें' : 'Target Crop'}
              </label>
              <select
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground cursor-pointer"
              >
                {allCropOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  {isHi ? 'खेत का क्षेत्रफल' : 'Field Area'}
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-foreground mb-1">
                  {isHi ? 'मिट्टी का pH (4.5–9.5)' : 'Soil pH (4.5–9.5)'}
                </label>
                <input
                  type="number"
                  min="4.0"
                  max="10.0"
                  step="0.1"
                  value={soilPh}
                  onChange={(e) => setSoilPh(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground"
                />
              </div>
            </div>

            {[
              { label: isHi ? 'नाइट्रोजन (N)' : 'Nitrogen (N)', val: soilN, set: setSoilN },
              { label: isHi ? 'फॉस्फोरस (P)' : 'Phosphorus (P)', val: soilP, set: setSoilP },
              { label: isHi ? 'पोटाश (K)' : 'Potassium (K)', val: soilK, set: setSoilK },
            ].map((item) => (
              <div key={item.label}>
                <label className="block text-[10px] font-semibold text-muted-foreground mb-1">{item.label}</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { k: 'low', l: isHi ? 'कम (Low)' : 'Low' },
                    { k: 'medium', l: isHi ? 'मध्यम (Med)' : 'Medium' },
                    { k: 'high', l: isHi ? 'अधिक (High)' : 'High' },
                  ].map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      onClick={() => item.set(opt.k)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${item.val === opt.k
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-background text-foreground border-border hover:border-emerald-400'
                        }`}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
                {isHi ? '2. मिट्टी के अनुसार सटीक खाद सलाह' : '2. Custom Soil-Adjusted Fertilizer Plan'}
              </h2>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                {acres.toFixed(2)} {isHi ? 'एकड़' : 'acres'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20">
                <span className="text-[10px] font-bold text-sky-700 dark:text-sky-400 uppercase">{isHi ? 'यूरिया' : 'Urea'}</span>
                <p className="text-lg font-black text-foreground mt-0.5">{soilPlan.ureaKg} <span className="text-xs font-semibold">{isHi ? 'किग्रा' : 'kg'}</span></p>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase">{isHi ? 'डी.ए.पी.' : 'DAP'}</span>
                <p className="text-lg font-black text-foreground mt-0.5">{soilPlan.dapKg} <span className="text-xs font-semibold">{isHi ? 'किग्रा' : 'kg'}</span></p>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase">{isHi ? 'पोटाश' : 'Potash'}</span>
                <p className="text-lg font-black text-foreground mt-0.5">{soilPlan.mopKg} <span className="text-xs font-semibold">{isHi ? 'किग्रा' : 'kg'}</span></p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">{isHi ? 'गोबर खाद' : 'Compost/FYM'}</span>
                <p className="text-lg font-black text-foreground mt-0.5">{soilPlan.fymTon} <span className="text-xs font-semibold">{isHi ? 'टन' : 'tons'}</span></p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-secondary/60 border border-border text-xs space-y-1">
              <p className="font-bold text-foreground flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-emerald-600 shrink-0" />
                {isHi ? 'pH सुधार सलाह:' : 'Soil pH Recommendation:'} <span className="font-semibold text-emerald-700 dark:text-emerald-400">{soilPlan.amendment}</span>
              </p>
              <p className="text-muted-foreground">{soilPlan.phAdvice}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KisanTools;
