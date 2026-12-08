import React from 'react';
import {
  Building2, CreditCard, Fingerprint, Zap, Droplet, MessageSquareWarning,
  Grid, Sprout, Map, ShieldCheck, HeartPulse, FileText, Briefcase, Home
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const QuickServices = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  const items = [
    { label: isHi ? 'PM-किसान सम्मान' : 'PM-KISAN', icon: Sprout, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', url: 'https://pmkisan.gov.in/' },
    { label: isHi ? 'भूलेख / खतौनी' : 'Bhulekh / Land', icon: Map, color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', url: 'https://upbhulekh.gov.in/' },
    { label: isHi ? 'राशन कार्ड' : 'Ration Card', icon: CreditCard, color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400', url: 'https://fcs.up.gov.in/' },
    { label: isHi ? 'आधार सेवाएं' : 'Aadhaar UIDAI', icon: Fingerprint, color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400', url: 'https://uidai.gov.in/' },
    { label: isHi ? 'आयुष्मान कार्ड' : 'Ayushman Health', icon: HeartPulse, color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400', url: 'https://beneficiary.nha.gov.in/' },
    { label: isHi ? 'फसल बीमा (PMFBY)' : 'Crop Insurance', icon: ShieldCheck, color: 'bg-sky-500/10 text-sky-600 dark:text-sky-400', url: 'https://pmfby.gov.in/' },
    { label: isHi ? 'पंचायत जानकारी' : 'Panchayat Portal', icon: Building2, color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400', url: 'https://panchayatiraj.up.nic.in/' },
    { label: isHi ? 'बिजली बिल' : 'Electricity Bill', icon: Zap, color: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400', url: 'https://www.upenergy.in/' },
    { label: isHi ? 'पानी बिल' : 'Water / Jal', icon: Droplet, color: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400', url: 'https://upjalnigam.co.in/' },
    { label: isHi ? 'मनरेगा जॉब कार्ड' : 'MGNREGA', icon: Briefcase, color: 'bg-lime-500/10 text-lime-600 dark:text-lime-400', url: 'https://nrega.nic.in/' },
    { label: isHi ? 'ई-डिस्ट्रिक्ट / प्रमाणपत्र' : 'e-District Certs', icon: FileText, color: 'bg-violet-500/10 text-violet-600 dark:text-violet-400', url: 'https://edistrict.up.gov.in/' },
    { label: isHi ? 'ई-श्रम कार्ड' : 'e-Shram', icon: CreditCard, color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400', url: 'https://eshram.gov.in/' },
    { label: isHi ? 'PM आवास योजना' : 'PM Awas Gramin', icon: Home, color: 'bg-pink-500/10 text-pink-600 dark:text-pink-400', url: 'https://pmayg.nic.in/' },
    { label: isHi ? 'शिकायत दर्ज' : 'JanSunwai', icon: MessageSquareWarning, color: 'bg-red-500/10 text-red-600 dark:text-red-400', url: 'https://jansunwai.up.nic.in/' },
    { label: isHi ? 'DigiLocker' : 'DigiLocker', icon: ShieldCheck, color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', url: 'https://www.digilocker.gov.in/' },
    { label: isHi ? 'सभी योजनाएं' : 'Govt Schemes', icon: Grid, color: 'bg-slate-500/10 text-slate-600 dark:text-slate-400', isLocal: true, path: '/scheme-checker' }
  ];

  const handleLinkClick = (item) => {
    if (item.isLocal) {
      navigate(item.path);
    } else {
      window.open(item.url, '_blank', 'noopener,noreferrer');
      toast.success(isHi ? `आधिकारिक पोर्टल खुल रहा है: ${item.label}` : `Opening official portal: ${item.label}`);
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5">
      <header className="flex items-center justify-between pb-2 mb-2.5 border-b border-border/60">
        <div>
          <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wide flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            {isHi ? 'सरकारी उपयोगी पोर्टल (16 सेवाएं)' : 'Govt. Utility Portals'}
          </h3>
          <p className="text-[10px] text-muted-foreground">
            {isHi ? 'आधिकारिक राज्य व केंद्र सरकार के नागरिक एवं किसान पोर्टल' : 'Official state & central citizen & farmer portals'}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-2">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              type="button"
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
