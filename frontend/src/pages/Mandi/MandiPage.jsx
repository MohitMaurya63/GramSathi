import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, RefreshCw, AlertCircle, Bell, Trash2, X, Wheat,
  TrendingUp, MapPin, RotateCcw, ChevronLeft, ChevronRight, Sparkles
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MANDI_CROP_OPTIONS } from '../../utils/indianCrops';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { toast } from 'react-hot-toast';
import { useLocationContext } from '../../context/LocationContext';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

const getMspForCrop = (cropName = '', mspMap = {}) => {
  const lower = cropName.toLowerCase();
  for (const [k, v] of Object.entries(mspMap || {})) {
    if (lower.includes(k)) return Number(v) || null;
  }
  return null;
};

const QUICK_CHIPS = [
  { en: 'All Crops', hi: 'सभी फसलें', value: '' },
  { en: 'Wheat (गेहूं)', hi: 'गेहूं', value: 'Wheat' },
  { en: 'Paddy (धान)', hi: 'धान', value: 'Paddy' },
  { en: 'Potato (आलू)', hi: 'आलू', value: 'Potato' },
  { en: 'Onion (प्याज)', hi: 'प्याज', value: 'Onion' },
  { en: 'Tomato (टमाटर)', hi: 'टमाटर', value: 'Tomato' },
  { en: 'Mustard (सरसों)', hi: 'सरसों', value: 'Mustard' },
  { en: 'Green Chilli (मिर्च)', hi: 'हरी मिर्च', value: 'Green Chilli' },
];

