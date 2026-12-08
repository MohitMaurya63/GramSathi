import React from 'react';
import {
  Building2, CreditCard, Fingerprint, Zap, Droplet,
  MessageSquareWarning, Grid
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const QuickServices = () => {
  const navigate = useNavigate();

  const items = [
    { label: 'पंचायत जानकारी', icon: Building2, color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400', url: 'https://panchayatiraj.up.nic.in/' },
    { label: 'राशन कार्ड', icon: CreditCard, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', url: 'https://fcs.up.gov.in/' },
    { label: 'आधार सेवाएं', icon: Fingerprint, color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400', url: 'https://uidai.gov.in/' },
    { label: 'बिजली बिल', icon: Zap, color: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400', url: 'https://www.upenergy.in/' },
    { label: 'पानी बिल', icon: Droplet, color: 'bg-sky-500/10 text-sky-600 dark:text-sky-400', url: 'https://upjalnigam.co.in/' },
    { label: 'शिकायत दर्ज', icon: MessageSquareWarning, color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400', url: 'https://jansunwai.up.nic.in/' },
    { label: 'अधिक सेवाएं', icon: Grid, color: 'bg-slate-500/10 text-slate-600 dark:text-slate-400', isLocal: true, path: '/services' }
  ];

  const handleLinkClick = (item) => {
    if (item.isLocal) {
      navigate(item.path);
    } else {
      window.open(item.url, '_blank', 'noopener,noreferrer');
      toast.success(`Opening official portal: ${item.label}`);
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5">
      <header className="flex items-center justify-between pb-2 mb-2.5 border-b border-border/60">
        <div>
          <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wide flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            Govt. Utility Portals
          </h3>
          <p className="text-[10px] text-muted-foreground">Official state & central citizen portals</p>
        </div>
      </header>

      <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              onClick={() => handleLinkClick(item)}
              className="group flex flex-col items-center text-center p-2 bg-slate-50/80 hover:bg-accent dark:bg-slate-900/40 border border-border/60 hover:border-primary/40 rounded-xl transition-all cursor-pointer active:scale-95"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform ${item.color}`}>
                <Icon size={15} strokeWidth={2} />
              </div>
              <span className="text-[10px] font-bold text-foreground leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuickServices;
