import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  Calendar, MapPin, Tractor, LoaderPinwheel, HardHat, Zap, Wrench,
  Search, Bot, Stethoscope, FileCheck2, Store, Wheat, ArrowRight,
  Calculator, Sparkles, Sprout, X, Building2, Landmark, Megaphone, Hammer, Users, Crosshair
} from 'lucide-react';
import LocationSelector from '../../components/common/LocationSelector';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import VoiceSearch from '../../components/common/VoiceSearch';
import { useLocationContext } from '../../context/LocationContext';

// Dashboard widgets
import WeatherWidget from '../../components/dashboard/WeatherWidget';
import MandiWidget from '../../components/dashboard/MandiWidget';
import FuelMetalWidget from '../../components/dashboard/FuelMetalWidget';
import QuickServices from '../../components/dashboard/QuickServices';
import { SERVICE_ICON_MAP } from '../../utils/serviceIcons';

const COLOR_GRADIENTS = {
  emerald: 'from-emerald-500 to-teal-600',
  amber: 'from-amber-500 to-orange-500',
  sky: 'from-sky-500 to-blue-600',
  indigo: 'from-indigo-500 to-purple-600',
  rose: 'from-rose-500 to-pink-600',
  violet: 'from-violet-500 to-purple-600',
  orange: 'from-orange-500 to-amber-600',
};
import FeaturedSchemes from '../../components/dashboard/FeaturedSchemes';
import EmergencyWidget from '../../components/dashboard/EmergencyWidget';
import AnnouncementBar from '../../components/dashboard/AnnouncementBar';
import DistrictNews from '../../components/dashboard/DistrictNews';
import LocalJobs from '../../components/dashboard/LocalJobs';
import LocalMarketplace from '../../components/dashboard/LocalMarketplace';
import api from '../../api/axios';

const SEARCH_CATALOG = [
  { title: 'Tractor Booking', sub: 'Rent tractors for plowing & transport', path: '/tractors', category: 'Service', keywords: 'tractor kheti plowing rotavator trolley rent' },
  { title: 'JCB & Heavy Machinery', sub: 'Hire JCB for digging & leveling', path: '/jcb', category: 'Service', keywords: 'jcb excavation digging leveling machine' },
  { title: 'Labour Hiring (मजदूर)', sub: 'Farm workers, masons & daily labour', path: '/labour', category: 'Service', keywords: 'labour majdoor worker khet farm helper' },
  { title: 'Electrician (इलेक्ट्रीशियन)', sub: 'Motor starter, wiring & repair', path: '/electricians', category: 'Service', keywords: 'electrician bijli motor wiring repair' },
  { title: 'Plumber (प्लंबर)', sub: 'Pipe leak, borewell & water pump', path: '/plumbers', category: 'Service', keywords: 'plumber pani pipe pump borewell' },
  { title: 'Live Mandi Bhav (मंडी भाव)', sub: 'Wheat, Paddy, Potato, Mustard prices', path: '/mandi', category: 'Mandi', keywords: 'mandi rate price gehu wheat dhan paddy sarso mustard aloo potato pyaaz onion tamatar' },
  { title: 'AI Gram Sathi Assistant', sub: 'Ask farming & scheme questions in Hindi', path: '/ai-assistant', category: 'AI Tool', keywords: 'ai assistant chat help hindi sawal' },
  { title: 'Crop Disease Doctor (फसल डॉक्टर)', sub: 'Upload leaf photo for instant diagnosis', path: '/crop-doctor', category: 'AI Tool', keywords: 'crop doctor fasal bimari leaf disease medicine dawai' },
  { title: 'Government Schemes (सरकारी योजनाएं)', sub: 'PM-KISAN, PMFBY, Solar Pump subsidy', path: '/schemes', category: 'Scheme', keywords: 'scheme yojana pm kisan kusum bima subsidy govt' },
  { title: 'Scheme Eligibility Checker', sub: 'Check which govt schemes you qualify for', path: '/scheme-checker', category: 'Scheme', keywords: 'eligibility checker patrata yojana' },
  { title: 'Village Directory (ग्राम निर्देशिका)', sub: 'Local shops, doctors & repair centers', path: '/village-directory', category: 'Directory', keywords: 'directory dukan shop doctor medical clinic' },
  { title: 'Livestock Market (पशु बाजार)', sub: 'Buy & sell cows, buffaloes, goats', path: '/livestock-marketplace', category: 'Market', keywords: 'livestock pashu cow gay buffalo bhains goat bakri' },
  { title: 'Krishi Marketplace (स्थानीय बाजार)', sub: 'Seeds, fertilizer, milk, farm produce', path: '/marketplace', category: 'Market', keywords: 'marketplace beej seed khad fertilizer milk doodh' },
  { title: 'Local Jobs (स्थानीय नौकरियां)', sub: 'Verified rural job openings', path: '/jobs', category: 'Jobs', keywords: 'jobs naukri rozgar vacancy driver supervisor' },
  { title: 'District News (जिला समाचार)', sub: 'Latest local & agricultural news', path: '/news', category: 'News', keywords: 'news samachar khabar district' },
  { title: 'Emergency Helplines & SOS', sub: 'Police 112, Ambulance 108, Kisan 1551', path: '/emergency', category: 'Emergency', keywords: 'emergency sos police ambulance fire helpline 112 108' },
  { title: 'Gram Panchayat & Complaints (पंचायत शिकायत)', sub: 'Notice board & track road/bijli/water issues', path: '/panchayat', category: 'Panchayat', keywords: 'panchayat notice gram sabha complaint shikayat road bijli handpump naali' },
  { title: 'Kisan Toolkit (खाद-बीज & खाता)', sub: 'Fertilizer calculator & crop expense tracker', path: '/kisan-tools', category: 'Kisan Tool', keywords: 'khad beej urea dap potash fertilizer calculator khata hisaab expense profit bigha acre' },
  { title: 'Lost & Found (खोया-पाया)', sub: 'Report or find lost items & cattle', path: '/lost-found', category: 'Community', keywords: 'lost found khoya paya missing' },
];

