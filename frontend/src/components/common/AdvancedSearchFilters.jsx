import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Filter, Search, RotateCcw, Star, LocateFixed, ArrowUpDown, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import LocationSelector from './LocationSelector';
import { useLocationContext } from '../../context/LocationContext';

const RATING_OPTIONS = [
  { label: 'Any', value: 0 },
  { label: '3★+', value: 3 },
  { label: '4★+', value: 4 },
  { label: '4.5★+', value: 4.5 },
];

const PRICE_PRESETS = [
  { label: 'All', min: 0, max: 5000 },
  { label: '≤ ₹500', min: 0, max: 500 },
  { label: '≤ ₹1,500', min: 0, max: 1500 },
];

const AdvancedSearchFilters = ({ filters, setFilters, onSearch, priceLabel }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const displayPriceLabel = priceLabel ?? (isHi ? 'दर सीमा (₹)' : 'Rate Range (₹)');
  const { user } = useSelector((s) => s.auth);
  const { setState: setCtxState, setDistrict: setCtxDistrict, setCoords } = useLocationContext();
  const [locating, setLocating] = useState(false);

  const activeCount = [
    filters.state,
    filters.district,
    filters.block,
    filters.village,
    filters.isAvailable === true || filters.isAvailable === 'true',
    (filters.minRating || 0) > 0,
    (filters.minPrice || 0) > 0 || (filters.maxPrice && filters.maxPrice < 5000),
    filters.sortBy && filters.sortBy !== 'default',
  ].filter(Boolean).length;

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handlePriceChange = (e, type) => {
    const val = parseInt(e.target.value, 10) || 0;
    setFilters((prev) => ({
      ...prev,
      [type === 'min' ? 'minPrice' : 'maxPrice']: val,
    }));
  };

  const applyMyLocation = async () => {
    setLocating(true);

    const applyValues = (st, dist, blk = '', vil = '', label = '') => {
      setFilters((prev) => ({
        ...prev,
        state: st || prev.state,
        district: dist || prev.district,
        block: blk,
        village: vil,
      }));
      if (st) setCtxState(st);
      if (dist) setCtxDistrict(dist);
      toast.success(
        isHi
          ? `स्थान सेट: ${label || [vil, dist, st].filter(Boolean).join(', ')}`
          : `Location set: ${label || [vil, dist, st].filter(Boolean).join(', ')}`
      );
      setTimeout(() => onSearch(), 50);
    };

    // 1. Try real Browser GPS -> Reverse Geocode first
    if ('geolocation' in navigator) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 7000 })
        );
        const { latitude: lat, longitude: lon } = pos.coords;
        setCoords?.({ lat, lon });
        const res = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
        );
        if (res.ok) {
          const geo = await res.json();
          const st = (geo.principalSubdivision || '').trim();
          const dist = (geo.city || geo.locality || '').replace(/\s*District$/i, '').trim();
          const vil = (geo.locality && geo.locality !== dist ? geo.locality : '').trim();
          if (st || dist) {
            applyValues(st, dist, '', vil);
            setLocating(false);
            return;
          }
        }
      } catch {
        // GPS denied or timed out -> fall through to Profile / IP
      }
    }

    // 2. Fallback to logged-in user's saved Profile location
    if (user?.state || user?.district || user?.village) {
      applyValues(user.state || '', user.district || '', user.block || '', user.village || '');
      setLocating(false);
      return;
    }

    // 3. Fallback to free IP Geolocation (ipwho.is)
    try {
      const ipRes = await fetch('https://ipwho.is/');
      if (ipRes.ok) {
        const ip = await ipRes.json();
        if (ip.success && (ip.region || ip.city)) {
          applyValues(ip.region || '', ip.city || '');
          setLocating(false);
          return;
        }
      }
    } catch {}

    setLocating(false);
    toast.error(isHi ? 'स्थान का पता नहीं चल सका। कृपया मैन्युअल रूप से चुनें।' : 'Could not detect location. Please select manually.');
  };

  const clearFilters = () => {
    setFilters({
      state: '',
      district: '',
      block: '',
      village: '',
      minPrice: 0,
      maxPrice: 5000,
      minRating: 0,
      isAvailable: '',
      sortBy: 'default',
    });
    setTimeout(() => onSearch(), 0);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3.5 text-left">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-1.5 text-slate-900 dark:text-white">
          <Filter className="w-3.5 h-3.5 text-emerald-600" />
          <h2 className="text-xs font-bold uppercase tracking-wider">{isHi ? 'फ़िल्टर' : 'Filters'}</h2>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              {activeCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> {isHi ? 'रीसेट' : 'Reset'}
        </button>
      </div>

      {/* Location Section (Stacked — zero truncation!) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{isHi ? 'स्थान' : 'Location'}</span>
          <button
            type="button"
            disabled={locating}
            onClick={applyMyLocation}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer disabled:opacity-50"
          >
            {locating ? <Loader2 className="w-3 h-3 animate-spin" /> : <LocateFixed className="w-3 h-3" />}
            {locating ? (isHi ? 'खोज रहे हैं...' : 'Detecting...') : (isHi ? 'मेरा क्षेत्र' : 'My Area')}
          </button>
        </div>
        <LocationSelector
          stacked
          state={filters.state || ''}
          district={filters.district || ''}
          block={filters.block || ''}
          village={filters.village || ''}
          onChange={(updated) => {
            setFilters((prev) => ({
              ...prev,
              state: updated.state,
              district: updated.district,
              block: updated.block,
              village: updated.village,
            }));
          }}
        />
      </div>

      {/* Sort By */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
          <ArrowUpDown className="w-3 h-3" /> {isHi ? 'क्रमबद्ध करें' : 'Sort By'}
        </label>
        <select
          name="sortBy"
          value={filters.sortBy || 'default'}
          onChange={handleChange}
          className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
        >
          <option value="default">{isHi ? 'सुझावित' : 'Recommended'}</option>
          <option value="price_asc">{isHi ? 'कीमत: कम से ज़्यादा' : 'Price: Low to High'}</option>
          <option value="price_desc">{isHi ? 'कीमत: ज़्यादा से कम' : 'Price: High to Low'}</option>
          <option value="rating_desc">{isHi ? 'उच्चतम रेटिंग' : 'Highest Rated'}</option>
        </select>
      </div>

      {/* Availability Toggle */}
      <label className="flex items-center justify-between py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 cursor-pointer">
        <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{isHi ? 'केवल अभी उपलब्ध' : 'Available Now Only'}</span>
        <div className="relative">
          <input
            type="checkbox"
            name="isAvailable"
            className="sr-only"
            checked={filters.isAvailable === true || filters.isAvailable === 'true'}
            onChange={handleChange}
          />
          <div className={`block w-8 h-4.5 rounded-full transition-colors ${filters.isAvailable ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`} />
          <div className={`absolute left-0.5 top-0.5 bg-white w-3.5 h-3.5 rounded-full transition-transform ${filters.isAvailable ? 'translate-x-3.5' : ''}`} />
        </div>
      </label>

      {/* Minimum Rating (Clean 4-pill row) */}
      <div>
        <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
          {isHi ? 'न्यूनतम रेटिंग' : 'Minimum Rating'}
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {RATING_OPTIONS.map((opt) => {
            const active = (filters.minRating || 0) === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, minRating: opt.value }))}
                className={`py-1.5 rounded-lg flex items-center justify-center gap-0.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.value > 0 && <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />}
                <span>{opt.value === 0 ? (isHi ? 'कोई भी' : 'Any') : opt.label.replace('★', '')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range with Quick Presets */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
            {displayPriceLabel}
          </label>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {PRICE_PRESETS.map((p) => {
            const isSelected = (filters.minPrice || 0) === p.min && (filters.maxPrice || 5000) === p.max;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, minPrice: p.min, maxPrice: p.max }))}
                className={`py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                {p.label === 'All' ? (isHi ? 'सभी' : 'All') : p.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">₹</span>
            <input
              type="number"
              min="0"
              placeholder={isHi ? 'न्यूनतम' : 'Min'}
              className="w-full pl-6 pr-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              value={filters.minPrice || 0}
              onChange={(e) => handlePriceChange(e, 'min')}
            />
          </div>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">₹</span>
            <input
              type="number"
              min="0"
              placeholder={isHi ? 'अधिकतम' : 'Max'}
              className="w-full pl-6 pr-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              value={filters.maxPrice || 5000}
              onChange={(e) => handlePriceChange(e, 'max')}
            />
          </div>
        </div>
      </div>

      {/* Apply Action */}
      <button
        type="button"
        onClick={onSearch}
        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <Search className="w-3.5 h-3.5" /> {isHi ? 'फ़िल्टर लागू करें' : 'Apply Filters'}
      </button>
    </div>
  );
};

export default AdvancedSearchFilters;
