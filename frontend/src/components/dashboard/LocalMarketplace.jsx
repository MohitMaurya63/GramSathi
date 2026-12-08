import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';

const LocalMarketplace = () => {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchListings = async () => {
      try {
        setLoading(true);
        const response = await api.get('/marketplace?limit=6');
        let data = [];

        if (response.data) {
          data = Array.isArray(response.data)
            ? response.data
            : (response.data?.data || response.data?.items || []);
        }

        if (data && data.length > 0) {
          setItems(data.map((item) => ({
            title: item.title || item.name,
            price: item.price ? (String(item.price).startsWith('₹') ? item.price : `₹${item.price}`) : '₹—',
            unit: item.unit ? ` ${item.unit}` : '',
            location: item.location || item.village || 'Local Village',
            imageUrl: item.imageUrl || ''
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
    e.target.onerror = null;
    const backupImgs = [
      'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=85',
      'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=85',
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=85'
    ];
    e.target.src = backupImgs[idx % backupImgs.length];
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
            {items.slice(0, 6).map((item, idx) => (
              <Link
                key={idx}
                to="/marketplace"
                className="flex flex-col justify-between border border-border/70 rounded-xl overflow-hidden hover:border-orange-400 dark:hover:border-orange-700 transition-all duration-200 bg-background group shadow-xs"
              >
                <div className="w-full aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                  <img 
                    src={item.imageUrl} 
                    alt={item.title}
                    onError={(e) => handleImgError(e, idx)} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  />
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

      {/* ── Footer ── */}
      <footer className="pt-2 text-center border-t border-border/40 mt-3 shrink-0">
        <Link to="/marketplace" className="text-xs font-bold text-primary hover:underline flex items-center justify-center gap-1">
          {t('dashboard.seeMore', 'Browse All Marketplace Products')} →
        </Link>
      </footer>
    </div>
  );
};

export default LocalMarketplace;
