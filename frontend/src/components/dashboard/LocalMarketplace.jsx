import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';

const PER_PAGE = 3;

const DEFAULT_MARKET_IMAGES = [
  'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=85',
  'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=85',
  'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=85'
];

const LocalMarketplace = () => {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [brokenImages, setBrokenImages] = useState({});
  const [page, setPage] = useState(0);

  useEffect(() => {
    const fetchListings = async () => {
      try {
        setLoading(true);
        const response = await api.get('/marketplace?limit=12');
        let data = [];

        if (response.data) {
          data = Array.isArray(response.data)
            ? response.data
            : (response.data?.data || response.data?.items || []);
        }

        if (data && data.length > 0) {
          setItems(data.map((item, idx) => ({
            title: item.title || item.name,
            price: item.price ? (String(item.price).startsWith('₹') ? item.price : `₹${item.price}`) : '₹—',
            unit: item.unit ? ` ${item.unit}` : '',
            location: item.location || item.village || 'Local Village',
            imageUrl: item.imageUrl || DEFAULT_MARKET_IMAGES[idx % DEFAULT_MARKET_IMAGES.length]
          })));
        } else {
          setItems([]);
        }
      } catch (err) {
        console.error('Failed to load marketplace listings:', err);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    fetchListings();
  }, []);

  const handleImgError = (e, idx) => {
    const fallback = DEFAULT_MARKET_IMAGES[idx % DEFAULT_MARKET_IMAGES.length];
    if (e.target.dataset.retried || e.target.src === fallback) {
      setBrokenImages((prev) => ({ ...prev, [idx]: true }));
      return;
    }
    e.target.dataset.retried = 'true';
    e.target.src = fallback;
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col h-full">
      
      {/* ── Header ── */}
      <header className="flex justify-between items-center border-b border-border/60 pb-2 mb-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-orange-50 dark:bg-orange-950/40 rounded-xl text-orange-600 dark:text-orange-400">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-foreground text-sm leading-tight">
              {t('dashboard.marketplace', 'Local Krishi Marketplace')}
            </h3>
            <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold">Direct Farmer Products</span>
          </div>
        </div>
        <Link to="/marketplace" className="text-xs font-bold text-primary hover:underline">{t('dashboard.viewMore')}</Link>
      </header>

      {/* ── Content Grid ── */}
      <div className="flex-1 overflow-y-auto no-scrollbar py-1">
        {loading ? (
          <div className="grid grid-cols-3 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex flex-col justify-between border border-border/55 rounded-xl overflow-hidden animate-pulse h-[130px] bg-slate-100 dark:bg-slate-900">
                <div className="w-full aspect-[16/9] bg-slate-200 dark:bg-slate-800"></div>
                <div className="p-2 space-y-2 flex-1">
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                  <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground space-y-1">
            <ShoppingBag className="w-6 h-6 mx-auto opacity-40" />
            <p className="text-xs font-semibold">No live Gram Bazaar listings yet</p>
            <Link to="/marketplace" className="text-[11px] font-bold text-primary hover:underline inline-block">
              Post a product →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {items.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((item, idx) => (
              <Link
                key={idx}
                to="/marketplace"
                className="flex flex-col justify-between border border-border/70 rounded-xl overflow-hidden hover:border-orange-400 dark:hover:border-orange-700 transition-all duration-200 bg-background group shadow-xs"
              >
                <div className="w-full aspect-[16/9] overflow-hidden bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-950/40 dark:to-amber-900/30 relative flex items-center justify-center">
                  {brokenImages[idx] ? (
                    <ShoppingBag className="w-7 h-7 text-orange-500/70" />
                  ) : (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      onError={(e) => handleImgError(e, idx)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <span className="absolute bottom-1 right-1 bg-slate-900/80 text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                    Direct
                  </span>
                </div>

                <div className="p-2 flex-1 flex flex-col justify-between space-y-1">
                  <div>
                    <h4 className="font-extrabold text-[10px] text-slate-900 dark:text-slate-100 truncate leading-snug group-hover:text-orange-600 transition-colors" title={item.title}>
                      {item.title}
                    </h4>
                    <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-0.5">
                      <span>{item.price}</span>
                      <span className="text-[8px] text-slate-400 font-normal">{item.unit}</span>
                    </div>
                  </div>

                  <div className="text-[8px] text-slate-400 dark:text-slate-500 font-bold truncate flex items-center gap-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.location}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* ── Footer Pagination ── */}
      <footer className="pt-2 border-t border-border/40 mt-3 shrink-0 flex items-center justify-between">
        <span className="text-[10px] font-bold text-muted-foreground">
          {items.length > 0 ? `${page + 1} / ${Math.max(1, Math.ceil(items.length / PER_PAGE))}` : '0 / 0'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            aria-label="Previous marketplace items"
            className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-accent text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => (p + 1 < Math.ceil(items.length / PER_PAGE) ? p + 1 : p))}
            disabled={page + 1 >= Math.ceil(items.length / PER_PAGE)}
            aria-label="Next marketplace items"
            className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-accent text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
};

export default LocalMarketplace;
