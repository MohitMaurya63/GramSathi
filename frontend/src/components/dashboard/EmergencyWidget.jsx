import React from 'react';
import { Phone, Shield, HeartPulse, Flame, Eye, Siren } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const EmergencyWidget = () => {
  const { t } = useTranslation();
  const hotlines = [
    { key: 'police', title: 'Police', number: '112', icon: Shield, color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
    { key: 'ambulance', title: 'Ambulance', number: '108', icon: HeartPulse, color: 'bg-red-500/10 text-red-600 dark:text-red-400' },
    { key: 'fire', title: 'Fire Brigade', number: '101', icon: Flame, color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400' },
    { key: 'women', title: 'Women Help', number: '1091', icon: Eye, color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400' },
    { key: 'kisan', title: 'Kisan Call', number: '1551', icon: Phone, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' }
  ];

  return (
    <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5">
      <header className="flex justify-between items-center border-b border-border/60 pb-2 mb-2.5">
        <div>
          <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wide flex items-center gap-1.5">
            <Siren className="w-3.5 h-3.5 text-rose-600" />
            {t('dashboard.emergency', 'Emergency Hotlines')}
          </h3>
          <p className="text-[10px] text-muted-foreground">Tap any card for 1-click direct call</p>
        </div>
        <Link to="/emergency" className="text-[11px] font-bold text-primary hover:underline">
          {t('dashboard.viewMore', 'View All')}
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {hotlines.map((hotline, idx) => {
          const Icon = hotline.icon;
          return (
            <a
              key={idx}
              href={`tel:${hotline.number}`}
              className="group flex items-center sm:flex-col sm:text-center gap-2.5 sm:gap-1 p-2.5 bg-slate-50/80 hover:bg-accent dark:bg-slate-900/40 border border-border/60 hover:border-rose-400/50 rounded-xl transition-all active:scale-95"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${hotline.color}`}>
                <Icon size={15} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h4 className="text-[11px] font-bold text-foreground leading-tight truncate">
                  {t('emergency.' + hotline.key, hotline.title)}
                </h4>
                <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                  <Phone size={9} />
                  <span>{hotline.number}</span>
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
};

export default EmergencyWidget;
