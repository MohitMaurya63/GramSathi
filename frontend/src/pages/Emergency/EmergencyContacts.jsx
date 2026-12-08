import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchContacts } from '../../redux/emergencySlice';
import {
  PhoneCall, ShieldAlert, Wifi, WifiOff, Search, MapPin, Navigation, Building2
} from 'lucide-react';
import QuickContactButtons from '../../components/common/QuickContactButtons';
import api from '../../api/axios';
import { useLocationContext } from '../../context/LocationContext';
import { useTranslation } from 'react-i18next';

const CACHE_KEY = 'gramsathi_emergency_contacts_v1';
const categories = ['All', 'Police', 'Ambulance', 'Hospital', 'Fire', 'Electricity', 'Panchayat', 'Other'];

const CATEGORY_LABELS_HI = {
  All: 'सभी',
  Police: 'पुलिस',
  Ambulance: 'एम्बुलेंस',
  Hospital: 'अस्पताल',
  Fire: 'दमकल',
  Electricity: 'बिजली',
  Panchayat: 'पंचायत',
  Other: 'अन्य',
};

const NATIONAL_HELPLINES = [
  { _id: 'nat_112', name: 'All-in-One Emergency (ERSS)', nameHi: 'ऑल-इन-वन आपातकालीन (ERSS)', category: 'Police', number: '112', village: 'All India', address: 'Police, Fire & Medical single emergency helpline (24×7)', addressHi: 'पुलिस, दमकल और चिकित्सा एकल आपातकालीन हेल्पलाइन (24×7)' },
  { _id: 'nat_100', name: 'Police Control Room', nameHi: 'पुलिस कंट्रोल रूम', category: 'Police', number: '100', village: 'All India', address: 'Immediate police assistance across India', addressHi: 'पूरे भारत में तत्काल पुलिस सहायता' },
  { _id: 'nat_108', name: 'Ambulance & Medical Emergency', nameHi: 'एम्बुलेंस और चिकित्सा आपातकाल', category: 'Ambulance', number: '108', village: 'All India', address: 'Free government emergency ambulance service', addressHi: 'निःशुल्क सरकारी आपातकालीन एम्बुलेंस सेवा' },
  { _id: 'nat_101', name: 'Fire Brigade Helpline', nameHi: 'दमकल विभाग हेल्पलाइन', category: 'Fire', number: '101', village: 'All India', address: '24×7 fire emergency & rescue response', addressHi: '24×7 आग आपातकाल और बचाव सहायता' },
  { _id: 'nat_1551', name: 'Kisan Call Centre', nameHi: 'किसान कॉल सेंटर', category: 'Other', number: '1551', village: 'All India', address: 'Free agriculture & crop advisory (1800-180-1551)', addressHi: 'निःशुल्क कृषि और फसल सलाह (1800-180-1551)' },
  { _id: 'nat_1912', name: 'Electricity Fault Helpline', nameHi: 'बिजली खराबी हेल्पलाइन', category: 'Electricity', number: '1912', village: 'All India', address: 'Power cut, transformer & line fault complaint', addressHi: 'बिजली कटौती, ट्रांसफार्मर और लाइन खराबी की शिकायत' },
  { _id: 'nat_1091', name: 'Women Helpline', nameHi: 'महिला हेल्पलाइन', category: 'Police', number: '1091', village: 'All India', address: '24×7 women safety & emergency support', addressHi: '24×7 महिला सुरक्षा और आपातकालीन सहायता' },
  { _id: 'nat_1098', name: 'Childline Emergency', nameHi: 'चाइल्डलाइन आपातकाल', category: 'Other', number: '1098', village: 'All India', address: 'National child protection & rescue helpline', addressHi: 'राष्ट्रीय बाल सुरक्षा और बचाव हेल्पलाइन' },
  { _id: 'nat_1070', name: 'Disaster Management (NDMA)', nameHi: 'आपदा प्रबंधन (NDMA)', category: 'Other', number: '1070', village: 'All India', address: 'Flood, storm & natural disaster relief control room', addressHi: 'बाढ़, तूफान और प्राकृतिक आपदा राहत नियंत्रण कक्ष' }
];

