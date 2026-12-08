import React, { useState, useEffect } from 'react';
import { Fuel, Coins, ArrowUpRight, ArrowDownRight, RefreshCw, ChevronDown, Droplet, Flame, Wind, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { useLocationContext } from '../../context/LocationContext';

const FuelMetalWidget = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { state: selectedState, district: selectedDistrict, districtsList, setDistrict: setSelectedDistrict } = useLocationContext();
  const [fuel, setFuel] = useState(null);
  const [metals, setMetals] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshingFuel, setRefreshingFuel] = useState(false);
  const [refreshingMetals, setRefreshingMetals] = useState(false);

  const activeDistrict = selectedDistrict || 'Lucknow';

  const [fuelError, setFuelError] = useState(false);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setFuelError(false);
      const [fuelRes, metalsRes] = await Promise.allSettled([
        api.get(`/fuel?district=${encodeURIComponent(activeDistrict)}&state=${encodeURIComponent(selectedState || '')}`),
        api.get('/dashboard/metals')
      ]);
      if (fuelRes.status === 'fulfilled') {
        setFuel(fuelRes.value.data);
      } else {
        setFuel(null);
        setFuelError(true);
      }
      if (metalsRes.status === 'fulfilled') {
        setMetals(metalsRes.value.data);
      }
    } catch (err) {
      console.error('Failed to load rates data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [activeDistrict, selectedState]);

  const refreshFuel = async () => {
    try {
      setRefreshingFuel(true);
      setFuelError(false);
      const res = await api.get(`/fuel?district=${encodeURIComponent(activeDistrict)}&state=${encodeURIComponent(selectedState || '')}`);
      setFuel(res.data);
    } catch (e) {
      setFuelError(true);
      console.error(e);
    } finally {
      setRefreshingFuel(false);
    }
  };

  const refreshMetals = async () => {
    try {
      setRefreshingMetals(true);
      const res = await api.get(`/dashboard/metals?refresh=true&t=${Date.now()}`);
      setMetals(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshingMetals(false);
    }
  };

  const renderTrend = (value) => {
    const num = Number(value);
    if (value === undefined || value === null || !Number.isFinite(num) || num === 0) return null;
    const isPositive = num > 0;
    return (
      <span className={`inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-1 ${
        isPositive
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
      }`}>
        {isPositive ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
        {isPositive ? `+${num}%` : `${num}%`}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="bg-card animate-pulse h-36 rounded-2xl border border-border p-4 space-y-2.5">
            <div className="h-3.5 bg-slate-200 dark:bg-slate-800 w-1/3 rounded" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {/* 1. Daily Fuel Prices (UP District-Wise) */}
      <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-orange-400 to-amber-500" />
        <header className="flex justify-between items-center pb-2 mb-2 border-b border-border/60 gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="font-extrabold text-foreground text-xs flex items-center gap-1.5 truncate">
              <Fuel className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              {t('dashboard.fuel', 'Fuel Prices (UP)')}
            </h3>
            {fuel?.source && (
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                  fuel.source === 'disabled'
                    ? 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
                    : fuel.source === 'live'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : fuel.source === 'stale-cache'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        : 'bg-sky-500/15 text-sky-700 dark:text-sky-400'
                }`}
              >
                {fuel.source === 'disabled'
                  ? 'Off'
                  : fuel.source === 'live'
                    ? 'Live'
                    : fuel.source === 'stale-cache'
                      ? 'Stale Cache'
                      : 'Cached'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative flex items-center">
              <select
                value={activeDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="pl-2 pr-5 py-0.5 bg-secondary border border-border rounded-md text-[10px] font-bold text-foreground focus:outline-none cursor-pointer appearance-none"
              >
                {districtsList.length > 0 ? (
                  districtsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))
                ) : (
                  <option value={activeDistrict}>{activeDistrict}</option>
                )}
              </select>
              <ChevronDown className="w-3 h-3 text-muted-foreground absolute right-1 pointer-events-none" />
            </div>
            <button
              onClick={refreshFuel}
              disabled={refreshingFuel}
              className="p-1 hover:bg-accent rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Refresh Fuel Rates"
            >
              <RefreshCw size={12} className={refreshingFuel ? 'animate-spin text-orange-500' : ''} />
            </button>
          </div>
        </header>

        {fuelError ? (
          <div className="py-3 px-2.5 rounded-xl bg-rose-500/5 border border-dashed border-rose-500/30 text-center space-y-1">
            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              {isHi ? `${activeDistrict} की ईंधन दरें लोड नहीं हो सकीं` : `Unable to load fuel prices for ${activeDistrict}`}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {isHi ? 'कृपया रीफ्रेश करें या कुछ देर बाद प्रयास करें।' : 'Please refresh or check backend connection.'}
            </p>
          </div>
        ) : fuel?.enabled === false ? (
          <div className="py-3 px-2.5 rounded-xl bg-secondary/40 border border-dashed border-border text-center space-y-1">
            <p className="text-[11px] font-semibold text-foreground">
              {isHi
                ? `${activeDistrict} के लिए ईंधन दरें अभी बंद (Off) हैं`
                : `Fuel prices are currently off for ${activeDistrict}`}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {isHi
                ? 'SuperAdmin CMS → Fuel Rates से इसे राज्य व जिले के अनुसार सक्रिय कर सकते हैं।'
                : 'SuperAdmin can enable specific states & districts in CMS → Fuel Rates.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
                <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Fuel className="w-3 h-3 text-orange-500" /> Petrol</div>
                <div className="text-sm font-black text-foreground mt-0.5">
                  {fuel?.petrol !== null && fuel?.petrol !== undefined ? `₹${fuel.petrol}` : '—'}
                  <span className="text-[9px] font-normal text-muted-foreground ml-0.5">{fuel?.unit || 'INR/L'}</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
                <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Droplet className="w-3 h-3 text-amber-600" /> Diesel</div>
                <div className="text-sm font-black text-foreground mt-0.5">
                  {fuel?.diesel !== null && fuel?.diesel !== undefined ? `₹${fuel.diesel}` : '—'}
                  <span className="text-[9px] font-normal text-muted-foreground ml-0.5">{fuel?.unit || 'INR/L'}</span>
                </div>
              </div>
            </div>

            <div className="mt-2 pt-1.5 border-t border-border/40 flex flex-wrap items-center justify-between gap-1 text-[10px] text-muted-foreground">
              <span>
                {fuel?.isFallbackCity
                  ? `Showing ${fuel.rateCity} rate for ${fuel.requestedDistrict}`
                  : `${fuel?.rateCity || activeDistrict} rate`}
              </span>
              <span>
                {fuel?.priceDate
                  ? `Date: ${fuel.priceDate}`
                  : fuel?.fetchedAt
                    ? `Updated: ${new Date(fuel.fetchedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
                    : ''}
              </span>
            </div>
          </>
        )}
      </div>

      {/* 2. Gold & Silver Bullion */}
      <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-yellow-400 to-amber-500" />
        <header className="flex justify-between items-center pb-2 mb-2.5 border-b border-border/60">
          <h3 className="font-extrabold text-foreground text-xs flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-yellow-500" />
            {t('dashboard.metals', 'Gold & Silver Rates')}
          </h3>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold px-1.5 py-0.5 rounded uppercase" title="International Spot (before import duty, 3% GST & making charges)">
              Global Spot
            </span>
            {metals?.source && (
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                metals.source === 'live'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : metals.source === 'fallback'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-400'
              }`}>
                {metals.source === 'live' ? 'Live' : metals.source === 'fallback' ? 'Fallback' : 'Cached'}
              </span>
            )}
            <button
              onClick={refreshMetals}
              disabled={refreshingMetals}
              className="p-1 hover:bg-accent rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Refresh Metal Rates"
            >
              <RefreshCw size={12} className={refreshingMetals ? 'animate-spin text-amber-500' : ''} />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Award className="w-3 h-3 text-amber-500" /> Gold 24K</div>
            <div className="text-xs font-black text-foreground mt-0.5 flex items-center flex-wrap">
              {metals?.gold24K ? `₹${Number(metals.gold24K).toLocaleString('en-IN')}` : '—'}
              <span className="text-[9px] font-normal text-muted-foreground ml-0.5">/g</span>
              {renderTrend(metals?.gold24KChange)}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Coins className="w-3 h-3 text-yellow-500" /> Gold 22K</div>
            <div className="text-xs font-black text-foreground mt-0.5 flex items-center flex-wrap">
              {metals?.gold22K ? `₹${Number(metals.gold22K).toLocaleString('en-IN')}` : '—'}
              <span className="text-[9px] font-normal text-muted-foreground ml-0.5">/g</span>
              {renderTrend(metals?.gold22KChange)}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Coins className="w-3 h-3 text-slate-400" /> Silver</div>
            <div className="text-xs font-black text-foreground mt-0.5 flex items-center flex-wrap">
              {metals?.silver ? `₹${Number(metals.silver).toLocaleString('en-IN')}` : '—'}
              <span className="text-[9px] font-normal text-muted-foreground ml-0.5">/g</span>
              {renderTrend(metals?.silverChange)}
            </div>
          </div>
        </div>

        <div className="mt-2 pt-1.5 border-t border-border/40 flex flex-wrap items-center justify-between gap-1 text-[10px] text-muted-foreground">
          <span>
            {isHi ? 'एक्स-ड्यूटी व GST · 22K गणना (22/24)' : 'Ex-duty & 3% GST · 22K derived'}
          </span>
          <span>
            {metals?.priceDate
              ? `Date: ${metals.priceDate}`
              : (metals?.fetchedAt || metals?.updatedAt)
                ? `Updated: ${new Date(metals.fetchedAt || metals.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
                : ''}
          </span>
        </div>
      </div>
    </div>
  );
};

export default FuelMetalWidget;