const MandiPage = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  const {
    state: stateFilter,
    district: districtFilter,
    statesList,
    districtsList,
    setState: setStateFilter,
    setDistrict: setDistrictFilter,
  } = useLocationContext();

  const [mspMap, setMspMap] = useState({});

  const [records, setRecords] = useState([]);
  const [dataSource, setDataSource] = useState('AGMARKNET');
  const [scopeFallback, setScopeFallback] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Sort States
  const [cropFilter, setCropFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [page, setPage] = useState(1);

  // Dynamic Crops List (always keeps All Crops at index 0)
  const [crops, setCrops] = useState(MANDI_CROP_OPTIONS);

  // Price Alerts States
  const [alertsList, setAlertsList] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [alertType, setAlertType] = useState('above');
  const [submittingAlert, setSubmittingAlert] = useState(false);

  useEffect(() => {
    document.title = isHi
      ? 'आज का मंडी भाव | ग्राम साथी'
      : "Today's Crop Mandi Rates (आज का मंडी भाव) | GramSathi";
  }, [isHi]);

  useEffect(() => {
    api.get('/ai/crops')
      .then((res) => {
        const list = res.data?.crops || [];
        if (list.length > 0) {
          setCrops([
            { value: '', label: isHi ? 'सभी फसलें' : 'All Crops (सभी फसलें)' },
            ...list.map((c) => ({ value: c.english, label: c.name })),
          ]);
        }
      })
      .catch(() => { });
    api.get('/dashboard/msp')
      .then((res) => {
        if (res.data?.data && typeof res.data.data === 'object') setMspMap(res.data.data);
      })
      .catch(() => { });
  }, [isHi]);

  // Debounce search typing
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchRates = async (targetPage = page) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (stateFilter) params.set('state', stateFilter);
      if (districtFilter) params.set('district', districtFilter);
      if (cropFilter) params.set('crop', cropFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      params.set('page', String(targetPage));
      params.set('limit', '25');

      const response = await api.get(`/dashboard/mandi?${params.toString()}`);
      setRecords(response.data?.data || []);
      if (response.data?.source) setDataSource(response.data.source);
      setScopeFallback(response.data?.scopeFallback || null);
      if (response.data?.pagination) setPagination(response.data.pagination);
    } catch (err) {
      console.error('Failed to fetch Mandi rates:', err);
      setError(isHi ? 'मंडी भाव लोड करने में समस्या आई। कृपया पुनः प्रयास करें।' : 'Mandi rates update failed. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/mandi-alerts');
      setAlertsList(Array.isArray(response.data) ? response.data : []);
    } catch {
      setAlertsList([]);
    }
  };

  useEffect(() => {
    fetchRates(page);
  }, [stateFilter, districtFilter, cropFilter, debouncedSearch, page]);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleResetFilters = () => {
    setCropFilter('');
    setSearch('');
    setDebouncedSearch('');
    setSortBy('default');
    setPage(1);
  };

  const handleOpenAlertModal = (cropName) => {
    setSelectedCrop(cropName);
    setTargetPrice('');
    setAlertType('above');
    setIsModalOpen(true);
  };

  const handleSaveAlert = async (e) => {
    e.preventDefault();
    if (!targetPrice) {
      toast.error(isHi ? 'कृपया लक्ष्य भाव दर्ज करें' : 'Target price is required');
      return;
    }

    setSubmittingAlert(true);
    try {
      await api.post('/mandi-alerts', {
        cropName: selectedCrop,
        targetPrice,
        alertType,
      });
      toast.success(isHi ? 'मंडी प्राइस अलर्ट सेव हो गया!' : 'Mandi price alert registered!');
      setIsModalOpen(false);
      fetchAlerts();
    } catch {
      toast.error(isHi ? 'अलर्ट सेव करने के लिए लॉगिन करें।' : 'Please login to register a price alert.');
    } finally {
      setSubmittingAlert(false);
    }
  };

  const handleDeleteAlert = async (id) => {
    try {
      await api.delete(`/mandi-alerts/${id}`);
      toast.success(isHi ? 'प्राइस अलर्ट हटाया गया' : 'Price alert deleted');
      fetchAlerts();
    } catch {
      toast.error(isHi ? 'अलर्ट हटाने में त्रुटि' : 'Failed to delete price alert.');
    }
  };

  const sortedRecords = useMemo(() => {
    const list = [...records];
    if (sortBy === 'price_desc') return list.sort((a, b) => (Number(b.modalPrice) || 0) - (Number(a.modalPrice) || 0));
    if (sortBy === 'price_asc') return list.sort((a, b) => (Number(a.modalPrice) || 0) - (Number(b.modalPrice) || 0));
    if (sortBy === 'name_asc') return list.sort((a, b) => (a.cropName || '').localeCompare(b.cropName || ''));
    return list;
  }, [records, sortBy]);

  const stats = useMemo(() => {
    if (!records.length) return { top: null, avgModal: 0, uniqueMandis: 0 };
    let top = records[0];
    let sum = 0;
    const mandis = new Set();
    records.forEach((r) => {
      const m = Number(r.modalPrice) || 0;
      sum += m;
      if (m > (Number(top.modalPrice) || 0)) top = r;
      if (r.marketName) mandis.add(r.marketName);
    });
    return {
      top,
      avgModal: Math.round(sum / records.length),
      uniqueMandis: mandis.size,
    };
  }, [records]);

  const activeAlertsCount = alertsList.filter((a) => a.status === 'active').length;

  return (
    <div className="space-y-3 text-left">
      {/* Unified Compact Header */}
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Wheat className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-extrabold text-foreground leading-tight">
                {isHi ? 'आज का मंडी भाव (लाइव दरें)' : "Today's Crop Mandi Rates (आज का मंडी भाव)"}
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                <Sparkles className="w-2.5 h-2.5" /> {isHi ? 'एगमार्कनेट लाइव' : dataSource}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-emerald-500" />
              {isHi
                ? `कृषि मंडियों के ताज़ा थोक भाव (${[districtFilter, stateFilter].filter(Boolean).join(', ') || 'संपूर्ण भारत'})`
                : `Live wholesale prices across ${[districtFilter, stateFilter].filter(Boolean).join(', ') || 'All India'}`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fetchRates(page)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary hover:bg-accent text-xs font-bold text-foreground rounded-xl border border-border transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin text-emerald-600' : ''} />
          {isHi ? 'भाव रिफ्रेश करें' : 'Refresh Rates'}
        </button>
      </header>

      {/* Dynamic Stats Strip (4 KPI Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-card border border-emerald-500/20 p-3.5 rounded-2xl shadow-xs">
          <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> {isHi ? 'आज का सबसे ऊँचा भाव' : 'Highest Rate Today'}
          </div>
          <p className="text-sm font-black text-foreground mt-1 truncate">
            {stats.top ? stats.top.cropName : loading ? (isHi ? 'लोड हो रहा है...' : 'Loading...') : '—'}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
            {stats.top
              ? `₹${stats.top.modalPrice}/${isHi ? 'क्विंटल' : 'qtl'} (₹${(stats.top.modalPrice / 100).toFixed(1)}/${isHi ? 'किग्रा' : 'kg'})`
              : (isHi ? 'कोई डेटा नहीं' : 'No data')}
          </span>
        </div>

        <div className="bg-card border border-sky-500/20 p-3.5 rounded-2xl shadow-xs">
          <div className="text-[10px] font-bold text-sky-700 dark:text-sky-400 uppercase tracking-wide">
            {isHi ? 'औसत मंडी भाव' : 'Average Modal Price'}
          </div>
          <p className="text-sm font-black text-foreground mt-1">
            {stats.avgModal ? `₹${stats.avgModal} / ${isHi ? 'क्विंटल' : 'qtl'}` : '—'}
          </p>
          <span className="text-[11px] text-muted-foreground font-medium block mt-0.5">
            {stats.avgModal
              ? `≈ ₹${(stats.avgModal / 100).toFixed(1)} ${isHi ? 'प्रति किग्रा' : 'per kg'}`
              : (isHi ? 'फ़िल्टर परिणामों का औसत' : 'Across filtered results')}
          </span>
        </div>

        <div className="bg-card border border-indigo-500/20 p-3.5 rounded-2xl shadow-xs">
          <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wide">
            {isHi ? 'मंडियां व रिकॉर्ड' : 'Mandis & Records'}
          </div>
          <p className="text-sm font-black text-foreground mt-1 truncate">
            {stats.uniqueMandis} {isHi ? 'मंडियां' : 'Mandis'} ({pagination.total || records.length})
          </p>
          <span className="text-[11px] text-muted-foreground font-medium block mt-0.5 truncate">
            {isHi ? 'राज्य' : 'Region'}: {stateFilter || (isHi ? 'भारत' : 'India')}
          </span>
        </div>

        <div className="bg-card border border-amber-500/20 p-3.5 rounded-2xl shadow-xs">
          <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1">
            <Bell className="w-3 h-3" /> {isHi ? 'मेरे प्राइस अलर्ट' : 'My Price Alerts'}
          </div>
          <p className="text-sm font-black text-foreground mt-1">
            {activeAlertsCount} {isHi ? 'सक्रिय' : 'Active'}
          </p>
          <span className="text-[11px] text-muted-foreground font-medium block mt-0.5">
            {isHi ? 'कुल रजिस्टर्ड' : 'Total registered'}: {alertsList.length}
          </span>
        </div>
      </div>

      {/* Unified Single-Row Filter Bar + Quick Crop Chips */}
      <div className="bg-card p-3 rounded-2xl border border-border shadow-xs space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
          <div className="relative lg:col-span-4">
            <input
              type="text"
              value={search}
              placeholder={isHi ? 'फसल या मंडी का नाम खोजें...' : 'Search crop or mandi name...'}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-background text-xs text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <div className="lg:col-span-3">
            <select
              value={cropFilter}
              onChange={(e) => { setCropFilter(e.target.value); setPage(1); }}
              className="w-full px-3 py-2 bg-background text-xs font-semibold text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              {crops.map((c) => (
                <option key={c.value || 'all'} value={c.value}>
                  {c.value === '' && isHi ? 'सभी फसलें' : c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={stateFilter}
              onChange={(e) => { setStateFilter(e.target.value); setPage(1); }}
              className="w-full px-3 py-2 bg-background text-xs font-semibold text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              {statesList.length > 0 ? statesList.map((s) => (
                <option key={s} value={s}>{s}</option>
              )) : <option value={stateFilter}>{stateFilter || (isHi ? 'राज्य चुनें' : 'Select State')}</option>}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={districtFilter}
              onChange={(e) => { setDistrictFilter(e.target.value); setPage(1); }}
              className="w-full px-3 py-2 bg-background text-xs font-semibold text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              {districtsList.length > 0 ? districtsList.map((d) => (
                <option key={d} value={d}>{d}</option>
              )) : <option value={districtFilter}>{districtFilter || (isHi ? 'सभी ज़िले' : 'All Districts')}</option>}
            </select>
          </div>

          <div className="lg:col-span-1 flex items-center gap-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              title={isHi ? 'क्रमबद्ध करें' : 'Sort Rates'}
              className="w-full px-2 py-2 bg-background text-xs font-semibold text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="default">{isHi ? 'क्रम' : 'Sort'}</option>
              <option value="price_desc">{isHi ? 'अधिक ₹' : 'High ₹'}</option>
              <option value="price_asc">{isHi ? 'कम ₹' : 'Low ₹'}</option>
              <option value="name_asc">A–Z</option>
            </select>
          </div>
        </div>

        {/* Quick Crop Filter Chips */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_CHIPS.map((chip) => {
              const active = cropFilter.toLowerCase() === chip.value.toLowerCase();
              return (
                <button
                  key={chip.en}
                  type="button"
                  onClick={() => { setCropFilter(chip.value); setPage(1); }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer ${active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-secondary/70 text-foreground border-border hover:border-emerald-400'
                    }`}
                >
                  {isHi ? chip.hi : chip.en}
                </button>
              );
            })}
          </div>

          {(cropFilter || search || sortBy !== 'default') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-400 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" /> {isHi ? 'रीसेट' : 'Reset'}
            </button>
          )}
        </div>
      </div>

      {/* District/State Fallback Transparency Banner */}
      {!loading && records.length > 0 && scopeFallback && (
        <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>
            {scopeFallback === 'state' ? (
              isHi ? (
                <>
                  <strong>{districtFilter || 'चयनित ज़िले'}</strong> की मंडी में आज इस फसल का भाव दर्ज नहीं हुआ है — <strong>{stateFilter}</strong> की नज़दीकी मंडियों के ताज़ा भाव दिखाए जा रहे हैं।
                </>
              ) : (
                <>
                  <strong>{districtFilter || 'Selected district'}</strong> mandi mein aaj is fasal ka rate report nahi hua hai — <strong>{stateFilter}</strong> ki nearby mandiyon ke live rates dikhaye ja rahe hain.
                </>
              )
            ) : (
              isHi ? (
                <>
                  <strong>{stateFilter || 'चयनित राज्य'}</strong> में आज इस फसल का भाव दर्ज नहीं हुआ है — <strong>संपूर्ण भारत</strong> की लाइव मंडियों के भाव दिखाए जा रहे हैं।
                </>
              ) : (
                <>
                  <strong>{stateFilter || 'Selected state'}</strong> mein aaj is fasal ka rate report nahi hua hai — <strong>All India</strong> ki live mandiyon ke rates dikhaye ja rahe hain.
                </>
              )
            )}
          </span>
        </div>
      )}

      {/* Mandi Rate vs Govt MSP Comparison Chart */}
      {!loading && !error && sortedRecords.length > 0 && (() => {
        const hasMsp = Object.keys(mspMap).length > 0;
        const chartData = sortedRecords.slice(0, 8).map((item) => ({
          name: `${(item.cropName || '').slice(0, 12)} (${(item.marketName || '').slice(0, 8)})`,
          modal: Number(item.modalPrice) || 0,
          msp: getMspForCrop(item.cropName, mspMap) || 0,
        }));
        return (
          <div className="bg-card rounded-2xl border border-border p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                {hasMsp
                  ? (isHi ? 'मंडी भाव बनाम सरकारी MSP तुलना (₹/क्विंटल)' : 'Mandi Modal Rate vs Govt MSP Comparison (₹/Qtl)')
                  : (isHi ? 'प्रमुख मंडियों के लाइव भाव (₹/क्विंटल)' : 'Live Mandi Modal Rates (₹/Qtl)')}
              </h3>
              <span className="text-[10px] text-muted-foreground font-semibold">
                {isHi ? `शीर्ष ${chartData.length} मंडियाँ` : `Top ${chartData.length} Mandis`}
              </span>
            </div>
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="modal" name={isHi ? 'मंडी भाव (₹)' : 'Mandi Rate (₹)'} fill="#059669" radius={[4, 4, 0, 0]} />
                  {hasMsp && <Bar dataKey="msp" name={isHi ? 'सरकारी MSP (₹)' : 'Govt MSP (₹)'} fill="#f59e0b" radius={[4, 4, 0, 0]} />}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })()}

      {/* Live Mandi Rates Table */}
      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3 p-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex justify-between items-center animate-pulse gap-4">
                  <div className="h-5 bg-secondary rounded w-1/4" />
                  <div className="h-5 bg-secondary rounded w-1/5" />
                  <div className="h-5 bg-secondary rounded w-1/6" />
                  <div className="h-5 bg-secondary rounded w-1/4" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col justify-center items-center text-center p-10 text-rose-500">
              <AlertCircle className="w-9 h-9 mb-2" />
              <span className="text-sm font-semibold">{error}</span>
            </div>
          ) : sortedRecords.length === 0 ? (
            <div className="text-center p-12 text-muted-foreground space-y-2">
              <Wheat className="w-8 h-8 mx-auto text-muted-foreground/50" />
              <p className="text-sm font-bold text-foreground">
                {isHi ? 'इस फ़िल्टर के लिए कोई फसल भाव नहीं मिला।' : 'No commodities found matching your filter.'}
              </p>
              <p className="text-xs">
                {isHi ? 'कृपया फ़िल्टर हटाकर देखें या दूसरा ज़िला चुनें।' : 'Try clearing crop filter or selecting another district.'}
              </p>
              {(cropFilter || search) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  {isHi ? 'सभी फसलें दिखाएं' : 'Show All Crops'}
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border font-extrabold text-[11px] text-muted-foreground uppercase bg-secondary/60">
                  <th className="py-3 px-4">{isHi ? 'फसल का नाम' : 'Commodity (फसल)'}</th>
                  <th className="py-3 px-4">{isHi ? 'मंडी भाव (मुख्य)' : 'Modal Price'}</th>
                  <th className="py-3 px-4">{isHi ? 'न्यूनतम – अधिकतम' : 'Min – Max Range'}</th>
                  <th className="py-3 px-4">{isHi ? 'मंडी व ज़िला' : 'Market & District'}</th>
                  <th className="py-3 px-4 text-right">{isHi ? 'अलर्ट' : 'Alert'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sortedRecords.map((item, idx) => {
                  const hasAlert = alertsList.some(
                    (a) => a.cropName?.toLowerCase() === item.cropName?.toLowerCase() && a.status === 'active'
                  );
                  const perKg = ((Number(item.modalPrice) || 0) / 100).toFixed(1);
                  return (
                    <tr key={item._id || idx} className="hover:bg-accent/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <Wheat className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <p className="font-bold text-foreground text-xs sm:text-sm leading-tight">{item.cropName}</p>
                            {item.date && (
                              <p className="text-[10px] text-muted-foreground">
                                {isHi ? 'दर्ज: ' : 'Reported: '}
                                {new Date(item.date).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { day: '2-digit', month: 'short' })}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm">
                          ₹{item.modalPrice}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium"> /{isHi ? 'क्विंटल' : 'qtl'}</span>
                        <span className="block text-[10px] font-bold text-muted-foreground">
                          ₹{perKg} / {isHi ? 'किग्रा' : 'kg'}
                        </span>
                        {(() => {
                          const msp = getMspForCrop(item.cropName, mspMap);
                          if (!msp || !item.modalPrice) return null;
                          const diff = Number(item.modalPrice) - msp;
                          return (
                            <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              diff >= 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                            }`}>
                              MSP ₹{msp} ({diff >= 0 ? `+₹${diff}` : `-₹${Math.abs(diff)}`})
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary text-foreground font-semibold text-[11px]">
                          ₹{item.minPrice} – ₹{item.maxPrice}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground font-medium text-xs">
                        <span className="text-foreground font-semibold block">{item.marketName}</span>
                        <span className="text-[10px]">
                          {[item.district, item.state || stateFilter].filter(Boolean).join(', ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenAlertModal(item.cropName)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${hasAlert
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : 'bg-secondary hover:bg-amber-500/10 text-muted-foreground hover:text-amber-600'
                            }`}
                          title={hasAlert ? (isHi ? 'अलर्ट सक्रिय है' : 'Alert Active') : (isHi ? 'भाव अलर्ट लगाएं' : 'Set Price Alert')}
                        >
                          <Bell size={13} />
                          <span className="hidden sm:inline">
                            {hasAlert ? (isHi ? 'सक्रिय' : 'Active') : (isHi ? 'अलर्ट' : 'Alert')}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-border bg-secondary/30 text-xs">
            <span className="text-muted-foreground font-medium">
              {isHi
                ? <>पृष्ठ <strong className="text-foreground">{pagination.page}</strong> / <strong className="text-foreground">{pagination.pages}</strong> (कुल {pagination.total} रिकॉर्ड)</>
                : <>Page <strong className="text-foreground">{pagination.page}</strong> of <strong className="text-foreground">{pagination.pages}</strong> ({pagination.total} records)</>}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-card text-foreground font-bold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {isHi ? 'पिछला' : 'Prev'}
              </button>
              <button
                type="button"
                disabled={page >= pagination.pages || loading}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-card text-foreground font-bold disabled:opacity-40 cursor-pointer"
              >
                {isHi ? 'अगला' : 'Next'} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Alerts Panel List */}
      {alertsList.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <h3 className="font-bold text-foreground text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-amber-500" /> {isHi ? 'मेरे रजिस्टर्ड प्राइस अलर्ट' : 'My Registered Price Alerts'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {alertsList.map((alert) => (
              <div
                key={alert._id}
                className="border border-border bg-secondary/30 rounded-xl p-3.5 flex justify-between items-center"
              >
                <div>
                  <h4 className="font-bold text-foreground text-xs sm:text-sm">{alert.cropName}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isHi ? (
                      <>
                        जब भाव <span className="font-semibold text-sky-600">{alert.alertType === 'above' ? 'ऊपर जाए' : 'नीचे आए'}</span> ₹{alert.targetPrice}/क्विंटल
                      </>
                    ) : (
                      <>
                        Trigger when price is <span className="font-semibold text-sky-600">{alert.alertType}</span> ₹{alert.targetPrice}/qtl
                      </>
                    )}
                  </p>
                  <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full mt-1.5 ${alert.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'bg-secondary text-muted-foreground'
                    }`}>
                    {alert.status === 'active' ? (isHi ? 'सक्रिय' : 'ACTIVE') : alert.status.toUpperCase()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAlert(alert._id)}
                  className="text-muted-foreground hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Price Alert Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="bg-card rounded-3xl shadow-xl border border-border max-w-sm w-full p-6 relative z-10 animate-in fade-in zoom-in duration-200">
            <header className="flex justify-between items-center mb-5">
              <h3 className="text-base font-extrabold text-foreground">
                {isHi ? 'मंडी प्राइस अलर्ट सेट करें' : 'Set Mandi Price Alert'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleSaveAlert} className="space-y-4">
              <div className="bg-secondary/60 p-3 rounded-xl border border-border text-xs text-foreground font-bold">
                {isHi ? 'चयनित फसल' : 'Crop selected'}: {selectedCrop}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  {isHi ? 'अलर्ट शर्त' : 'Condition (शर्त)'}
                </label>
                <div className="flex bg-secondary p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setAlertType('above')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${alertType === 'above'
                        ? 'bg-background text-emerald-600 shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {isHi ? 'ऊपर जाने पर' : 'Rises Above (ऊपर)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertType('below')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${alertType === 'below'
                        ? 'bg-background text-emerald-600 shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {isHi ? 'नीचे जाने पर' : 'Falls Below (नीचे)'}
                  </button>
                </div>
              </div>

              <Input
                label={isHi ? 'लक्ष्य भाव (₹ प्रति क्विंटल)' : 'Target Price in ₹ per Quintal'}
                type="number"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={isHi ? 'जैसे: 2600' : 'e.g. 2600'}
                required
              />

              <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
                <Button onClick={() => setIsModalOpen(false)} variant="cancel" type="button">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" isLoading={submittingAlert} disabled={submittingAlert}>
                  {isHi ? 'अलर्ट सेव करें' : 'Save Alert'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MandiPage;