const EmergencyContacts = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const dispatch = useDispatch();
  const { contacts, loading } = useSelector((state) => state.emergency);
  const { district: ctxDistrict, village: ctxVillage } = useLocationContext() || {};

  const [village, setVillage] = useState(ctxVillage || ctxDistrict || '');
  const [category, setCategory] = useState('All');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  // Live All-India Nearby Centers (OpenStreetMap)
  const [nearbyCenters, setNearbyCenters] = useState([]);
  const [nearbyLocation, setNearbyLocation] = useState(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [hasSearchedNearby, setHasSearchedNearby] = useState(false);

  const [cachedContacts, setCachedContacts] = useState(() => {
    try {
      const saved = localStorage.getItem(CACHE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Real browser online/offline listener
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    document.title = isHi ? 'आपातकालीन संपर्क निर्देशिका | ग्रामसाथी' : 'Emergency Contacts Directory | GramSathi';
    const params = {};
    if (village.trim()) params.village = village.trim();
    if (category !== 'All') params.category = category;
    dispatch(fetchContacts(params));
  }, [dispatch, village, category, isHi]);

  useEffect(() => {
    if (contacts && contacts.length > 0) {
      setCachedContacts(contacts);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(contacts));
      } catch { }
    }
  }, [contacts]);

  const searchNearbyAllIndia = useCallback(async (queryText, cat = category) => {
    const q = String(queryText || '').trim();
    if (q.length < 2 || !navigator.onLine) {
      setNearbyCenters([]);
      setNearbyLocation(null);
      setHasSearchedNearby(false);
      return;
    }
    try {
      setNearbyLoading(true);
      setHasSearchedNearby(true);
      const res = await api.get('/emergency/nearby', { params: { query: q, category: cat } });
      setNearbyCenters(res.data?.data || []);
      setNearbyLocation(res.data?.location || null);
    } catch {
      setNearbyCenters([]);
    } finally {
      setNearbyLoading(false);
    }
  }, [category]);

  // Auto-search if user already has a saved village/district in LocationContext
  useEffect(() => {
    const initialLoc = ctxVillage || ctxDistrict;
    if (initialLoc && !hasSearchedNearby) {
      setVillage(initialLoc);
      searchNearbyAllIndia(initialLoc, category);
    }
  }, [ctxVillage, ctxDistrict]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    searchNearbyAllIndia(village, category);
  };

  const localContacts = useMemo(() => {
    const source = contacts && contacts.length > 0 ? contacts : (!isOnline ? cachedContacts : []);
    return source.filter((c) => {
      const matchCat = category === 'All' || c.category === category;
      const matchVillage =
        !village.trim() ||
        (c.village || '').toLowerCase().includes(village.trim().toLowerCase()) ||
        c.village === 'All Villages' ||
        c.village === 'All India';
      return matchCat && matchVillage;
    });
  }, [contacts, cachedContacts, isOnline, category, village]);

  const filteredNational = useMemo(() => {
    return NATIONAL_HELPLINES.filter((h) => category === 'All' || h.category === category);
  }, [category]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'आपातकालीन संपर्क निर्देशिका' : 'Emergency Contacts Directory'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'नजदीकी पुलिस, अस्पताल और दमकल केंद्र खोजने के लिए कोई भी भारतीय गाँव चुनें + 24×7 राष्ट्रीय हेल्पलाइन'
                : 'Search any Indian village for nearby Police, Hospitals & Fire Stations + 24×7 National Helplines'}
            </p>
          </div>
        </div>
        {isOnline ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold self-start sm:self-auto">
            <Wifi className="w-3 h-3" /> {isHi ? 'लाइव अखिल भारतीय खोज' : 'Live All-India Search'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-bold self-start sm:self-auto">
            <WifiOff className="w-3 h-3" /> {isHi ? 'ऑफ़लाइन · राष्ट्रीय हेल्पलाइन तैयार' : 'Offline · National Helplines Ready'}
          </span>
        )}
      </header>

      {/* Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-card rounded-2xl border border-border p-3 shadow-xs items-end"
      >
        <div className="sm:col-span-6">
          <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
            {isHi ? 'भारत में कोई भी गाँव / कस्बा / जिला खोजें' : 'Search Any Village / Town / District in India'}
          </label>
          <div className="relative">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-rose-500/40 focus:outline-none"
              placeholder={isHi ? 'जैसे गोंडा, रामपुर, छछरौली, वाराणसी...' : 'e.g. Gonda, Rampur, Chhachhrauli, Varanasi...'}
              value={village}
              onChange={(e) => setVillage(e.target.value)}
            />
          </div>
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
            {isHi ? 'श्रेणी' : 'Category'}
          </label>
          <select
            className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-rose-500/40 focus:outline-none"
            value={category}
            onChange={(e) => {
              const nextCat = e.target.value;
              setCategory(nextCat);
              if (village.trim().length >= 2) searchNearbyAllIndia(village, nextCat);
            }}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{isHi ? (CATEGORY_LABELS_HI[cat] || cat) : cat}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={nearbyLoading || village.trim().length < 2}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            {nearbyLoading ? (isHi ? 'खोज रहे हैं...' : 'Searching...') : (isHi ? 'नजदीकी केंद्र खोजें' : 'Find Nearby Centers')}
          </button>
        </div>
      </form>

      {/* 1. Local Admin-Verified Contacts (MongoDB) */}
      {localContacts.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
            {isHi ? `सत्यापित स्थानीय संपर्क (${localContacts.length})` : `Verified Local Contacts (${localContacts.length})`}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {localContacts.map((contact) => (
              <article key={contact._id} className="bg-card rounded-2xl shadow-xs border border-border border-t-2 border-t-emerald-500 overflow-hidden flex flex-col">
                <div className="p-3.5 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground leading-snug">{contact.name}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground shrink-0">
                      {isHi ? (CATEGORY_LABELS_HI[contact.category] || contact.category) : contact.category}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground space-y-0.5">
                    <div><strong className="text-foreground/80">{isHi ? 'क्षेत्र:' : 'Area:'}</strong> {contact.village || (isHi ? 'सभी गाँव' : 'All Villages')}</div>
                    {contact.address && <div className="line-clamp-2">{contact.address}</div>}
                  </div>
                </div>
                <div className="px-3.5 py-2.5 bg-emerald-500/5 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 tracking-wide">
                    {contact.number}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${contact.number}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      <PhoneCall className="w-3.5 h-3.5" /> {isHi ? 'कॉल करें' : 'Call'}
                    </a>
                    {String(contact.number).replace(/\D/g, '').length >= 10 && (
                      <QuickContactButtons phone={contact.number} serviceName={isHi ? 'आपातकालीन सहायता' : 'Emergency Support'} providerName={contact.name} />
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 2. Live All-India Nearby Emergency Centers (OpenStreetMap Overpass) */}
      {(nearbyLoading || hasSearchedNearby) && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-rose-500" />
              {nearbyLocation
                ? (isHi
                    ? `${nearbyLocation.name} के 30 किमी के भीतर नजदीकी आपातकालीन केंद्र (${nearbyCenters.length})`
                    : `Nearby Emergency Centers within 30 km of ${nearbyLocation.name} (${nearbyCenters.length})`)
                : (isHi ? 'नजदीकी आपातकालीन केंद्र' : 'Nearby Emergency Centers')}
            </h2>
          </div>

          {nearbyLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 bg-card rounded-2xl border border-border text-xs text-muted-foreground">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-muted border-t-rose-600" />
              {isHi
                ? `"${village}" के पास पुलिस स्टेशन, अस्पताल और दमकल केंद्र खोजे जा रहे हैं...`
                : `Finding real Police Stations, Hospitals & Fire Stations near "${village}"...`}
            </div>
          ) : nearbyCenters.length === 0 ? (
            <div className="py-6 px-4 bg-card rounded-2xl border border-dashed border-border text-center text-xs text-muted-foreground">
              {isHi ? (
                <>
                  &ldquo;{village}&rdquo; के ठीक अंदर कोई मैप किया गया केंद्र नहीं मिला। कृपया अपना नजदीकी <strong className="text-foreground">जिला या कस्बा</strong> खोजें, या नीचे दी गई 24×7 राष्ट्रीय हेल्पलाइन पर कॉल करें।
                </>
              ) : (
                <>
                  No mapped centers found right inside &ldquo;{village}&rdquo;. Try searching your nearest <strong className="text-foreground">District or Town</strong> name, or call the 24×7 National Helplines below.
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {nearbyCenters.map((center) => (
                <article key={center._id} className="bg-card rounded-2xl shadow-xs border border-border border-t-2 border-t-sky-500 overflow-hidden flex flex-col">
                  <div className="p-3.5 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-foreground leading-snug line-clamp-2">{center.name}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-400 shrink-0">
                        {isHi ? (CATEGORY_LABELS_HI[center.category] || center.category) : center.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground space-y-0.5">
                      <div className="font-semibold text-foreground/80">
                        {isHi ? `${center.distanceKm} किमी दूर` : `${center.distanceKm} km away`}
                      </div>
                      <div className="line-clamp-1">{center.address}</div>
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 bg-sky-500/5 border-t border-border/60 flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-slate-900 dark:text-white tracking-wide truncate">
                      {center.number}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`tel:${center.number}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" /> {isHi ? 'कॉल करें' : 'Call'}
                      </a>
                      {center.mapsUrl && (
                        <a
                          href={center.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-secondary hover:bg-accent text-foreground text-xs font-bold transition-colors"
                          title={isHi ? 'Google Maps में दिशा देखें' : 'Open directions in Google Maps'}
                        >
                          <Navigation className="w-3.5 h-3.5" /> {isHi ? 'नक्शा' : 'Map'}
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Always-Ready Official All-India National Helplines */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
          {isHi
            ? `आधिकारिक अखिल भारतीय 24×7 राष्ट्रीय हेल्पलाइन (${filteredNational.length})`
            : `Official All-India 24×7 National Helplines (${filteredNational.length})`}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredNational.map((contact) => (
            <article key={contact._id} className="bg-card rounded-2xl shadow-xs border border-border border-t-2 border-t-rose-500 overflow-hidden flex flex-col">
              <div className="p-3.5 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-foreground leading-snug">{isHi ? contact.nameHi : contact.name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground shrink-0">
                    {isHi ? (CATEGORY_LABELS_HI[contact.category] || contact.category) : contact.category}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2">{isHi ? contact.addressHi : contact.address}</p>
              </div>

              <div className="px-3.5 py-2.5 bg-rose-500/5 border-t border-border/60 flex items-center justify-between gap-2">
                <span className="text-base font-black text-rose-600 dark:text-rose-400 tracking-wide">
                  {contact.number}
                </span>
                <a
                  href={`tel:${contact.number}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> {isHi ? 'अभी कॉल करें' : 'Call Now'}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default EmergencyContacts;
