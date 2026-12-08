import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ExternalLink, ChevronLeft, ChevronRight, CheckCircle2, Pause, Play, Sparkles, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import Button from '../ui/Button';

const FeaturedSchemes = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);

  const fetchSchemes = async (retryCount = 0) => {
    try {
      setLoading(true);
      const response = await api.get('/schemes?limit=50');
      let fetchedData = [];

      if (response.data) {
        fetchedData = Array.isArray(response.data)
          ? response.data
          : (response.data?.data || response.data?.schemes || []);
      }

      if (fetchedData && fetchedData.length > 0) {
        setSchemes(fetchedData);
      } else {
        setSchemes([]);
      }
    } catch (err) {
      console.error('Failed to load schemes feed:', err);
      if (retryCount < 1) {
        setTimeout(() => fetchSchemes(retryCount + 1), 1500);
      } else {
        setSchemes([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, []);

  // Smooth Auto Slow-Motion Slider (3.8s interval)
  useEffect(() => {
    if (schemes.length <= 1 || isPaused) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % schemes.length);
    }, 3800);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [schemes.length, isPaused]);

  const handleNext = () => {
    if (schemes.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % schemes.length);
  };

  const handlePrev = () => {
    if (schemes.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + schemes.length) % schemes.length);
  };

  // Get current 3 visible items for smooth slow-motion vertical/card carousel
  const visibleSchemes = schemes.length > 0
    ? [
        schemes[currentIndex % schemes.length],
        schemes[(currentIndex + 1) % schemes.length],
        schemes[(currentIndex + 2) % schemes.length]
      ].filter(Boolean)
    : [];

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col h-full relative overflow-hidden group"
    >
      {/* Header */}
      <header className="flex justify-between items-center border-b border-border/60 pb-2 mb-2">
        <div>
          <h3 className="font-extrabold text-foreground text-sm flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {t('dashboard.schemes')}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">
            {isHi ? 'सक्रिय कल्याणकारी योजनाएं व प्रत्यक्ष लाभ अंतरण' : t('schemes.subtitle', 'Active welfare programs and direct benefit transfers')}
          </p>
        </div>

        {/* Auto-Slide Controls & View All */}
        <div className="flex items-center gap-2">
          {/* Pause / Play Indicator */}
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded transition-colors cursor-pointer"
            title={isPaused ? "Resume Auto-Slide" : "Pause Auto-Slide"}
          >
            {isPaused ? <Play size={12} className="text-emerald-500" /> : <Pause size={12} />}
          </button>

          {/* Prev/Next Buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrev}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded text-slate-500 transition-colors cursor-pointer"
              title="Previous Scheme"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={handleNext}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded text-slate-500 transition-colors cursor-pointer"
              title="Next Scheme"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <Link to="/schemes" className="text-xs font-bold text-primary hover:underline ml-1">
            {t('dashboard.viewMore')}
          </Link>
        </div>
      </header>

      {/* Live Auto-Running Banner Notification */}
      {schemes.length > 0 && (
        <div className="mb-3 px-3 py-1.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-900/30 rounded-xl flex items-center justify-between text-[10px] text-emerald-800 dark:text-emerald-300 font-bold">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-emerald-500 animate-spin-slow" />
            <span>{isHi ? `लाइव सक्रिय योजनाएं (${currentIndex + 1}/${schemes.length})` : `Live Auto-Running Schemes (${currentIndex + 1}/${schemes.length})`}</span>
          </span>
          <span className="text-[9px] text-emerald-600 font-normal">{isHi ? 'रोकने के लिए माउस ले जाएं' : 'Hover to Pause'}</span>
        </div>
      )}

      {/* Content area: Auto Slow-Motion Sliding Cards */}
      <div className="flex-1 space-y-3 overflow-hidden py-1 relative">
        {loading ? (
          <div className="space-y-3 py-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex justify-between items-center animate-pulse py-2.5">
                <div className="flex gap-3 items-center w-2/3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 shrink-0"></div>
                  <div className="space-y-2 w-full">
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                    <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                  </div>
                </div>
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-16 shrink-0"></div>
              </div>
            ))}
          </div>
        ) : schemes.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-8 text-muted-foreground flex-1 gap-2">
            <Landmark className="w-8 h-8 text-slate-300 dark:text-slate-700" />
            <p className="text-xs font-bold">{t('common.noData', 'No schemes available')}</p>
            <button
              type="button"
              onClick={() => fetchSchemes(0)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> {isHi ? 'पुनः लोड करें' : 'Retry'}
            </button>
          </div>
        ) : (
          visibleSchemes.map((scheme, idx) => {
            const isFeaturedTop = idx === 0;
            return (
              <div
                key={`${scheme._id || idx}-${currentIndex}-${idx}`}
                className={`p-3 rounded-2xl border transition-all duration-500 flex justify-between items-center gap-3 animate-in fade-in slide-in-from-right-4 ${
                  isFeaturedTop
                    ? 'bg-gradient-to-r from-emerald-50/80 to-teal-50/60 dark:from-emerald-950/30 dark:to-teal-950/20 border-emerald-300/70 dark:border-emerald-800/60 shadow-sm'
                    : 'bg-white dark:bg-slate-900/50 border-slate-200/60 dark:border-slate-800/60 hover:border-emerald-300'
                }`}
              >
                <div className="flex gap-3 items-center min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-slate-100 truncate">
                        {scheme.title}
                      </h4>
                      {scheme.department && (
                        <span className="text-[9px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.2 rounded shrink-0 hidden sm:inline-block">
                          {scheme.department.split(' ')[0]}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-relaxed">
                      {scheme.description}
                    </p>
                    {scheme.benefit && (
                      <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        <span>{isHi ? 'लाभ' : 'Benefit'}: {scheme.benefit}</span>
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="shrink-0">
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-1.5 px-3 rounded-xl cursor-pointer shadow-sm">
                    <a
                      href={scheme.applicationLink || scheme.link || `/schemes/${scheme._id}`}
                      target={scheme.applicationLink?.startsWith('http') ? '_blank' : '_self'}
                      rel="noreferrer"
                    >
                      {t('dashboard.applyNow', 'Apply Now')}
                    </a>
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
      
      {/* Footer Carousel Dots & Link */}
      <footer className="pt-2.5 border-t border-border/40 mt-auto flex items-center justify-between text-xs">
        {/* Pagination Dots */}
        <div className="flex items-center gap-1">
          {schemes.slice(0, 6).map((_, dotIdx) => (
            <button
              key={dotIdx}
              onClick={() => setCurrentIndex(dotIdx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                currentIndex % Math.min(schemes.length, 6) === dotIdx
                  ? 'w-5 bg-emerald-500'
                  : 'w-1.5 bg-slate-200 dark:bg-slate-800'
              }`}
              title={`Go to scheme ${dotIdx + 1}`}
            />
          ))}
        </div>

        <Link to="/schemes" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1">
          {t('dashboard.seeMore')} →
        </Link>
      </footer>
    </div>
  );
};

export default FeaturedSchemes;