const Home = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const {
    state: activeState,
    district: activeDistrict,
    block: activeBlock,
    village: activeVillage,
    setFullLocation,
    detectGps,
    detectingGps
  } = useLocationContext();
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef(null);

  // Quick Village Picker + Live Panchayat Snapshot
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [tempLoc, setTempLoc] = useState({ state: '', district: '', block: '', village: '' });
  const [panchayatSnapshot, setPanchayatSnapshot] = useState({ notices: [], works: [], officials: [], complaints: [] });
  const [loadingPanchayat, setLoadingPanchayat] = useState(false);

  const effectiveDistrict = activeDistrict || user?.district || '';
  const effectiveVillage = activeVillage || (
    (!activeDistrict || activeDistrict.toLowerCase() === (user?.district || '').toLowerCase())
      ? (user?.village || '')
      : ''
  );

  useEffect(() => {
    if (!effectiveVillage && !effectiveDistrict) return;
    const fetchPanchayatHome = async () => {
      try {
        setLoadingPanchayat(true);
        const q = new URLSearchParams();
        if (effectiveVillage) q.set('village', effectiveVillage);
        if (effectiveDistrict) q.set('district', effectiveDistrict);

        const dq = new URLSearchParams();
        if (effectiveDistrict) dq.set('district', effectiveDistrict);

        const [nRes, wRes, dRes, cRes] = await Promise.all([
          api.get(`/complaints/notices?${q.toString()}`).catch(() => ({ data: { data: [] } })),
          api.get(`/complaints/works?${q.toString()}`).catch(() => ({ data: { data: [] } })),
          api.get(`/complaints/directory?${q.toString()}`).catch(() => ({ data: { data: [] } })),
          api.get(`/complaints?${q.toString()}`).catch(() => ({ data: { data: [] } })),
        ]);

        let notices = nRes.data?.data || [];
        let works = wRes.data?.data || [];
        let officials = dRes.data?.data || [];
        let complaints = cRes.data?.data || [];

        if (effectiveDistrict && effectiveVillage) {
          const [fn, fw, fd, fc] = await Promise.all([
            notices.length === 0 ? api.get(`/complaints/notices?${dq.toString()}`).catch(() => ({ data: { data: [] } })) : null,
            works.length === 0 ? api.get(`/complaints/works?${dq.toString()}`).catch(() => ({ data: { data: [] } })) : null,
            officials.length === 0 ? api.get(`/complaints/directory?${dq.toString()}`).catch(() => ({ data: { data: [] } })) : null,
            complaints.length === 0 ? api.get(`/complaints?${dq.toString()}`).catch(() => ({ data: { data: [] } })) : null,
          ]);
          if (fn) notices = fn.data?.data || [];
          if (fw) works = fw.data?.data || [];
          if (fd) officials = fd.data?.data || [];
          if (fc) complaints = fc.data?.data || [];
        }

        setPanchayatSnapshot({
          notices: notices.slice(0, 3),
          works: works.slice(0, 3),
          officials: officials.slice(0, 3),
          complaints,
        });
      } finally {
        setLoadingPanchayat(false);
      }
    };
    fetchPanchayatHome();
  }, [effectiveVillage, effectiveDistrict]);

  useEffect(() => {
    document.title = 'GramSathi — Smart Village Companion';

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute(
      'content',
      'GramSathi village dashboard: book tractors & local technicians, check live mandi rates, weather, AI crop doctor, and government schemes.'
    );

    const fetchBanners = async () => {
      try {
        const res = await api.get('/cms?type=banner');
        setBanners(res.data.data || []);
      } catch (err) {
        console.error('Failed to load CMS banners:', err);
      }
    };
    fetchBanners();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SEARCH_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.keywords.includes(q) ||
        item.category.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      navigate(searchResults[0].path);
      setSearchFocused(false);
      setSearchQuery('');
    }
  };

  const getGreeting = () => {
    if (!isAuthenticated || !user) return isHi ? 'नमस्ते साथी' : 'Namaste Sathi';
    return isHi ? `नमस्ते ${user.name || 'साथी'}` : `Namaste ${user.name || 'Sathi'}`;
  };

  const dateLabel = new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const dayLabel = new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { weekday: 'short' });

  const [dynamicServices, setDynamicServices] = useState([]);
  const [servicesPaused, setServicesPaused] = useState(false);
  const servicesScrollRef = useRef(null);

  useEffect(() => {
    api
      .get('/dynamic-services/categories')
      .then((res) => setDynamicServices(res.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const el = servicesScrollRef.current;
    if (!el || servicesPaused) return;
    const totalCount = 5 + dynamicServices.length;
    if (totalCount <= 5) return;

    const timer = setInterval(() => {
      if (!el) return;
      const half = el.scrollWidth / 2;
      if (el.scrollLeft >= half) {
        el.scrollLeft = 0;
      } else {
        el.scrollLeft += 1;
      }
    }, 35);

    return () => clearInterval(timer);
  }, [servicesPaused, dynamicServices.length]);

  const bookingServices = [
    { name: isHi ? 'ट्रैक्टर' : 'Tractor', sub: isHi ? 'जुताई व किराया' : 'Plowing & Rent', icon: Tractor, path: '/tractors', color: 'from-amber-500 to-orange-500' },
    { name: isHi ? 'जेसीबी' : 'JCB', sub: isHi ? 'खुदाई व समतलीकरण' : 'Earthmoving', icon: LoaderPinwheel, path: '/jcb', color: 'from-yellow-500 to-amber-600' },
    { name: isHi ? 'मजदूर' : 'Labour', sub: isHi ? 'खेती व निर्माण' : 'Farm & Mason', icon: HardHat, path: '/labour', color: 'from-sky-500 to-blue-600' },
    { name: isHi ? 'इलेक्ट्रीशियन' : 'Electrician', sub: isHi ? 'मोटर व वायरिंग' : 'Motor & Wiring', icon: Zap, path: '/electricians', color: 'from-indigo-500 to-purple-600' },
    { name: isHi ? 'प्लंबर' : 'Plumber', sub: isHi ? 'पाइप व बोरवेल' : 'Pipe & Pump', icon: Wrench, path: '/plumbers', color: 'from-rose-500 to-pink-600' },
    ...dynamicServices.map((cat) => ({
      name: isHi ? (cat.hindiName || cat.name) : cat.name,
      sub: cat.hindiName || cat.rateUnit || (isHi ? 'गाँव सेवा' : 'Village Service'),
      icon: SERVICE_ICON_MAP[cat.icon] || Wrench,
      path: `/services?tab=dyn_${cat.slug}`,
      color: COLOR_GRADIENTS[cat.color] || COLOR_GRADIENTS.emerald,
    })),
  ];

  const smartTools = [
    { name: isHi ? 'AI ग्राम साथी' : 'AI Gram Sathi', sub: isHi ? 'हिंदी कृषि सलाह' : 'Hindi farming chat', icon: Bot, path: '/ai-assistant', gradient: 'from-sky-500 to-indigo-600' },
    { name: isHi ? 'फसल डॉक्टर' : 'Crop Doctor', sub: isHi ? 'पत्ती रोग जांच' : 'Leaf disease scan', icon: Stethoscope, path: '/crop-doctor', gradient: 'from-emerald-500 to-teal-600' },
    { name: isHi ? 'खाद व खाता' : 'Khad & Khata', sub: isHi ? 'हिसाब व मात्रा' : 'Calc & expense', icon: Calculator, path: '/kisan-tools', gradient: 'from-teal-500 to-emerald-600' },
    { name: isHi ? 'ग्राम पंचायत' : 'Panchayat', sub: isHi ? 'सूचना व शिकायत' : 'Notices & issues', icon: Building2, path: '/panchayat', gradient: 'from-indigo-500 to-blue-600' },
    { name: isHi ? 'योजना जांच' : 'Scheme Check', sub: isHi ? 'सरकारी पात्रता' : 'Govt. eligibility', icon: FileCheck2, path: '/scheme-checker', gradient: 'from-violet-500 to-purple-600' },
    { name: isHi ? 'पशु बाज़ार' : 'Pashu Bazaar', sub: isHi ? 'पशु खरीद-बिक्री' : 'Buy/sell cattle', icon: Store, path: '/livestock-marketplace', gradient: 'from-orange-500 to-amber-600' },
  ];

  return (
    <div className="space-y-3">
      {/* 1. Compact Welcome Hero & Working Global Search */}
      <header className="relative rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-900 p-4 text-white shadow-sm">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight flex items-center gap-1.5">
                <Sprout className="w-5 h-5 text-emerald-200 shrink-0" />
                <span>{getGreeting()}</span>
              </h1>
              <button
                type="button"
                onClick={() => {
                  setTempLoc({ state: activeState, district: activeDistrict, block: activeBlock, village: effectiveVillage });
                  setLocModalOpen(true);
                }}
                title={isHi ? 'अपना गाँव / पंचायत चुनें' : 'Select your Village / Panchayat'}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-bold text-emerald-100 cursor-pointer transition-colors"
              >
                <MapPin className={`w-3 h-3 text-emerald-300 ${detectingGps ? 'animate-pulse' : ''}`} />
                {effectiveVillage
                  ? `${effectiveVillage}, ${effectiveDistrict}`
                  : activeDistrict && activeState
                  ? `${activeDistrict}, ${activeState}`
                  : (isHi ? 'गाँव चुनें' : 'Select Village')}
                <span className="text-[9px] underline ml-0.5 opacity-90">{isHi ? 'बदलें' : 'Change'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setTempLoc({ state: activeState, district: activeDistrict, block: activeBlock, village: effectiveVillage });
                setLocModalOpen(true);
              }}
              className="sm:hidden text-[11px] text-emerald-100/90 flex items-center gap-1 mt-0.5 cursor-pointer"
            >
              <MapPin className={`w-3 h-3 text-emerald-300 shrink-0 ${detectingGps ? 'animate-pulse' : ''}`} />
              {effectiveVillage
                ? `${effectiveVillage}, ${effectiveDistrict}`
                : activeDistrict && activeState
                ? `${activeDistrict}, ${activeState}`
                : (isHi ? 'गाँव चुनें' : 'Select Village')}
              <span className="text-[10px] underline ml-1">{isHi ? 'बदलें' : 'Change'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white/10 border border-white/15 px-2.5 py-1 rounded-xl backdrop-blur-sm">
            <Calendar className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
            <span className="text-[11px] font-bold">{dateLabel}</span>
            <span className="text-[10px] text-emerald-200 font-semibold uppercase">({dayLabel})</span>
          </div>
        </div>

        {/* Functional Global Search Bar with Live Dropdown */}
        <div ref={searchRef} className="relative z-30 mt-3 max-w-xl">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={isHi ? 'खोजें या बोलें: ट्रैक्टर, गेहूं, खाद कैलकुलेटर, योजना...' : 'Search or speak: tractor, gehu, khad calculator, schemes...'}
              className="w-full pl-9 pr-24 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-xs rounded-xl border border-white/20 focus:outline-none focus:ring-2 focus:ring-emerald-300 shadow-xs"
            />
            <div className="absolute right-1 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <VoiceSearch
                compact
                onSpeechResult={(text) => {
                  setSearchQuery(text);
                  setSearchFocused(true);
                }}
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg transition-colors cursor-pointer"
              >
                {isHi ? 'खोजें' : 'Go'}
              </button>
            </div>
          </form>

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-card text-foreground rounded-xl border border-border shadow-xl overflow-hidden z-50">
              {searchResults.length > 0 ? (
                <div className="divide-y divide-border/50">
                  {searchResults.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-accent/70 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">{item.title}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{item.sub}</div>
                      </div>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                        {item.category}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground">
                  {isHi ? 'सीधा परिणाम नहीं मिला।' : 'No direct match.'}{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/ai-assistant')}
                    className="text-primary font-bold hover:underline cursor-pointer"
                  >
                    {isHi ? 'AI ग्राम साथी से पूछें →' : 'Ask AI Gram Sathi →'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* 2. Live Announcements Ticker */}
      <AnnouncementBar village={effectiveVillage} />

      {/* 3. Village Services & Smart AI Tools (Top Priority for Rural Users) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Booking Services */}
        <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-extrabold text-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Tractor className="w-3.5 h-3.5 text-amber-600" />
                {isHi ? 'गाँव की सेवाएं बुक करें' : 'Book Village Services'}
              </h2>
              <p className="text-[10px] text-muted-foreground">
                {isHi ? 'सत्यापित स्थानीय मशीनरी व कारीगर' : 'Verified local machinery & technicians'}
              </p>
            </div>
            <Link to="/services" className="text-[11px] font-bold text-primary hover:underline flex items-center gap-0.5">
              {isHi ? 'सभी' : 'All'} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div
            ref={servicesScrollRef}
            onMouseEnter={() => setServicesPaused(true)}
            onMouseLeave={() => setServicesPaused(false)}
            onTouchStart={() => setServicesPaused(true)}
            onTouchEnd={() => setServicesPaused(false)}
            className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5"
          >
            {(bookingServices.length > 5 ? [...bookingServices, ...bookingServices] : bookingServices).map((srv, idx) => {
              const Icon = srv.icon;
              return (
                <Link
                  key={`${srv.path}-${idx}`}
                  to={srv.path}
                  className="w-[104px] sm:w-[112px] shrink-0 group flex flex-col items-center text-center p-2 rounded-xl bg-slate-50/80 dark:bg-slate-900/40 hover:bg-accent border border-border/60 hover:border-primary/40 transition-all"
                >
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${srv.color} text-white flex items-center justify-center mb-1.5 shadow-xs group-hover:scale-105 transition-transform`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-foreground leading-tight line-clamp-1">{srv.name}</span>
                  <span className="hidden sm:block text-[9px] text-muted-foreground truncate w-full mt-0.5">{srv.sub}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Smart AI & Rural Tools */}
        <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-extrabold text-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                {isHi ? 'स्मार्ट किसान टूल्स' : 'Smart Kisan Tools'}
              </h2>
              <p className="text-[10px] text-muted-foreground">
                {isHi ? 'AI फसल मदद, पंचायत, योजनाएं व बाज़ार' : 'AI crop help, panchayat, schemes & market'}
              </p>
            </div>
            <Link to="/mandi" className="text-[11px] font-bold text-primary hover:underline flex items-center gap-0.5">
              {isHi ? 'मंडी भाव' : 'Mandi'} <Wheat className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {smartTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.path}
                  to={tool.path}
                  className="group flex flex-col items-center text-center p-2 rounded-xl bg-slate-50/80 dark:bg-slate-900/40 hover:bg-accent border border-border/60 hover:border-primary/40 transition-all"
                >
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${tool.gradient} text-white flex items-center justify-center mb-1.5 shadow-xs group-hover:scale-105 transition-transform`}>
                    {Icon ? <Icon className="w-4 h-4" /> : tool.emoji}
                  </div>
                  <span className="text-[10px] font-bold text-foreground leading-tight line-clamp-1">{tool.name}</span>
                  <span className="hidden sm:block text-[9px] text-muted-foreground truncate w-full mt-0.5">{tool.sub}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3B. Live My Gram Panchayat Card (Auto-loaded for Selected / Logged-in Village) */}
      <section className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold text-foreground uppercase tracking-wide">
                {effectiveVillage
                  ? (isHi ? `मेरी ग्राम पंचायत — ${effectiveVillage}` : `My Gram Panchayat — ${effectiveVillage}`)
                  : (isHi ? 'मेरी ग्राम पंचायत (अपना गाँव चुनें)' : 'My Gram Panchayat (Select Village)')}
              </h2>
              <p className="text-[10px] text-muted-foreground">
                {effectiveDistrict
                  ? `${activeBlock ? `${activeBlock}, ` : ''}${effectiveDistrict}, ${activeState}`
                  : (isHi ? 'अपने गाँव की सूचनाएं, विकास कार्य व अधिकारी देखने के लिए गाँव चुनें' : 'Select your village to view live notices, works & officials')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTempLoc({ state: activeState, district: activeDistrict, block: activeBlock, village: effectiveVillage });
                setLocModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-secondary hover:bg-secondary/80 text-foreground cursor-pointer"
            >
              {effectiveVillage ? (isHi ? 'गाँव बदलें' : 'Change Village') : (isHi ? 'गाँव चुनें' : 'Select Village')}
            </button>
            <Link to="/panchayat" className="text-[11px] font-bold text-primary hover:underline flex items-center gap-0.5">
              {isHi ? 'पंचायत पोर्टल' : 'Open Portal'} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {loadingPanchayat ? (
          <div className="py-3 text-center text-[11px] text-muted-foreground">{isHi ? 'पंचायत डेटा लोड हो रहा है...' : 'Loading Panchayat data...'}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* 1. Officials */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1.5">
              <div className="text-[10px] font-extrabold text-muted-foreground uppercase flex items-center justify-between">
                <span className="flex items-center gap-1"><Users className="w-3 h-3 text-emerald-600" /> {isHi ? 'ग्राम प्रधान व अधिकारी' : 'Panchayat Officials'}</span>
                <Link to="/panchayat?tab=officials" className="text-[10px] font-bold text-emerald-600 hover:underline">{panchayatSnapshot.officials.length}</Link>
              </div>
              {panchayatSnapshot.officials.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">{isHi ? 'कोई अधिकारी सूचीबद्ध नहीं' : 'No officials listed yet'}</p>
              ) : panchayatSnapshot.officials.map((o) => (
                <Link key={o._id} to="/panchayat?tab=officials" className="text-[11px] font-semibold text-foreground hover:text-emerald-600 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {o.profileImage ? (
                      <img src={o.profileImage} alt={o.name} className="w-5 h-5 rounded-full object-cover border border-border shrink-0" />
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9px] font-black flex items-center justify-center shrink-0">
                        {(o.name || 'A').charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="truncate">{o.name}</span>
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 uppercase shrink-0">
                    {o.role?.replace('_', ' ')}
                  </span>
                </Link>
              ))}
            </div>

            {/* 2. Latest Notices */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1.5">
              <div className="text-[10px] font-extrabold text-muted-foreground uppercase flex items-center justify-between">
                <span className="flex items-center gap-1"><Megaphone className="w-3 h-3 text-amber-600" /> {isHi ? 'ताज़ा पंचायत सूचनाएं' : 'Latest Notices'}</span>
                <Link to="/panchayat?tab=notices" className="text-[10px] font-bold text-amber-600 hover:underline">{panchayatSnapshot.notices.length}</Link>
              </div>
              {panchayatSnapshot.notices.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">{isHi ? 'कोई नई सूचना नहीं' : 'No recent notices'}</p>
              ) : panchayatSnapshot.notices.map((n) => (
                <Link key={n._id} to={`/panchayat?tab=notices&noticeId=${n._id}`} className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground hover:text-emerald-600">
                  {n.imageUrl && (
                    <img src={n.imageUrl} alt={n.title} className="w-6 h-6 rounded object-cover border border-border shrink-0" />
                  )}
                  <span className="truncate">{n.imageUrl ? n.title : `• ${n.title}`}</span>
                </Link>
              ))}
            </div>

            {/* 3. Development Works */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1.5">
              <div className="text-[10px] font-extrabold text-muted-foreground uppercase flex items-center justify-between">
                <span className="flex items-center gap-1"><Hammer className="w-3 h-3 text-sky-600" /> {isHi ? 'गाँव के विकास कार्य' : 'Development Works'}</span>
                <Link to="/panchayat?tab=works" className="text-[10px] font-bold text-sky-600 hover:underline">{panchayatSnapshot.works.length}</Link>
              </div>
              {panchayatSnapshot.works.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">{isHi ? 'कोई कार्य दर्ज नहीं' : 'No works logged yet'}</p>
              ) : panchayatSnapshot.works.map((w) => {
                const thumb = w.photos?.[0] || w.imageUrl;
                return (
                  <Link key={w._id} to={`/panchayat?tab=works&workId=${w._id}`} className="flex items-center gap-2 group">
                    {thumb && (
                      <img src={thumb} alt={w.title} className="w-7 h-7 rounded-lg object-cover border border-border shrink-0" />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[11px] font-semibold text-foreground group-hover:text-emerald-600 flex justify-between gap-2">
                        <span className="truncate">{w.title}</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">{w.progress || 0}%</span>
                      </div>
                      <div className="w-full h-1 bg-border rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, w.progress || 0)}%` }} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* 4. Gram Complaints Tracker */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/60 flex flex-col justify-between space-y-1.5">
              <div>
                <div className="text-[10px] font-extrabold text-muted-foreground uppercase flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1"><FileCheck2 className="w-3 h-3 text-rose-600" /> {isHi ? 'ग्राम शिकायतें' : 'Gram Complaints'}</span>
                  <Link to="/panchayat?tab=complaints" className="text-[10px] font-bold text-rose-600 hover:underline">{panchayatSnapshot.complaints.length}</Link>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400">
                    {isHi ? 'लंबित:' : 'Pending:'} {panchayatSnapshot.complaints.filter((c) => c.status !== 'Resolved').length}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    {isHi ? 'हल:' : 'Resolved:'} {panchayatSnapshot.complaints.filter((c) => c.status === 'Resolved').length}
                  </span>
                </div>
              </div>
              <Link
                to="/panchayat"
                className="inline-flex items-center justify-center gap-1 w-full py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors"
              >
                {isHi ? '+ शिकायत दर्ज करें / ट्रैक करें' : '+ File / Track Complaint'}
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 4. Weather & Live Mandi Rates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <WeatherWidget className="lg:col-span-1" />
        <MandiWidget className="lg:col-span-2" />
      </div>

      {/* 5. Local Fuel & Gold/Silver Rates */}
      <FuelMetalWidget />

      {/* 6. District News & Government Schemes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <DistrictNews />
        <FeaturedSchemes />
      </div>

      {/* 7. Local Jobs & Local Krishi Marketplace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <LocalJobs />
        <LocalMarketplace />
      </div>

      {/* 8. Official Govt Quick Portals */}
      <QuickServices />

      {/* 8B. Village Essentials Section */}
      <section className="bg-card rounded-2xl border border-border shadow-xs p-3.5">
        <header className="flex items-center justify-between pb-2 mb-2.5 border-b border-border/60">
          <div>
            <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-orange-500" />
              {isHi ? 'गाँव की आवश्यक सेवाएं' : 'Village Essentials'}
            </h3>
            <p className="text-[10px] text-muted-foreground">
              {isHi ? 'स्थानीय दुकानें, आस-पास मैप, खोया-पाया और पशु बाज़ार' : 'Local directory, nearby services map, lost & found, and cattle market'}
            </p>
          </div>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Link
            to="/village-directory"
            className="group flex items-center gap-2.5 p-2.5 bg-slate-50/80 hover:bg-accent dark:bg-slate-900/40 border border-border/60 hover:border-orange-400/50 rounded-xl transition-all active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Store className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{isHi ? 'गाँव डायरेक्टरी' : 'Village Directory'}</div>
              <div className="text-[10px] text-muted-foreground truncate">{isHi ? 'दुकानें, CSC व डॉक्टर' : 'Shops, CSC & doctors'}</div>
            </div>
          </Link>

          <Link
            to="/nearby-services"
            className="group flex items-center gap-2.5 p-2.5 bg-slate-50/80 hover:bg-accent dark:bg-slate-900/40 border border-border/60 hover:border-sky-400/50 rounded-xl transition-all active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{isHi ? 'आस-पास मैप' : 'Nearby Map'}</div>
              <div className="text-[10px] text-muted-foreground truncate">{isHi ? 'नजदीकी सेवाएं देखें' : 'Find providers on map'}</div>
            </div>
          </Link>

          <Link
            to="/lost-found"
            className="group flex items-center gap-2.5 p-2.5 bg-slate-50/80 hover:bg-accent dark:bg-slate-900/40 border border-border/60 hover:border-amber-400/50 rounded-xl transition-all active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Search className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{isHi ? 'खोया-पाया' : 'Lost & Found'}</div>
              <div className="text-[10px] text-muted-foreground truncate">{isHi ? 'सूचना दर्ज या खोजें' : 'Report or recover items'}</div>
            </div>
          </Link>

          <Link
            to="/livestock-marketplace"
            className="group flex items-center gap-2.5 p-2.5 bg-slate-50/80 hover:bg-accent dark:bg-slate-900/40 border border-border/60 hover:border-emerald-400/50 rounded-xl transition-all active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sprout className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{isHi ? 'पशु बाज़ार' : 'Pashu Bazaar'}</div>
              <div className="text-[10px] text-muted-foreground truncate">{isHi ? 'गाय, भैंस खरीदें-बेचें' : 'Buy & sell cattle'}</div>
            </div>
          </Link>
        </div>
      </section>

      {/* 9. Emergency Hotlines */}
      <EmergencyWidget />

      {/* 10. Optional CMS Highlight Banner */}
      {banners.length > 0 && (
        <section className="relative h-[130px] w-full overflow-hidden bg-slate-900 rounded-2xl border border-border">
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/50 to-transparent" />
          <img
            src={banners[0].imageUrl}
            alt={banners[0].title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 z-20 flex items-center px-5">
            <div className="max-w-md text-white space-y-1">
              <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/30 uppercase tracking-wider">
                {isHi ? 'गाँव अपडेट' : 'Village Update'}
              </span>
              <h2 className="text-base font-extrabold tracking-tight leading-tight">{banners[0].title}</h2>
              {banners[0].content && (
                <p className="text-[11px] text-slate-200 line-clamp-2">{banners[0].content}</p>
              )}
            </div>
          </div>
        </section>
      )}
      {/* Quick Village / Panchayat Picker Modal */}
      {locModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-card rounded-2xl border border-border w-full max-w-lg p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                {isHi ? 'अपना गाँव व ग्राम पंचायत चुनें' : 'Select Your Village & Panchayat'}
              </h3>
              <button type="button" onClick={() => setLocModalOpen(false)} className="p-1 text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <LocationSelector
              state={tempLoc.state}
              district={tempLoc.district}
              block={tempLoc.block}
              village={tempLoc.village}
              onChange={(updated) => setTempLoc(updated)}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  detectGps();
                  setLocModalOpen(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-secondary text-foreground hover:bg-secondary/80 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5 text-emerald-600" />
                {isHi ? 'GPS से ऑटो-डिटेक्ट करें' : 'Auto-Detect GPS'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFullLocation(tempLoc);
                  setLocModalOpen(false);
                }}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {isHi ? 'मेरी पंचायत सेट करें' : 'Apply Village'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
