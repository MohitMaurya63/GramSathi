import React, { useState, useEffect } from 'react';
import { Search, Filter, RefreshCw, AlertCircle, MapPin, TrendingUp, Wheat } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { useLocationContext } from '../../context/LocationContext';
import { MANDI_CROP_OPTIONS } from '../../utils/indianCrops';

const MandiWidget = ({ className = '' }) => {
  const { t } = useTranslation();
  const {
    state: stateFilter,
    district: districtFilter,
    districtsList,
    setDistrict: setDistrictFilter,
  } = useLocationContext();
  const [records, setRecords] = useState([]);
  const [scopeFallback, setScopeFallback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sourceName, setSourceName] = useState('');

  const [cropFilter, setCropFilter] = useState('');
  const [search, setSearch] = useState('');

  const [crops, setCrops] = useState(MANDI_CROP_OPTIONS);

  useEffect(() => {
    api.get('/ai/crops')
      .then((res) => {
        const list = res.data?.crops || [];
        if (list.length > 0) {
          setCrops([
            { value: '', label: 'All Crops (सभी फसलें)' },
            ...list.map((c) => ({ value: c.english, label: c.name })),
          ]);
        }
      })
      .catch(() => { });
  }, []);

  const handleDistrictChange = (distName) => {
    setDistrictFilter(distName);
  };

  const fetchRates = async (showRefreshSpinner = false) => {
    try {
      if (showRefreshSpinner) setIsRefreshing(true);
      else setLoading(true);
      setError(null);

      let url = `/dashboard/mandi?state=${encodeURIComponent(stateFilter)}&district=${encodeURIComponent(districtFilter)}`;
      if (cropFilter) url += `&crop=${encodeURIComponent(cropFilter)}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      url += `&t=${Date.now()}`;

      const response = await api.get(url);
      const data = response.data.data || [];
      setRecords(data);
      setScopeFallback(response.data?.scopeFallback || null);
      setSourceName(response.data?.source || '');
      try {
        if (data.length > 0) {
          localStorage.setItem(`gramsathi_mandi_${districtFilter}`, JSON.stringify(data));
        }
      } catch {}
    } catch (err) {
      console.error('Failed to fetch Mandi rates:', err);
      try {
        const cached = localStorage.getItem(`gramsathi_mandi_${districtFilter}`);
        if (cached) {
          setRecords(JSON.parse(cached));
          setSourceName('Offline Cache');
          setError(null);
        } else {
          setError('Mandi rates update failed');
        }
      } catch {
        setError('Mandi rates update failed');
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, [stateFilter, districtFilter, cropFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRates();
  };

  return (
    <div className={`bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col h-full relative overflow-hidden ${className}`}>

      {/* ── Header ── */}
      <header className="flex flex-wrap justify-between items-center gap-2 border-b border-border/60 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
              <Wheat className="w-4 h-4 text-emerald-600 shrink-0" />
              Today's Mandi Rates (मंडी भाव)
            </h3>
            {sourceName && (
              <span
                className={`px-1.5 py-0.5 text-[9px] font-bold rounded-full flex items-center gap-1 uppercase ${
                  sourceName === 'AGMARKNET (data.gov.in)'
                    ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                    : sourceName === 'Offline Cache'
                      ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                      : 'bg-sky-100 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400'
                }`}
              >
                {sourceName === 'AGMARKNET (data.gov.in)' ? 'Live' : sourceName === 'Offline Cache' ? 'Offline Cache' : 'Cached'}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => fetchRates(true)}
          disabled={loading || isRefreshing}
          className="p-1.5 text-muted-foreground hover:text-foreground bg-secondary rounded-lg transition-colors cursor-pointer"
          title="Refresh Mandi Rates"
        >
          <RefreshCw size={13} className={loading || isRefreshing ? 'animate-spin text-emerald-500' : ''} />
        </button>
      </header>

      {/* ── Filters & Search Bar ── */}
      <div className="flex flex-col gap-2.5 mt-2.5 overflow-hidden flex-1">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-900/40 p-2 rounded-xl border border-border/60">

          {/* Search Input */}
          <div className="relative sm:col-span-2">
            <input
              type="text"
              value={search}
              placeholder="Search crop or market... (e.g. Aloo, Wheat)"
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-950 text-xs text-foreground border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          {/* Crop Filter */}
          <div>
            <select
              value={cropFilter}
              onChange={e => setCropFilter(e.target.value)}
              className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 text-xs font-bold text-foreground border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {crops.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* Live District Selector */}
          <div>
            <select
              value={districtFilter}
              onChange={e => handleDistrictChange(e.target.value)}
              className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 text-xs font-bold text-foreground border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {districtsList.length > 0 ? (
                districtsList.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))
              ) : (
                <option value={districtFilter}>{districtFilter}</option>
              )}
            </select>
          </div>
        </form>

        {/* ── Rates Table ── */}
        <div className="flex-1 overflow-y-auto no-scrollbar min-h-0">
          {loading ? (
            <div className="space-y-3 py-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex justify-between items-center animate-pulse">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/5"></div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/6"></div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col justify-center items-center text-center py-8 text-rose-500 bg-rose-50 dark:bg-rose-950/10 rounded-xl border border-dashed border-rose-200">
              <AlertCircle className="w-6 h-6 mb-1" />
              <span className="text-xs font-semibold">{error}</span>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <p className="text-xs font-bold">No Mandi rates found for {districtFilter}. Try selecting another crop or district.</p>
            </div>
          ) : (
            <>
              {scopeFallback && (
                <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>
                    {scopeFallback === 'state'
                      ? `${districtFilter} में आज इस फसल का भाव नहीं मिला — ${stateFilter} की नज़दीकी मंडियां दिख रही हैं।`
                      : `${stateFilter || districtFilter} में आज इस फसल का भाव नहीं मिला — भारत की अन्य मंडियां दिख रही हैं।`}
                  </span>
                </div>
              )}
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white dark:bg-slate-950 z-10">
                <tr className="border-b border-border/80 font-black text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/30">
                  <th className="py-2.5 px-3">COMMODITY (फसल)</th>
                  <th className="py-2.5 px-3">PRICE (भाव ₹)</th>
                  <th className="py-2.5 px-3">UNIT</th>
                  <th className="py-2.5 px-3">MARKET (मंडी)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {records.slice(0, 5).map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-colors">
                    <td className="py-2.5 px-3 font-extrabold text-slate-800 dark:text-slate-200">
                      {item.cropName}
                    </td>
                    <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400 font-black text-sm">
                      ₹{item.modalPrice}
                      <span className="text-[10px] text-slate-400 font-medium ml-1.5 block sm:inline">
                        (₹{item.minPrice} - ₹{item.maxPrice})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-400">/qtl</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 font-bold">
                      <span className="block">{item.marketName}</span>
                      {(item.district || item.state) && (
                        <span className="text-[10px] font-medium text-slate-400">
                          {[item.district, item.state].filter(Boolean).join(', ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </>
          )}
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="text-[10px] text-slate-400 flex flex-wrap justify-between items-center gap-1 pt-3 border-t border-border/50 mt-auto">
        <span>Source: {sourceName || 'AGMARKNET (Govt. of India)'}</span>
        <Link to="/mandi" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
          See All Mandis →
        </Link>
        <span>
          {records[0]?.arrivalDate || records[0]?.date
            ? `Date: ${records[0]?.arrivalDate || records[0]?.date}`
            : records[0]?.updatedAt
              ? `Updated: ${new Date(records[0].updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
              : 'AGMARKNET Feed'}
        </span>
      </footer>
    </div>
  );
};

export default MandiWidget;
