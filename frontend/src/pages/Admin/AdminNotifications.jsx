import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Send, X, MapPin, User, Phone, Building2,
  Navigation, ExternalLink, Siren, CheckCircle2,
  Shield, Bell, Sparkles, RefreshCw, History, Search
} from 'lucide-react';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import GenericAdminTable from './GenericAdminTable';
import Button from '../../components/ui/Button';

// ── Parse helpers ─────────────────────────────────────────────────────────────
const extractGPS = (msg = '') => {
  const m = msg.match(/\(?\s*([+-]?\d{1,3}\.\d+)\s*,\s*([+-]?\d{1,3}\.\d+)\s*\)?/);
  return m ? { lat: parseFloat(m[1]), lng: parseFloat(m[2]) } : null;
};
const extractDistrict = (msg = '') => {
  const m = msg.match(/District[:\s]+([^.]+)/i);
  const val = m ? m[1].trim() : null;
  return val && !val.toLowerCase().includes('unknown') ? val : null;
};
const extractUser = (msg = '') => {
  const m = msg.match(/by\s+(.+?)\s+(?:from|at GPS|at \()/i);
  const val = m ? m[1].trim() : null;
  return val && !val.toLowerCase().includes('anonymous') ? val : null;
};

// ── Compact Info Row ──────────────────────────────────────────────────────────
const InfoRow = ({ icon: Icon, label, value, iconColor }) => (
  <div className="flex items-center gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
    <Icon className={`w-3 h-3 shrink-0 ${iconColor}`} />
    <span className="text-[10px] font-bold text-slate-400 w-16 shrink-0">{label}</span>
    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">{value}</span>
  </div>
);

// ── Detail Modal — Compact 2-column (Left: Info | Right: Map) ─────────────────
const NotifDetailModal = ({ notif, onClose, isHi }) => {
  const [sosLog, setSosLog] = useState(null);

  const isSOS = notif?.title?.toLowerCase().includes('sos') ||
    notif?.title?.includes('आपातकालीन');

  useEffect(() => {
    if (!isSOS) return;
    const gps = extractGPS(notif.message);
    if (!gps) return;
    api.get('/emergency/sos/logs?limit=50')
      .then(res => {
        const logs = res.data?.logs || res.data?.data || [];
        const match = logs.find(l =>
          Math.abs(l.latitude - gps.lat) < 0.001 &&
          Math.abs(l.longitude - gps.lng) < 0.001
        );
        if (match) setSosLog(match);
      })
      .catch(() => {});
  }, [notif, isSOS]);

  if (!notif) return null;

  const gps        = extractGPS(notif.message);
  const district   = sosLog?.district   || extractDistrict(notif.message) || (isHi ? 'उपलब्ध नहीं' : 'N/A');
  const village    = sosLog?.village    || '—';
  const userName   = sosLog?.userName   || extractUser(notif.message) || (isHi ? 'अनाम' : 'Anonymous');
  const userMobile = sosLog?.userMobile || sosLog?.mobile || (isHi ? 'उपलब्ध नहीं' : 'N/A');
  const status     = sosLog?.status     || 'sent';
  const responders = sosLog?.respondersNotified ?? '—';

  const mapsUrl  = gps ? `https://maps.google.com/?q=${gps.lat},${gps.lng}` : null;
  const embedUrl = gps ? `https://maps.google.com/maps?q=${gps.lat},${gps.lng}&z=16&output=embed` : null;

  const statusStyle = {
    resolved:    'bg-emerald-100 text-emerald-700',
    acknowledged:'bg-sky-100 text-sky-700',
    sent:        'bg-amber-100 text-amber-700',
    false_alarm: 'bg-slate-100 text-slate-500',
  };

  const statusLabels = {
    resolved: isHi ? 'हल किया गया' : 'resolved',
    acknowledged: isHi ? 'स्वीकृत' : 'acknowledged',
    sent: isHi ? 'भेजा गया' : 'sent',
    false_alarm: isHi ? 'गलत अलार्म' : 'false alarm'
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden"
        style={{ maxWidth: '780px', maxHeight: '88vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className={`px-5 py-3 flex items-center justify-between ${
          isSOS
            ? 'bg-gradient-to-r from-red-600 to-rose-700'
            : 'bg-gradient-to-r from-emerald-600 to-teal-700'
        }`}>
          <div className="flex items-center gap-2.5">
            {isSOS ? <Siren className="w-4 h-4 text-white" /> : <Bell className="w-4 h-4 text-white" />}
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-white/70">
                {isSOS ? (isHi ? 'SOS आपातकालीन अलर्ट' : 'SOS Emergency Alert') : (isHi ? 'सिस्टम प्रसारण' : 'System Broadcast')}
              </p>
              <h2 className="text-sm font-black text-white leading-tight truncate max-w-sm">{notif.title}</h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSOS && sosLog && (
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black capitalize ${statusStyle[status] || statusStyle.sent}`}>
                {statusLabels[status] || status.replace('_', ' ')}
              </span>
            )}
            <span className="text-[10px] text-white/75 hidden sm:block">
              {notif.createdAt ? new Date(notif.createdAt).toLocaleString('en-IN', {
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
              }) : '—'}
            </span>
            <button onClick={onClose}
              className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/35 flex items-center justify-center text-white cursor-pointer">
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row" style={{ minHeight: '360px' }}>
          <div className="sm:w-52 shrink-0 flex flex-col border-b sm:border-b-0 sm:border-r border-slate-100 dark:border-slate-800">
            <div className="px-3.5 py-3 flex-1 overflow-hidden">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">{isHi ? 'विवरण' : 'Details'}</p>
              <InfoRow icon={User}       label={isHi ? 'द्वारा' : 'By'}       value={userName}    iconColor="text-violet-500" />
              <InfoRow icon={Building2}  label={isHi ? 'जिला' : 'District'} value={district}    iconColor="text-sky-500" />
              <InfoRow icon={MapPin}     label={isHi ? 'गाँव' : 'Village'}  value={village}     iconColor="text-emerald-500" />
              <InfoRow icon={Phone}      label={isHi ? 'मोबाइल' : 'Mobile'}   value={userMobile}  iconColor="text-amber-500" />
              <InfoRow icon={Navigation} label="GPS"
                value={gps ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : (isHi ? 'उपलब्ध नहीं' : 'N/A')}
                iconColor="text-red-500"
              />
              <InfoRow icon={Shield}     label={isHi ? 'सूचित' : 'Alerted'}
                value={responders !== '—' ? (isHi ? `${responders} लोग` : `${responders} people`) : '—'}
                iconColor="text-indigo-500"
              />
              {!isSOS && notif.message && (
                <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                  {notif.message}
                </p>
              )}
            </div>

            {isSOS && (
              <div className="px-3.5 pb-3 pt-2 space-y-1.5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">⚡ {isHi ? 'त्वरित कार्रवाई' : 'Quick Actions'}</p>
                <a href="tel:112"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] font-black rounded-lg transition-colors w-full">
                  🚔 {isHi ? '112 पुलिस कॉल' : 'Call 112 Police'}
                </a>
                <a href="tel:108"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black rounded-lg transition-colors w-full">
                  🚑 {isHi ? '108 एम्बुलेंस' : 'Call 108 Ambulance'}
                </a>
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-black rounded-lg transition-colors w-full">
                    🗺️ {isHi ? 'गूगल मैप्स' : 'Google Maps'}
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col min-w-0 min-h-[260px]">
            {embedUrl ? (
              <>
                <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-red-500" />
                    <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">{isHi ? 'लाइव लोकेशन' : 'Live Location'}</span>
                    {gps && <span className="text-[9px] text-slate-400 font-mono">{gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}</span>}
                  </div>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[10px] font-bold text-sky-600 hover:text-sky-700">
                    {isHi ? 'पूरा मैप खोलें' : 'Open full map'} <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
                <iframe
                  title={isHi ? 'आपातकालीन स्थान' : 'Emergency Location'} src={embedUrl}
                  className="flex-1 w-full" style={{ border: 0 }}
                  allowFullScreen loading="lazy"
                />
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 text-slate-300 p-6">
                <Bell className="w-9 h-9 opacity-30" />
                <p className="text-xs text-slate-400 font-bold">{isHi ? 'कोई GPS लोकेशन संलग्न नहीं' : 'No GPS location attached'}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Main Page ──────────────────────────────────────────────────────────────────
const AdminNotifications = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [activeTab, setActiveTab] = useState('broadcast'); // broadcast | history | sos

  const [title, setTitle]           = useState('');
  const [message, setMessage]       = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [loading, setLoading]       = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedNotif, setSelectedNotif] = useState(null);
  const tableRef = useRef();

  // Live SOS logs tab state
  const [sosLogs, setSosLogs] = useState([]);
  const [sosLoading, setSosLoading] = useState(false);
  const [sosSearch, setSosSearch] = useState('');

  const fetchSosLogs = async () => {
    setSosLoading(true);
    try {
      const res = await api.get('/emergency/sos/logs?limit=50');
      setSosLogs(res.data?.logs || res.data?.data || []);
    } catch {
      toast.error(isHi ? 'SOS अलर्ट लोड करने में विफल' : 'Failed to load SOS alerts');
    } finally {
      setSosLoading(false);
    }
  };

  const handleUpdateSosStatus = async (id, nextStatus) => {
    try {
      await api.put(`/emergency/sos/${id}/status`, { status: nextStatus });
      toast.success(isHi ? 'SOS स्थिति अपडेट की गई' : 'SOS status updated');
      fetchSosLogs();
    } catch {
      toast.error(isHi ? 'SOS स्थिति अपडेट करने में विफल' : 'Failed to update SOS status');
    }
  };

  useEffect(() => {
    if (activeTab === 'sos') {
      fetchSosLogs();
    }
  }, [activeTab]);

  const templates = [
    {
      label: isHi ? 'मौसम चेतावनी' : 'Weather Alert',
      title: isHi ? 'मौसम चेतावनी: भारी बारिश की संभावना' : 'Weather Alert: Heavy Rain Expected',
      message: isHi
        ? 'अगले 24 घंटों में तेज़ हवा और बारिश की संभावना है। कृपया कटी हुई फसल को सुरक्षित स्थान पर रखें।'
        : 'Heavy rain and gusty winds expected in the next 24 hours. Please secure harvested crops.'
    },
    {
      label: isHi ? 'मंडी भाव अपडेट' : 'Mandi Update',
      title: isHi ? 'आज के ताज़ा मंडी भाव जारी' : 'Today’s Live Mandi Rates Updated',
      message: isHi
        ? 'गेहूँ, धान, सरसों और आलू के आज के लाइव मंडी भाव पोर्टल पर अपडेट हो गए हैं।'
        : 'Latest wholesale mandi rates for wheat, paddy, mustard, and potato are now live.'
    },
    {
      label: isHi ? 'सरकारी योजना' : 'Scheme Deadline',
      title: isHi ? 'किसान योजना ई-केवाईसी अंतिम तिथि' : 'PM-KISAN e-KYC Reminder',
      message: isHi
        ? 'सभी किसान भाई-बहन अगली किस्त के लिए अपना आधार e-KYC शीघ्र पूरा करें।'
        : 'Farmers are requested to complete Aadhaar e-KYC before the deadline to receive the next installment.'
    },
    {
      label: isHi ? 'रखरखाव सूचना' : 'Maintenance',
      title: isHi ? 'निर्धारित सिस्टम रखरखाव' : 'Scheduled System Maintenance',
      message: isHi
        ? 'आज रात 11:30 से 12:00 बजे तक पोर्टल अपडेट के कारण सेवाएं अस्थायी रूप से धीमी रह सकती हैं।'
        : 'Portal services may be briefly unavailable tonight from 11:30 PM to 12:00 AM for upgrades.'
    }
  ];

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!title || !message) {
      toast.error(isHi ? 'शीर्षक और संदेश आवश्यक हैं' : 'Title and message are required');
      return;
    }
    try {
      setLoading(true);
      setSuccessMsg('');
      const res = await api.post('/admin/notifications/broadcast', { title, message, targetRole });
      toast.success(isHi ? 'प्रसारण भेजा गया!' : 'Broadcast sent!');
      setSuccessMsg(res.data?.message || (isHi ? 'सूचना सभी लक्षित उपयोगकर्ताओं को भेज दी गई।' : 'Notification sent to target users.'));
      setTitle('');
      setMessage('');
      setTargetRole('all');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रसारण भेजने में विफल' : 'Failed to send broadcast'));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (row) => {
    try {
      await api.delete(`/admin/notifications/${row._id}`);
      toast.success(isHi ? 'हटाया गया' : 'Deleted');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'हटाने में विफल' : 'Failed to delete'));
    }
  };

  const filteredSos = useMemo(() => {
    if (!sosSearch.trim()) return sosLogs;
    const q = sosSearch.toLowerCase();
    return sosLogs.filter((s) =>
      `${s.userName || ''} ${s.district || ''} ${s.village || ''} ${s.userMobile || s.mobile || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [sosLogs, sosSearch]);

  const columns = [
    {
      field: 'title', headerName: isHi ? 'अलर्ट शीर्षक' : 'Alert Title', width: '32%',
      renderCell: ({ row }) => {
        const isSOS = row.title?.toLowerCase().includes('sos') || row.title?.includes('आपातकालीन');
        return (
          <div className="flex items-center gap-2">
            <span className={`shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-[11px] ${isSOS ? 'bg-red-100' : 'bg-emerald-100'}`}>
              {isSOS ? '🚨' : '📢'}
            </span>
            <span className={`text-xs font-bold truncate max-w-[200px] ${isSOS ? 'text-red-700 dark:text-red-400' : 'text-foreground'}`}>
              {row.title}
            </span>
          </div>
        );
      }
    },
    {
      field: 'message', headerName: isHi ? 'संदेश पूर्वावलोकन' : 'Message Preview', width: '43%',
      renderCell: ({ value }) => (
        <span className="text-xs text-muted-foreground truncate block max-w-xs">{value}</span>
      )
    },
    {
      field: 'createdAt', headerName: isHi ? 'भेजा गया समय' : 'Sent At', width: '25%',
      renderCell: ({ value }) => value
        ? <span className="text-[11px] text-muted-foreground">
            {new Date(value).toLocaleString('en-IN', {
              day: 'numeric', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            })}
          </span>
        : '—'
    }
  ];

  const tabs = [
    { id: 'broadcast', label: isHi ? 'प्रसारण भेजें' : 'Compose Broadcast', icon: Send },
    { id: 'history', label: isHi ? 'प्रसारण इतिहास' : 'Broadcast History', icon: History },
    { id: 'sos', label: isHi ? 'लाइव SOS अलर्ट' : 'Live SOS Alerts', icon: Siren }
  ];

  return (
    <div className="space-y-4">
      {selectedNotif && (
        <NotifDetailModal notif={selectedNotif} onClose={() => setSelectedNotif(null)} isHi={isHi} />
      )}

      {/* Compact Header */}
      <div className="bg-card rounded-xl border border-border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight font-heading">
              {isHi ? 'सूचना और SOS केंद्र' : 'Notification & SOS Center'}
            </h1>
            <p className="text-[11px] text-muted-foreground truncate">
              {isHi
                ? 'भूमिका-आधारित अलर्ट प्रसारित करें, प्रसारण इतिहास देखें और लाइव SOS ट्रैक करें'
                : 'Send role-targeted broadcasts, inspect history, and monitor live GPS SOS alerts'}
            </p>
          </div>
        </div>
      </div>

      {/* Compact Pill Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-card rounded-xl border border-border overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMPOSE BROADCAST */}
      {activeTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-card rounded-xl border border-border p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  {isHi ? 'सिस्टम सूचना प्रसारित करें' : 'Broadcast System Notification'}
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {isHi ? 'सभी उपयोगकर्ताओं या विशिष्ट भूमिकाओं को तुरंत अलर्ट भेजें' : 'Dispatch instant alerts to all users or specific roles'}
                </p>
              </div>
            </div>

            {/* Quick Templates */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                {isHi ? 'त्वरित टेम्पलेट्स' : 'Quick Templates'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => { setTitle(tpl.title); setMessage(tpl.message); }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-muted/50 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300 border border-border transition-colors cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {successMsg && (
              <div className="flex items-center gap-2 p-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">{successMsg}</p>
              </div>
            )}

            <form onSubmit={handleBroadcast} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  {isHi ? 'लक्षित दर्शक' : 'Target Audience'}
                </label>
                <select
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-xs font-medium text-foreground focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  value={targetRole}
                  onChange={e => setTargetRole(e.target.value)}
                >
                  <option value="all">👥 {isHi ? 'सभी उपयोगकर्ता' : 'All Users'}</option>
                  <option value="user">👤 {isHi ? 'नागरिक / किसान (Users)' : 'Citizens / Farmers'}</option>
                  <option value="provider">🚜 {isHi ? 'सेवा प्रदाता (Providers)' : 'Service Providers'}</option>
                  <option value="panchayat_admin">🏛️ {isHi ? 'ग्राम प्रधान (Panchayat Admin)' : 'Gram Pradhans'}</option>
                  <option value="district_officer">🏢 {isHi ? 'ज़िला अधिकारी (District Officer)' : 'District Officers'}</option>
                  <option value="admin">🛡️ {isHi ? 'केवल एडमिन' : 'Admins Only'}</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {isHi ? 'शीर्षक' : 'Title'} <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-muted-foreground">{title.length}/100</span>
                </div>
                <input
                  type="text"
                  maxLength={100}
                  placeholder={isHi ? 'उदा. आज रात निर्धारित रखरखाव' : 'e.g. Scheduled Maintenance Tonight'}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-xs text-foreground focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {isHi ? 'संदेश' : 'Message'} <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-muted-foreground">{message.length}/400</span>
                </div>
                <textarea
                  maxLength={400}
                  placeholder={isHi ? 'अपना सूचना संदेश यहाँ लिखें...' : 'Write your notification message here...'}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-xs text-foreground focus:ring-2 focus:ring-emerald-500/30 focus:outline-none resize-none"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  rows={3}
                  required
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" variant="save" size="sm" isLoading={loading} className="text-xs px-4">
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  {loading ? (isHi ? 'प्रसारित हो रहा है...' : 'Broadcasting...') : (isHi ? 'प्रसारण भेजें' : 'Send Broadcast')}
                </Button>
              </div>
            </form>
          </div>

          {/* Right Column: Live Notification Preview + Guide */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-card rounded-xl border border-border p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">{isHi ? 'लाइव सूचना पूर्वावलोकन' : 'Live Notification Preview'}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                  {targetRole === 'all' ? (isHi ? 'सभी' : 'All') : targetRole}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-border bg-muted/30 flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-foreground truncate">
                      {title || (isHi ? 'यहाँ आपका शीर्षक दिखेगा' : 'Your notification title')}
                    </p>
                    <span className="text-[10px] text-muted-foreground shrink-0">{isHi ? 'अभी' : 'Just now'}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-3">
                    {message || (isHi ? 'टाइप करते ही उपयोगकर्ता के मोबाइल/ऐप पर दिखने वाला संदेश यहाँ दिखेगा।' : 'Live preview of what citizens will receive on their device.')}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-sky-50/70 dark:bg-sky-950/20 rounded-xl border border-sky-200/70 dark:border-sky-900/40 p-4 space-y-2">
              <h3 className="text-xs font-bold text-sky-900 dark:text-sky-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> {isHi ? 'प्रसारण सुझाव' : 'Broadcast Tips'}
              </h3>
              <ul className="text-[11px] text-sky-800 dark:text-sky-300 space-y-1 list-disc list-inside">
                <li>{isHi ? 'शीर्षक संक्षिप्त (40-60 अक्षर) रखें।' : 'Keep titles short and actionable.'}</li>
                <li>{isHi ? 'सही भूमिका चुनने से अनावश्यक अलर्ट नहीं जाते।' : 'Target specific roles to avoid alert fatigue.'}</li>
                <li>{isHi ? 'लाइव SOS अलर्ट के लिए "लाइव SOS अलर्ट" टैब देखें।' : 'Use the Live SOS Alerts tab for emergency tracking.'}</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BROADCAST HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-card rounded-xl border border-border p-4 shadow-xs">
          <GenericAdminTable
            ref={tableRef}
            title={isHi ? 'प्रसारण इतिहास' : 'Broadcast History'}
            endpoint="/admin/notifications"
            columns={columns}
            onDelete={handleDelete}
            onView={row => setSelectedNotif(row)}
          />
        </div>
      )}

      {/* TAB 3: LIVE SOS ALERTS */}
      {activeTab === 'sos' && (
        <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20">
            <div className="flex items-center gap-2">
              <Siren className="w-4 h-4 text-rose-600" />
              <h3 className="text-xs font-bold text-foreground">
                {isHi ? 'आपातकालीन SOS लॉग्स (लाइव GPS)' : 'Emergency SOS Logs (Live GPS)'}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {filteredSos.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={sosSearch}
                  onChange={(e) => setSosSearch(e.target.value)}
                  placeholder={isHi ? 'नाम, जिला या मोबाइल...' : 'Name, district or mobile...'}
                  className="pl-8 pr-3 py-1 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
                />
              </div>
              <Button variant="outline" size="icon" className="h-7 w-7 p-0" onClick={fetchSosLogs}>
                <RefreshCw className={`w-3.5 h-3.5 ${sosLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {sosLoading ? (
            <div className="py-12 flex justify-center">
              <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-rose-600" />
            </div>
          ) : filteredSos.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              {isHi ? 'कोई आपातकालीन SOS लॉग नहीं मिला।' : 'No emergency SOS logs found.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-muted/30 border-b border-border text-[10px] font-bold uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2.5 px-4">{isHi ? 'नागरिक / मोबाइल' : 'Citizen / Mobile'}</th>
                    <th className="py-2.5 px-4">{isHi ? 'स्थान' : 'Location'}</th>
                    <th className="py-2.5 px-4">{isHi ? 'स्थिति' : 'Status'}</th>
                    <th className="py-2.5 px-4">{isHi ? 'समय' : 'Time'}</th>
                    <th className="py-2.5 px-4 text-right">{isHi ? 'कार्रवाई' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-xs">
                  {filteredSos.map((s) => (
                    <tr key={s._id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-foreground">{s.userName || (isHi ? 'अनाम' : 'Anonymous')}</div>
                        <div className="text-[11px] text-muted-foreground">{s.userMobile || s.mobile || '—'}</div>
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-muted-foreground">
                        {[s.village, s.district].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          value={s.status || 'sent'}
                          onChange={(e) => handleUpdateSosStatus(s._id, e.target.value)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border cursor-pointer focus:outline-none ${
                            s.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                              : s.status === 'acknowledged'
                              ? 'bg-sky-100 text-sky-700 border-sky-200'
                              : 'bg-rose-100 text-rose-700 border-rose-200'
                          }`}
                        >
                          <option value="sent">{isHi ? 'भेजा गया' : 'Sent'}</option>
                          <option value="acknowledged">{isHi ? 'स्वीकृत' : 'Acknowledged'}</option>
                          <option value="resolved">{isHi ? 'हल किया गया' : 'Resolved'}</option>
                          <option value="false_alarm">{isHi ? 'गलत अलार्म' : 'False Alarm'}</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-muted-foreground">
                        {s.createdAt ? new Date(s.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedNotif({
                            title: `SOS Alert — ${s.userName || 'Citizen'}`,
                            message: `SOS triggered by ${s.userName || 'Anonymous'} at GPS (${s.latitude}, ${s.longitude}) District: ${s.district || 'Unknown'}`,
                            createdAt: s.createdAt
                          })}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 text-[11px] font-bold cursor-pointer"
                        >
                          {isHi ? 'मैप व विवरण' : 'Map & Details'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminNotifications;
