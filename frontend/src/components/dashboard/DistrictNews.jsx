import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Newspaper, MapPin, ExternalLink, RefreshCw, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { useLocationContext } from '../../context/LocationContext';

const DistrictNews = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { state: selectedState, district: selectedDistrict, districtsList, setDistrict: setSelectedDistrict } = useLocationContext();
  const [newsItems, setNewsItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [brokenImages, setBrokenImages] = useState({});
  const [isPaused, setIsPaused] = useState(false);
  const scrollRef = useRef(null);

  const fetchLiveNews = async (districtName, showRefreshLoader = false) => {
    try {
      if (showRefreshLoader) setIsRefreshing(true);
      else setLoading(true);

      const res = await api.get(`/news/district?district=${encodeURIComponent(districtName || '')}&state=${encodeURIComponent(selectedState || '')}&limit=10&t=${Date.now()}`);
      if (res.data?.data && res.data.data.length > 0) {
        setNewsItems(res.data.data);
        setBrokenImages({});
      } else {
        setNewsItems([]);
      }
    } catch (err) {
      console.error('Failed to load district news:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveNews(selectedDistrict);
  }, [selectedDistrict]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || isPaused || loading || newsItems.length <= 3) return;

    const timer = setInterval(() => {
      if (!el) return;
      const half = el.scrollHeight / 2;
      if (el.scrollTop >= half) {
        el.scrollTop = 0;
      } else {
        el.scrollTop += 1;
      }
    }, 45);

    return () => clearInterval(timer);
  }, [isPaused, loading, newsItems.length]);

  const handleImageError = (idx) => {
    setBrokenImages((prev) => ({ ...prev, [idx]: true }));
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col h-full">
      
      {/* ── Header with District Selector & Refresh ── */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-border/60 pb-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Newspaper className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-foreground text-sm leading-tight">
              {isHi ? 'ज़िला समाचार' : 'District News'}
            </h3>
            <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              <span>{isHi ? 'ताज़ा लाइव खबरें' : 'Live Updates'}</span>
            </div>
          </div>
        </div>

        {/* District Selector & Refresh Button */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div className="relative flex items-center">
            <MapPin className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="pl-6 pr-6 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer appearance-none"
            >
              {districtsList.length > 0 ? (
                districtsList.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))
              ) : (
                <option value={selectedDistrict}>{selectedDistrict}</option>
              )}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 pointer-events-none" />
          </div>

          <button
            onClick={() => fetchLiveNews(selectedDistrict, true)}
            disabled={isRefreshing}
            className="p-1.5 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors cursor-pointer"
            title="Refresh Live News"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
          </button>
        </div>
      </header>

      {/* ── Live News Content List (Auto-scrolling, pauses on hover) ── */}
      <div
        ref={scrollRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="flex-1 space-y-2 max-h-[290px] overflow-y-auto no-scrollbar py-1"
      >
        {loading ? (
          <div className="space-y-3 py-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex gap-3 items-start py-2 border-b border-border/40 animate-pulse last:border-b-0">
                <div className="w-20 aspect-[16/9] bg-slate-100 dark:bg-slate-900 rounded-lg shrink-0"></div>
                <div className="space-y-2 w-full">
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-4/5"></div>
                  <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : newsItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 text-muted-foreground flex-1">
            <Newspaper className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
            <p className="text-xs font-bold">No news available for {selectedDistrict}</p>
          </div>
        ) : (
          (newsItems.length > 3 ? [...newsItems, ...newsItems] : newsItems).map((item, idx) => (
            <a
              key={`${idx}-${item.title}`}
              href={item.link && item.link !== '#' ? item.link : '/news'}
              target={item.link && item.link !== '#' ? '_blank' : '_self'}
              rel="noopener noreferrer"
              className="flex gap-3 items-start py-2 border-b border-border/40 last:border-b-0 group transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/40 p-1.5 rounded-xl cursor-pointer"
            >
              {/* Real Article Image (zero fallback stock images) */}
              <div className="w-20 aspect-[16/9] rounded-lg border border-border bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                {item.imageUrl && !brokenImages[idx] ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    onError={() => handleImageError(idx)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <Newspaper className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 leading-snug line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {item.title}
                </h4>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider flex items-center justify-between gap-1">
                  <span className="truncate">{item.source || 'Live News'}</span>
                  <span className="shrink-0">{item.time}</span>
                </div>
              </div>
            </a>
          ))
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="pt-3 border-t border-border/40 mt-auto flex items-center justify-between text-xs">
        <span className="text-[10px] text-slate-400 font-medium">
          📍 {selectedDistrict} {isHi ? 'ज़िला फ़ीड' : 'District Feed'}
        </span>
        <Link to="/news" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
          {isHi ? 'सभी खबरें देखें' : 'See All News'} <ExternalLink className="w-3 h-3" />
        </Link>
      </footer>
    </div>
  );
};

export default DistrictNews;
