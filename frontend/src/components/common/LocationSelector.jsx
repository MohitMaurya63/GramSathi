import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { Search, MapPin, Sliders, Check, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LocationSelector = ({
  state = '',
  district = '',
  block = '',
  village = '',
  onChange = () => {},
  required = false,
  showLabels = true,
  stacked = false,
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [mode, setMode] = useState('dropdown'); // 'dropdown' | 'search'
  const [customVillageMode, setCustomVillageMode] = useState(false);

  // Live cascading API lists
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [blocksList, setBlocksList] = useState([]);
  const [villagesList, setVillagesList] = useState([]);

  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  // Live Search Autocomplete State
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const searchContainerRef = useRef(null);

  // 1. Fetch all live Indian States on mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        setLoadingStates(true);
        const res = await api.get('/locations/states');
        setStatesList(res.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch states:', err);
      } finally {
        setLoadingStates(false);
      }
    };
    fetchStates();
  }, []);

  // 2. Fetch live Districts when State changes
  useEffect(() => {
    if (!state) {
      setDistrictsList([]);
      return;
    }
    const fetchDistricts = async () => {
      try {
        setLoadingDistricts(true);
        const res = await api.get(`/locations/districts?state=${encodeURIComponent(state)}`);
        setDistrictsList(res.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch districts:', err);
        setDistrictsList([]);
      } finally {
        setLoadingDistricts(false);
      }
    };
    fetchDistricts();
  }, [state]);

  // 3. Fetch live Blocks when District changes (India Post + Nominatim fallback)
  useEffect(() => {
    if (!district) {
      setBlocksList([]);
      return;
    }
    const fetchBlocks = async () => {
      try {
        setLoadingBlocks(true);
        const params = new URLSearchParams({ district });
        if (state) params.set('state', state);
        const res = await api.get(`/locations/blocks?${params.toString()}`);
        setBlocksList(res.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch blocks:', err);
        setBlocksList([]);
      } finally {
        setLoadingBlocks(false);
      }
    };
    fetchBlocks();
  }, [district, state]);

  // 4. Fetch live Villages as soon as District is selected (and narrow by Block when chosen)
  useEffect(() => {
    if (!district) {
      setVillagesList([]);
      return;
    }
    const fetchVillages = async (retry = 0) => {
      try {
        setLoadingVillages(true);
        const params = new URLSearchParams({ district });
        if (state) params.set('state', state);
        if (block) params.set('block', block);
        const res = await api.get(`/locations/villages?${params.toString()}`);
        const list = res.data?.data || [];
        if (list.length === 0 && retry < 1) {
          return fetchVillages(retry + 1);
        }
        setVillagesList(list);
      } catch (err) {
        if (retry < 1) {
          return fetchVillages(retry + 1);
        }
        console.error('Failed to fetch villages:', err);
        setVillagesList([]);
      } finally {
        setLoadingVillages(false);
      }
    };
    fetchVillages();
  }, [district, state, block]);

  useEffect(() => {
    if (village && block && district && state) {
      setSearchQuery(`${village}, ${block}, ${district}, ${state}`);
    } else if (!village && !block && !district && !state) {
      setSearchQuery('');
    }
  }, [state, district, block, village]);

  // Live India Post Search Autocomplete
  useEffect(() => {
    if (mode !== 'search' || !searchQuery || searchQuery.trim().length < 2 || searchQuery.includes(',')) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        setLoadingSuggestions(true);
        const response = await api.get(`/locations/search?query=${encodeURIComponent(searchQuery.trim())}`);
        setSuggestions(Array.isArray(response.data) ? response.data : []);
        setShowSuggestions(true);
      } catch (err) {
        console.error('Location search failed:', err);
      } finally {
        setLoadingSuggestions(false);
      }
    }, 350);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, mode]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleStateChange = (e) => {
    onChange({ state: e.target.value, district: '', block: '', village: '' });
  };

  const handleDistrictChange = (e) => {
    onChange({ state, district: e.target.value, block: '', village: '' });
  };

  const handleBlockChange = (e) => {
    onChange({ state, district, block: e.target.value, village: '' });
  };

  const handleVillageChange = (e) => {
    const val = e.target.value;
    if (val === '__custom__') {
      setCustomVillageMode(true);
      onChange({ state, district, block, village: '' });
      return;
    }
    onChange({ state, district, block, village: val });
  };

  const handleSelectSuggestion = (item) => {
    onChange({
      state: item.state,
      district: item.district,
      block: item.block,
      village: item.village,
    });
    setSearchQuery(item.fullPath);
    setShowSuggestions(false);
  };

  return (
    <div className="space-y-2.5">
      {/* Compact Mode Toggle */}
      <div className="flex items-center p-0.5 bg-secondary rounded-lg border border-border/60">
        <button
          type="button"
          onClick={() => setMode('dropdown')}
          className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer whitespace-nowrap ${
            mode === 'dropdown'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sliders className="w-3 h-3 shrink-0" />
          {isHi ? 'ड्रॉपडाउन' : 'Dropdown'}
        </button>
        <button
          type="button"
          onClick={() => setMode('search')}
          className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer whitespace-nowrap ${
            mode === 'search'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Search className="w-3 h-3 shrink-0" />
          {isHi ? 'खोजें' : 'Search'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'dropdown' ? (
          <motion.div
            key="dropdown-mode"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className={stacked ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2'}
          >
            {/* State */}
            <div>
              {showLabels && <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wide">{isHi ? 'राज्य' : 'State'}</label>}
              <div className="relative">
                <select
                  value={state}
                  onChange={handleStateChange}
                  required={required}
                  disabled={loadingStates}
                  className="w-full pl-2 pr-6 py-1.5 bg-background border border-border rounded-lg text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 appearance-none transition-all cursor-pointer font-medium truncate"
                >
                  <option value="">{loadingStates ? (isHi ? 'लोड हो रहा है...' : 'Loading...') : (isHi ? 'सभी राज्य' : 'All States')}</option>
                  {statesList.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* District */}
            <div>
              {showLabels && <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wide">{isHi ? 'जिला' : 'District'}</label>}
              <div className="relative">
                <select
                  value={district}
                  onChange={handleDistrictChange}
                  required={required}
                  disabled={!state || loadingDistricts}
                  className="w-full pl-2 pr-6 py-1.5 bg-background border border-border rounded-lg text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer font-medium truncate"
                >
                  <option value="">{loadingDistricts ? (isHi ? 'लोड हो रहा है...' : 'Loading...') : (isHi ? 'सभी जिले' : 'All Districts')}</option>
                  {district && !districtsList.includes(district) && (
                    <option value={district}>{district}</option>
                  )}
                  {districtsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* Block */}
            <div>
              {showLabels && <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wide">{isHi ? 'ब्लॉक' : 'Block'}</label>}
              <div className="relative">
                <select
                  value={block}
                  onChange={handleBlockChange}
                  required={required}
                  disabled={!district || loadingBlocks}
                  className="w-full pl-2 pr-6 py-1.5 bg-background border border-border rounded-lg text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer font-medium truncate"
                >
                  <option value="">{loadingBlocks ? (isHi ? 'लोड हो रहा है...' : 'Loading...') : (isHi ? 'सभी ब्लॉक' : 'All Blocks')}</option>
                  {block && !blocksList.includes(block) && (
                    <option value={block}>{block}</option>
                  )}
                  {blocksList.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* Village */}
            <div>
              <div className="flex items-center justify-between mb-1">
                {showLabels && <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide">{isHi ? 'गाँव' : 'Village'}</label>}
                {district && (
                  <button
                    type="button"
                    onClick={() => setCustomVillageMode(prev => !prev)}
                    className="text-[10px] font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    {customVillageMode ? (isHi ? '↩ ड्रॉपडाउन सूची' : '↩ Dropdown List') : (isHi ? '+ स्वयं लिखें' : '+ Type Custom')}
                  </button>
                )}
              </div>
              {customVillageMode ? (
                <input
                  type="text"
                  value={village}
                  onChange={(e) => onChange({ state, district, block, village: e.target.value })}
                  required={required}
                  placeholder={isHi ? 'गाँव / पुरवा का नाम लिखें...' : 'Enter village / purwa name...'}
                  className="w-full px-2.5 py-1.5 bg-background border border-emerald-500/60 rounded-lg text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 font-medium"
                />
              ) : (
                <div className="relative">
                  <select
                    value={village}
                    onChange={handleVillageChange}
                    required={required}
                    disabled={!district || loadingVillages}
                    className="w-full pl-2 pr-6 py-1.5 bg-background border border-border rounded-lg text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 appearance-none disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer font-medium truncate"
                  >
                    <option value="">{loadingVillages ? (isHi ? 'लोड हो रहा है...' : 'Loading...') : (isHi ? 'सभी गाँव' : 'All Villages')}</option>
                    {village && !villagesList.includes(village) && (
                      <option value={village}>{village}</option>
                    )}
                    {villagesList.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                    <option value="__custom__">{isHi ? '+ सूची में नहीं? गाँव का नाम लिखें' : '+ Not listed? Type Village Name'}</option>
                  </select>
                  <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="search-mode"
            ref={searchContainerRef}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="relative"
          >
            {showLabels && <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wide">{isHi ? 'गाँव / डाकघर खोजें' : 'Search Village / Post Office'}</label>}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder={isHi ? 'गाँव या शहर लिखें (जैसे गोंडा, रामपुर)...' : 'Type village or city (e.g. Gonda, Rampur)...'}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value) {
                    onChange({ state: '', district: '', block: '', village: '' });
                  }
                }}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            {showSuggestions && (
              <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-xl shadow-lg max-h-48 overflow-y-auto thin-scrollbar">
                {loadingSuggestions ? (
                  <div className="p-2.5 text-center text-[11px] text-muted-foreground">{isHi ? 'इंडिया पोस्ट में खोज रहे हैं...' : 'Searching India Post...'}</div>
                ) : suggestions.length > 0 ? (
                  suggestions.map((item, idx) => (
                    <button
                      key={`${item.village}-${idx}`}
                      type="button"
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full text-left px-2.5 py-2 hover:bg-accent flex items-center justify-between gap-2 border-b border-border/40 last:border-b-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-foreground truncate">{item.village}</div>
                          <div className="text-[9px] text-muted-foreground truncate">
                            {item.block}, {item.district}, {item.state}
                          </div>
                        </div>
                      </div>
                      {village === item.village && district === item.district && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </button>
                  ))
                ) : (
                  <div className="p-2.5 text-center text-[11px] text-muted-foreground">{isHi ? 'कोई मिलता-जुलता गाँव नहीं मिला।' : 'No matching villages found.'}</div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LocationSelector;
