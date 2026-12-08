import React, { useState, useEffect } from 'react';
import { Fuel, Coins, ArrowUpRight, ArrowDownRight, RefreshCw, ChevronDown, Droplet, Flame, Wind, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { useLocationContext } from '../../context/LocationContext';

const FuelMetalWidget = () => {
  const { t } = useTranslation();
  const { district: selectedDistrict, districtsList, setDistrict: setSelectedDistrict } = useLocationContext();
  const [fuel, setFuel] = useState(null);
  const [metals, setMetals] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshingFuel, setRefreshingFuel] = useState(false);
  const [refreshingMetals, setRefreshingMetals] = useState(false);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [fuelRes, metalsRes] = await Promise.all([
        api.get(`/dashboard/fuel?district=${selectedDistrict}`),
        api.get('/dashboard/metals')
      ]);
      setFuel(fuelRes.data);
      setMetals(metalsRes.data);
    } catch (err) {
      console.error('Failed to load rates data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [selectedDistrict]);

  const refreshFuel = async () => {
    try {
      setRefreshingFuel(true);
      const res = await api.get(`/dashboard/fuel?district=${selectedDistrict}&t=${Date.now()}`);
      setFuel(res.data);
    } catch (e) {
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
    if (value === undefined || value === null) return null;
    const isPositive = value >= 0;
    return (
      <span className={`inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-1 ${
        isPositive
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
      }`}>
        {isPositive ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
        {isPositive ? `+${value}%` : `${value}%`}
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
      {/* 1. Fuel & LPG Prices */}
      <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-orange-400 to-amber-500" />
        <header className="flex justify-between items-center pb-2 mb-2.5 border-b border-border/60">
          <h3 className="font-extrabold text-foreground text-xs flex items-center gap-1.5">
            <Fuel className="w-3.5 h-3.5 text-orange-500" />
            {t('dashboard.fuel', 'Fuel & LPG Prices')}
          </h3>
          <div className="flex items-center gap-1.5">
            <div className="relative flex items-center">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="pl-2 pr-5 py-0.5 bg-secondary border border-border rounded-md text-[10px] font-bold text-foreground focus:outline-none cursor-pointer appearance-none"
              >
                {districtsList.length > 0 ? (
                  districtsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))
                ) : (
                  <option value={selectedDistrict}>{selectedDistrict}</option>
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Fuel className="w-3 h-3 text-orange-500" /> Petrol</div>
            <div className="text-xs font-black text-foreground mt-0.5">{fuel?.petrol ? `₹${fuel.petrol}` : '—'}<span className="text-[9px] font-normal text-muted-foreground">/L</span></div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Droplet className="w-3 h-3 text-amber-600" /> Diesel</div>
            <div className="text-xs font-black text-foreground mt-0.5">{fuel?.diesel ? `₹${fuel.diesel}` : '—'}<span className="text-[9px] font-normal text-muted-foreground">/L</span></div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Wind className="w-3 h-3 text-emerald-600" /> CNG</div>
            <div className="text-xs font-black text-foreground mt-0.5">{fuel?.cng ? `₹${fuel.cng}` : '—'}<span className="text-[9px] font-normal text-muted-foreground">/kg</span></div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border/50">
            <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1"><Flame className="w-3 h-3 text-rose-500" /> LPG 14.2kg</div>
            <div className="text-xs font-black text-foreground mt-0.5">{fuel?.lpg ? `₹${fuel.lpg}` : '—'}</div>
          </div>
        </div>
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
            <span className="text-[9px] bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold px-1.5 py-0.5 rounded uppercase">
              MCX Spot
            </span>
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
      </div>
    </div>
  );
};

export default FuelMetalWidget;
