import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bot, Stethoscope, Calculator, HelpCircle, ArrowUp, X, Sparkles } from 'lucide-react';

const FloatingAssist = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 320);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const allActions = [
    {
      to: '/ai-assistant',
      label: isHi ? 'AI ग्राम साथी' : 'AI Gram Sathi',
      sub: isHi ? 'खेती व योजना पूछें' : 'Ask farming & schemes',
      icon: Bot,
      color: 'text-sky-600 bg-sky-500/10 dark:text-sky-400',
    },
    {
      to: '/crop-doctor',
      label: isHi ? 'फसल डॉक्टर' : 'Crop Doctor',
      sub: isHi ? 'पत्ती फोटो से रोग जांच' : 'Leaf disease photo scan',
      icon: Stethoscope,
      color: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-400',
    },
    {
      to: '/kisan-tools',
      label: isHi ? 'खाद व खाता' : 'Khad & Khata',
      sub: isHi ? 'खाद गणना व हिसाब' : 'Fertilizer calc & ledger',
      icon: Calculator,
      color: 'text-amber-600 bg-amber-500/10 dark:text-amber-400',
    },
    {
      to: '/help',
      label: isHi ? 'मदद व सहायता' : 'Help & Support',
      sub: isHi ? 'संपर्क व सवाल-जवाब' : 'Helpline & FAQs',
      icon: HelpCircle,
      color: 'text-violet-600 bg-violet-500/10 dark:text-violet-400',
    },
  ];

  const hiddenRoutes = ['/ai-assistant', '/login', '/verify-otp'];
  if (hiddenRoutes.some((p) => location.pathname.startsWith(p))) {
    return null;
  }

  const actions = allActions.filter((item) => item.to !== location.pathname);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-20 right-3.5 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-2"
    >
      {open && (
        <div className="w-60 bg-card border border-border rounded-2xl shadow-xl p-2 space-y-1 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="px-2 py-1 border-b border-border/60 flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              {isHi ? 'त्वरित किसान सहायता' : 'Quick Kisan Assist'}
            </span>
          </div>
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-accent transition-colors"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground leading-tight truncate">{item.label}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{item.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2">
        {showTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            title={isHi ? 'ऊपर जाएं' : 'Back to top'}
            className="w-9 h-9 rounded-full bg-card border border-border text-foreground shadow-md hover:bg-accent flex items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Quick Kisan Assist"
          className="h-11 px-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg flex items-center gap-2 font-bold text-xs cursor-pointer transition-all active:scale-95"
        >
          {open ? <X className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
          <span>{open ? (isHi ? 'बंद करें' : 'Close') : (isHi ? 'AI सहायता' : 'AI Assist')}</span>
        </button>
      </div>
    </div>
  );
};

export default FloatingAssist;
