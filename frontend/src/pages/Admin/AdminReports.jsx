import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import {
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  Users, Calendar, Layers, Coins, Landmark, Inbox,
  TrendingUp, BarChart3, RefreshCw, Activity,
  FileText, PhoneCall, Search, Briefcase, Store, Hammer,
  ArrowUpRight, MapPin, Wallet, Tractor, Truck, HardHat, Zap, Droplets, Plus,
  ShieldCheck, AlertTriangle, Sprout, KeyRound, Download, Star, Bell,
  Building2, BookOpen, Cpu, Megaphone, CheckCircle2, Clock
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const CHART_COLORS = ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#f43f5e', '#8b5cf6', '#14b8a6'];

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  district_admin: 'District Officer',
  panchayat_admin: 'Gram Pradhan',
  sachiv: 'Gram Sachiv',
  ward_member: 'Ward Member',
  provider: 'Provider',
  user: 'Villager'
};

const ANALYTICS_TABS = [
  { id: 'overview', label: 'All Overview' },
  { id: 'users', label: 'Users & KYC' },
  { id: 'services', label: 'Services & Finance' },
  { id: 'panchayat', label: 'Panchayat & Safety' },
  { id: 'economy', label: 'Kisan & System' }
];

const AdminReports = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReports = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const response = await api.get('/admin/reports');
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch reports', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    document.title = isHi ? 'विश्लेषण और प्लेटफ़ॉर्म टेलीमेट्री | ग्रामसाथी' : 'Analytics & Platform Telemetry | GramSathi';
    fetchReports();
  }, [fetchReports, isHi]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 dark:border-slate-800 border-t-emerald-600" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 text-center text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 rounded-xl border border-rose-200/60 dark:border-rose-900/40">
        {isHi ? 'विश्लेषण टेलीमेट्री लोड करने में त्रुटि। कृपया रिफ्रेश करें।' : 'Error loading analytics telemetry. Please refresh.'}
      </div>
    );
  }

  const roleLabels = {
    super_admin: isHi ? 'सुपर एडमिन' : 'Super Admin',
    admin: isHi ? 'एडमिन' : 'Admin',
    district_admin: isHi ? 'जिला अधिकारी' : 'District Officer',
    panchayat_admin: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan',
    sachiv: isHi ? 'ग्राम सचिव' : 'Gram Sachiv',
    ward_member: isHi ? 'वार्ड सदस्य' : 'Ward Member',
    provider: isHi ? 'सेवा प्रदाता' : 'Provider',
    user: isHi ? 'ग्रामीण' : 'Villager'
  };

  const analyticsTabs = [
    { id: 'overview', label: isHi ? 'संपूर्ण अवलोकन' : 'All Overview' },
    { id: 'users', label: isHi ? 'उपयोगकर्ता व KYC' : 'Users & KYC' },
    { id: 'services', label: isHi ? 'सेवाएं व वित्त' : 'Services & Finance' },
    { id: 'panchayat', label: isHi ? 'पंचायत व सुरक्षा' : 'Panchayat & Safety' },
    { id: 'economy', label: isHi ? 'किसान व सिस्टम' : 'Kisan & System' }
  ];

  const s = data.summary || {};
  const kyc = data.kyc || {};
  const g = data.governance || {};
  const eco = data.economy || {};
  const sys = data.system || {};
  const trendData = data.monthlyTrend6M || [];
  const inventoryData = data.serviceInventory || [];
  const statusData = data.statusBreakdown || [];
  const paymentData = data.paymentBreakdown || [];
  const userStatusData = data.userStatusDistribution || [];
  const roleData = (data.roleDistribution || []).map((r) => ({
    name: roleLabels[r._id] || ROLE_LABELS[r._id] || r._id || (isHi ? 'उपयोगकर्ता' : 'User'),
    value: r.count
  }));
  const topVillages = data.activeVillages || [];
  const recentActivities = data.recentActivities || [];

  const handleExportReport = () => {
    const rows = [
      ['Section', 'Metric', 'Value'],
      ['Users', 'Total Accounts', s.totalAllAccounts || 0],
      ['Users', 'Villager Users', s.totalUsers || 0],
      ['Users', 'Service Providers', s.totalProviders || 0],
      ['KYC', 'Pending Verifications', kyc.pending || 0],
      ['KYC', 'Approved Verifications', kyc.approved || 0],
      ['KYC', 'Rejected Verifications', kyc.rejected || 0],
      ['Services', 'Total Service Listings', s.totalServicesListed || 0],
      ['Services', 'Custom Service Categories', s.customCategoriesCount || 0],
      ['Bookings', 'Total Bookings', s.totalBookings || 0],
      ['Bookings', 'Average Rating', s.avgRating || 0],
      ['Finance', 'Gross Revenue (INR)', s.totalRevenue || 0],
      ['Finance', 'Platform Commission 10% (INR)', s.totalCommission || 0],
      ['Finance', 'Provider Payouts 90% (INR)', s.totalProviderEarnings || 0],
      ['Panchayat', 'Total Complaints', g.complaintsTotal || 0],
      ['Panchayat', 'Pending Complaints', g.complaintsPending || 0],
      ['Panchayat', 'Resolved Complaints', g.complaintsResolved || 0],
      ['Panchayat', 'Escalated >7d Complaints', g.complaintsEscalated || 0],
      ['Panchayat', 'Vikas Karya Projects', g.worksTotal || 0],
      ['Panchayat', 'Vikas Karya Budget (INR)', g.worksBudget || 0],
      ['Panchayat', 'Announcements / Notices', g.announcementsTotal || 0],
      ['Governance', 'Government Schemes', g.schemesTotal || 0],
      ['Safety', 'Emergency Helplines', g.emergencyTotal || 0],
      ['Safety', 'SOS Emergency Logs', g.sosTotal || 0],
      ['Safety', 'Lost & Found Open', g.lostFoundOpen || 0],
      ['Support', 'Support Tickets Open', g.supportOpen || 0],
      ['Economy', 'Local Jobs Posted', eco.jobsTotal || 0],
      ['Economy', 'Gram Bazaar Listings', eco.bazaarTotal || 0],
      ['Economy', 'Village Directory Businesses', eco.businessesTotal || 0],
      ['Economy', 'Kisan Khata Entries', eco.khataCount || 0],
      ['Economy', 'Mandi Price Alerts', eco.mandiAlertsCount || 0],
      ['Content', 'CMS Pages', eco.cmsTotal || 0],
      ['Content', 'Notifications Sent', eco.notificationsTotal || 0],
      ['System', 'Activity Logs', sys.activityTotal || 0],
      ['System', 'Audit Logs', sys.auditTotal || 0]
    ];
    const csv = 'data:text/csv;charset=utf-8,\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `GramSathi_Full_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success(isHi ? 'पूर्ण विश्लेषण CSV निर्यात किया गया' : 'Full analytics CSV exported');
  };

  const tooltipStyle = {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderRadius: '0.6rem',
    fontSize: '12px',
    color: '#0f172a',
    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
    padding: '8px 12px'
  };

  const executiveKpis = [
    {
      label: isHi ? 'कुल खाते' : 'Total Accounts',
      value: s.totalAllAccounts || 0,
      sub: isHi ? `${s.totalUsers || 0} उपयोगकर्ता · ${s.totalProviders || 0} प्रदाता` : `${s.totalUsers || 0} users · ${s.totalProviders || 0} providers`,
      icon: Users,
      tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400',
      to: '/admin/users'
    },
    {
      label: isHi ? 'सेवा सूचियां' : 'Service Listings',
      value: s.totalServicesListed || 0,
      sub: isHi ? `5 मुख्य + ${s.customCategoriesCount || 0} कस्टम` : `5 core + ${s.customCategoriesCount || 0} custom`,
      icon: Layers,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
      to: '/admin/services'
    },
    {
      label: isHi ? 'कुल बुकिंग' : 'Total Bookings',
      value: s.totalBookings || 0,
      sub: s.reviewsCount ? (isHi ? `★ ${s.avgRating} (${s.reviewsCount} समीक्षाएं)` : `★ ${s.avgRating} (${s.reviewsCount} reviews)`) : (isHi ? 'अभी कोई समीक्षा नहीं' : 'No reviews yet'),
      icon: Calendar,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
      to: '/admin/bookings'
    },
    {
      label: isHi ? 'प्लेटफ़ॉर्म वॉल्यूम' : 'Platform Volume',
      value: `₹${(s.totalRevenue || 0).toLocaleString('en-IN')}`,
      sub: isHi ? `शुल्क: ₹${(s.totalCommission || 0).toLocaleString('en-IN')}` : `Fee: ₹${(s.totalCommission || 0).toLocaleString('en-IN')}`,
      icon: Coins,
      tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400',
      to: '/admin/bookings'
    },
    {
      label: isHi ? 'पंचायत' : 'Panchayat',
      value: g.complaintsTotal || 0,
      sub: isHi ? `${g.complaintsPending || 0} लंबित · ${g.complaintsEscalated || 0} एस्केलेटेड` : `${g.complaintsPending || 0} pending · ${g.complaintsEscalated || 0} escalated`,
      icon: Landmark,
      tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
      to: '/admin/panchayat'
    },
    {
      label: isHi ? 'सहायता व SOS' : 'Support & SOS',
      value: (g.supportOpen || 0) + (g.sosTotal || 0),
      sub: isHi ? `${g.supportOpen || 0} खुला इनबॉक्स · ${g.sosTotal || 0} SOS` : `${g.supportOpen || 0} open inbox · ${g.sosTotal || 0} SOS`,
      icon: Inbox,
      tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
      to: '/admin/support'
    }
  ];

  const inventoryMeta = [
    { key: 'Tractors', label: isHi ? 'ट्रैक्टर' : 'Tractors', icon: Tractor, color: 'bg-amber-500', soft: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400', to: '/admin/tractors' },
    { key: 'JCB', label: isHi ? 'जेसीबी' : 'JCB', icon: Truck, color: 'bg-orange-500', soft: 'bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400', to: '/admin/jcb' },
    { key: 'Labour', label: isHi ? 'मजदूर' : 'Labour', icon: HardHat, color: 'bg-sky-500', soft: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400', to: '/admin/labour' },
    { key: 'Electricians', label: isHi ? 'इलेक्ट्रीशियन' : 'Electricians', icon: Zap, color: 'bg-indigo-500', soft: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400', to: '/admin/electricians' },
    { key: 'Plumbers', label: isHi ? 'प्लंबर' : 'Plumbers', icon: Droplets, color: 'bg-rose-500', soft: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400', to: '/admin/plumbers' },
    { key: 'Custom', label: isHi ? 'कस्टम' : 'Custom', icon: Layers, color: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400', to: '/admin/services' }
  ];
  const maxInventory = Math.max(1, ...inventoryData.map((i) => i.count || 0));

  const ecosystemModules = [
    { label: isHi ? 'सरकारी योजनाएं' : 'Gov. Schemes', value: g.schemesTotal || 0, tag: isHi ? `${g.schemesActive || 0} सक्रिय` : `${g.schemesActive || 0} Active`, icon: FileText, tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/70 dark:border-emerald-800', to: '/admin/schemes' },
    { label: isHi ? 'विकास कार्य' : 'Vikas Karya', value: g.worksTotal || 0, tag: g.worksBudget ? `₹${(g.worksBudget / 100000).toFixed(1)}L · ${g.worksAvgProgress}%` : (isHi ? '0 परियोजनाएं' : '0 Projects'), icon: Hammer, tone: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 border-amber-200/70 dark:border-amber-800', to: '/admin/panchayat' },
    { label: isHi ? 'घोषणाएं' : 'Announcements', value: g.announcementsTotal || 0, tag: isHi ? 'सूचनाएं' : 'Notices', icon: Megaphone, tone: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60 border-sky-200/70 dark:border-sky-800', to: '/admin/cms' },
    { label: isHi ? 'आपातकालीन' : 'Emergency', value: g.emergencyTotal || 0, tag: isHi ? `${g.sosTotal || 0} SOS लॉग` : `${g.sosTotal || 0} SOS Logs`, icon: PhoneCall, tone: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 border-rose-200/70 dark:border-rose-800', to: '/admin/emergency' },
    { label: isHi ? 'खोया और पाया' : 'Lost & Found', value: (g.lostFoundOpen || 0) + (g.lostFoundResolved || 0), tag: isHi ? `${g.lostFoundOpen || 0} खुले` : `${g.lostFoundOpen || 0} Open`, icon: Search, tone: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/70 dark:border-indigo-800', to: '/admin/lost-found' },
    { label: isHi ? 'सहायता इनबॉक्स' : 'Support Inbox', value: (g.supportOpen || 0) + (g.supportResolved || 0), tag: isHi ? `${g.supportOpen || 0} खुले` : `${g.supportOpen || 0} Open`, icon: Inbox, tone: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60 border-violet-200/70 dark:border-violet-800', to: '/admin/support' }
  ];

  const kisanEconomyCards = [
    { label: isHi ? 'ग्राम बाजार' : 'Gram Bazaar', value: eco.bazaarTotal || 0, tag: isHi ? 'बाज़ार आइटम' : 'Marketplace items', icon: Store, tone: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60 border-violet-200/70 dark:border-violet-800', to: '/marketplace' },
    { label: isHi ? 'गाँव निर्देशिका' : 'Village Directory', value: eco.businessesTotal || 0, tag: isHi ? 'स्थानीय दुकानें व व्यवसाय' : 'Local shops & businesses', icon: Building2, tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/70 dark:border-emerald-800', to: '/directory' },
    { label: isHi ? 'स्थानीय नौकरियां' : 'Local Jobs', value: eco.jobsTotal || 0, tag: isHi ? 'नौकरी के अवसर' : 'Job openings', icon: Briefcase, tone: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60 border-sky-200/70 dark:border-sky-800', to: '/jobs' },
    { label: isHi ? 'किसान खाता' : 'Kisan Khata', value: eco.khataCount || 0, tag: isHi ? 'कृषि बही प्रविष्टियां' : 'Farm ledger entries', icon: BookOpen, tone: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 border-amber-200/70 dark:border-amber-800', to: '/kisan-tools' },
    { label: isHi ? 'मंडी अलर्ट' : 'Mandi Alerts', value: eco.mandiAlertsCount || 0, tag: isHi ? 'सक्रिय फसल मूल्य अलर्ट' : 'Active crop price alerts', icon: TrendingUp, tone: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 border-rose-200/70 dark:border-rose-800', to: '/mandi' },
    { label: isHi ? 'CMS व अलर्ट' : 'CMS & Alerts', value: eco.cmsTotal || 0, tag: isHi ? `${eco.notificationsTotal || 0} सूचनाएं भेजी गईं` : `${eco.notificationsTotal || 0} Notifications sent`, icon: Bell, tone: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/70 dark:border-indigo-800', to: '/admin/cms' }
  ];

  const formatUptime = (sec = 0) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m ${sec % 60}s`;
  };

  return (
    <div className="w-full space-y-4">
      {/* Header Bar + 5-Tab Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                  {isHi ? 'विश्लेषण और संपूर्ण प्लेटफ़ॉर्म टेलीमेट्री' : 'Analytics & Full Platform Telemetry'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> {isHi ? 'लाइव' : 'LIVE'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isHi
                  ? 'ग्रामसाथी के सभी 18+ मॉड्यूल रीयल टाइम में ट्रैक किए जाते हैं — उपयोगकर्ता, KYC, सेवाएं, वित्त, पंचायत और ग्रामीण अर्थव्यवस्था।'
                  : 'All 18+ GramSathi modules tracked in real time — users, KYC, services, finance, panchayat & village economy.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {isHi ? 'CSV निर्यात करें' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => fetchReports(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> {isHi ? 'ताज़ा करें' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5 border-t border-slate-100 dark:border-slate-800">
          {analyticsTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Executive 6-KPI Strip (Always visible on Overview) */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {executiveKpis.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                to={card.to}
                className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3.5 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-xs transition-all flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{card.label}</p>
                  <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5 leading-none">{card.value}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">{card.sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* ==================== TAB: USERS & KYC ==================== */}
      {(activeTab === 'overview' || activeTab === 'users') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {activeTab === 'overview' ? (
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isHi ? '6-माह राजस्व और बुकिंग रुझान' : '6-Month Revenue & Bookings Trend'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isHi ? 'मासिक प्लेटफ़ॉर्म वॉल्यूम और पूर्ण ऑर्डर' : 'Rolling monthly platform volume & completed orders'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  <TrendingUp className="w-3 h-3" /> {isHi ? 'पिछले 6 महीने' : 'Last 6 Months'}
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="bookGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <RechartsTooltip contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="Revenue" name={isHi ? 'राजस्व (₹)' : 'Revenue (₹)'} stroke="#10b981" strokeWidth={2.2} fill="url(#revGrad)" />
                    <Area type="monotone" dataKey="Bookings" name={isHi ? 'बुकिंग' : 'Bookings'} stroke="#0ea5e9" strokeWidth={2} fill="url(#bookGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isHi ? 'प्रदाता KYC सत्यापन फ़नल' : 'Provider KYC Verification Funnel'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isHi ? 'प्रदाताओं की लाइव पहचान सत्यापन स्थिति' : 'Live identity verification status across providers'}
                  </p>
                </div>
                <Link to="/admin/verifications" className="text-xs font-semibold text-emerald-600 hover:underline">
                  {isHi ? 'KYC समीक्षा करें →' : 'Review KYC →'}
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-amber-200/70 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 p-4">
                  <Clock className="w-4 h-4 text-amber-600 mb-2" />
                  <p className="text-2xl font-black text-amber-700 dark:text-amber-400">{kyc.pending || 0}</p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">{isHi ? 'समीक्षा लंबित' : 'Pending Review'}</p>
                </div>
                <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-2" />
                  <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{kyc.approved || 0}</p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">{isHi ? 'सत्यापित व स्वीकृत' : 'Verified & Approved'}</p>
                </div>
                <div className="rounded-xl border border-rose-200/70 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/30 p-4">
                  <AlertTriangle className="w-4 h-4 text-rose-600 mb-2" />
                  <p className="text-2xl font-black text-rose-700 dark:text-rose-400">{kyc.rejected || 0}</p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">{isHi ? 'अस्वीकृत' : 'Rejected'}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {isHi ? 'खाता स्थिति विवरण' : 'Account Status Breakdown'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {userStatusData.map((st) => (
                    <span key={st._id || 'unknown'} className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 capitalize">
                      {st._id || 'active'}: <strong>{st.count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Account Role Distribution Donut */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isHi ? 'खाता भूमिका वितरण' : 'Account Role Distribution'}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isHi ? 'सभी भूमिकाओं का लाइव विवरण' : 'Live breakdown across all roles'}
                </p>
              </div>
              <Link to="/admin/roles" className="text-[11px] font-semibold text-emerald-600 hover:underline">
                {isHi ? 'प्रबंधित करें →' : 'Manage →'}
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-2 flex-1">
              <div className="h-48 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={roleData.length > 0 ? roleData : [{ name: isHi ? 'कोई खाता नहीं' : 'No Accounts', value: 1 }]}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {(roleData.length > 0 ? roleData : [{ name: isHi ? 'कोई खाता नहीं' : 'No Accounts', value: 1 }]).map((_, idx) => (
                        <Cell key={idx} fill={roleData.length > 0 ? CHART_COLORS[idx % CHART_COLORS.length] : '#e2e8f0'} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-black text-slate-900 dark:text-white leading-none">
                    {s.totalAllAccounts || 0}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mt-0.5">
                    {isHi ? 'खाते' : 'Accounts'}
                  </span>
                </div>
              </div>
              <div className="space-y-1.5 pr-1">
                {roleData.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: SERVICES & FINANCE ==================== */}
      {(activeTab === 'overview' || activeTab === 'services') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Compact 2-Column Service Supply Grid */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  {isHi ? 'सेवा आपूर्ति सूची' : 'Service Supply Inventory'}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isHi ? `5 मुख्य + ${s.customCategoriesCount || 0} कस्टम श्रेणियां` : `5 core + ${s.customCategoriesCount || 0} custom categories`}
                </p>
              </div>
              <Link to="/admin/services" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold hover:bg-emerald-100">
                {isHi ? 'प्रबंधित करें' : 'Manage'} <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {inventoryMeta.map((meta) => {
                const Icon = meta.icon;
                const match = inventoryData.find((d) => d.name === meta.key);
                const count = match?.count || 0;
                const pct = count > 0 ? Math.max(10, Math.round((count / maxInventory) * 100)) : 0;
                return (
                  <Link
                    key={meta.key}
                    to={meta.to}
                    className="group rounded-xl border border-slate-200/70 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 bg-slate-50/40 dark:bg-slate-800/30 p-2.5 transition-all"
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.soft}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {meta.label}
                        </span>
                      </div>
                      <span className="text-sm font-black text-slate-900 dark:text-white shrink-0">{count}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-700/60 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${meta.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Clean Light Finance Card (No Dark Background) */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex-1 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800 text-emerald-600 flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {isHi ? 'राजस्व और भुगतान' : 'Revenue & Payouts'}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {isHi ? `10% प्लेटफ़ॉर्म · 90% प्रदाता · ★ ${s.avgRating || '0.0'}` : `10% platform · 90% providers · ★ ${s.avgRating || '0.0'}`}
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  INR (₹)
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 bg-slate-50/80 dark:bg-slate-800/40 rounded-xl px-3.5 py-2.5 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {isHi ? 'सकल पूर्ण वॉल्यूम' : 'Gross Completed Volume'}
                </span>
                <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                  ₹{(s.totalRevenue || 0).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="space-y-2">
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                  <div className="h-full bg-emerald-500" style={{ width: '10%' }} />
                  <div className="h-full bg-sky-500" style={{ width: '90%' }} />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900 px-3 py-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {isHi ? 'प्लेटफ़ॉर्म (10%)' : 'Platform (10%)'}
                    </span>
                    <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                      ₹{(s.totalCommission || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="rounded-xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200/60 dark:border-sky-900 px-3 py-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                      {isHi ? 'प्रदाता (90%)' : 'Providers (90%)'}
                    </span>
                    <span className="text-sm font-extrabold text-sky-700 dark:text-sky-300">
                      ₹{(s.totalProviderEarnings || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {activeTab === 'services' && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    {isHi ? 'बुकिंग स्थितियां' : 'Booking Statuses'}
                  </p>
                  {statusData.length === 0 ? (
                    <p className="text-xs text-slate-400">{isHi ? 'अभी कोई बुकिंग नहीं' : 'No bookings yet'}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {statusData.map((b) => (
                        <span key={b._id} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold capitalize text-slate-700 dark:text-slate-200">
                          {b._id}: <strong>{b.count}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    {isHi ? 'भुगतान के तरीके व समीक्षाएं' : 'Payment Modes & Reviews'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {paymentData.map((p) => (
                      <span key={p._id} className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {p._id}: <strong>{p.count}</strong>
                      </span>
                    ))}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-xs font-semibold text-amber-700 dark:text-amber-400">
                      <Star className="w-3 h-3 fill-amber-400" /> {s.avgRating || 0} ({s.reviewsCount || 0})
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB: PANCHAYAT & SAFETY (COMPACT HORIZONTAL) ==================== */}
      {(activeTab === 'overview' || activeTab === 'panchayat') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                {isHi ? 'शासन, पंचायत और सुरक्षा पल्स' : 'Governance, Panchayat & Safety Pulse'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isHi ? 'सीधे प्रबंधित करने के लिए किसी भी मॉड्यूल टाइल पर क्लिक करें' : 'Click any module tile to manage directly'}
              </p>
            </div>
            <Link to="/admin/district-panchayats" className="text-xs font-semibold text-emerald-600 hover:underline">
              {isHi ? 'जिला मॉनिटर →' : 'District Monitor →'}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
            {ecosystemModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.label}
                  to={mod.to}
                  className="group rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 px-3 py-2.5 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-white dark:hover:bg-slate-900 transition-all flex items-center gap-2.5"
                >
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${mod.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-black text-slate-900 dark:text-white leading-none">{mod.value}</span>
                      <span className="text-[10px] font-semibold text-slate-400 truncate">{mod.tag}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate mt-0.5">{mod.label}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB: KISAN ECONOMY & SYSTEM HEALTH (COMPACT HORIZONTAL) ==================== */}
      {(activeTab === 'overview' || activeTab === 'economy') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                {isHi ? 'किसान उपकरण, ग्रामीण अर्थव्यवस्था और सिस्टम' : 'Kisan Tools, Village Economy & System'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isHi ? 'ग्राम बाजार, निर्देशिका, नौकरियां, खाता, मंडी अलर्ट और सर्वर स्वास्थ्य' : 'Gram Bazaar, Directory, Jobs, Khata, Mandi Alerts & Server Health'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800 font-semibold">
                <Cpu className="w-3.5 h-3.5" /> {formatUptime(sys.uptimeSeconds)} · {sys.memoryMB || 0} MB
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                {isHi ? `${sys.activityTotal || 0} गतिविधि · ${sys.auditTotal || 0} ऑडिट` : `${sys.activityTotal || 0} Activity · ${sys.auditTotal || 0} Audit`}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
            {kisanEconomyCards.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.label}
                  to={mod.to}
                  className="group rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 px-3 py-2.5 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-white dark:hover:bg-slate-900 transition-all flex items-center gap-2.5"
                >
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${mod.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-black text-slate-900 dark:text-white leading-none">{mod.value}</span>
                      <span className="text-[10px] font-semibold text-slate-400 truncate">{mod.tag}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate mt-0.5">{mod.label}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== BOTTOM LIVE TIMELINE + TOP VILLAGES (COMPACT) ==================== */}
      {(activeTab === 'overview' || activeTab === 'economy') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800 text-emerald-600 flex items-center justify-center">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  {isHi ? 'हाल की लाइव गतिविधि' : 'Recent Live Activity'}
                </h2>
              </div>
              <Link to="/admin/logs" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:bg-emerald-50 hover:text-emerald-700">
                {isHi ? 'पूर्ण लॉग' : 'Full Logs'} <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            {recentActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 my-auto">
                {isHi ? 'अभी तक कोई गतिविधि दर्ज नहीं की गई है।' : 'No activity recorded yet.'}
              </div>
            ) : (
              <div className="relative pl-4 space-y-2 max-h-[280px] overflow-y-auto thin-scrollbar pr-1 before:content-[''] before:absolute before:left-[13px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
                {recentActivities.map((act) => {
                  const actionStr = String(act.action || '').toUpperCase();
                  let EventIcon = Activity;
                  let nodeCls = 'bg-slate-100 text-slate-600 border-slate-200';
                  let pillCls = 'bg-slate-100 text-slate-700';
                  if (actionStr.includes('SOS') || actionStr.includes('DELETE') || actionStr.includes('BAN')) {
                    EventIcon = AlertTriangle;
                    nodeCls = 'bg-rose-50 text-rose-600 border-rose-200';
                    pillCls = 'bg-rose-50 text-rose-700';
                  } else if (actionStr.includes('CROP')) {
                    EventIcon = Sprout;
                    nodeCls = 'bg-emerald-50 text-emerald-600 border-emerald-200';
                    pillCls = 'bg-emerald-50 text-emerald-700';
                  } else if (actionStr.includes('AUTH') || actionStr.includes('LOGIN')) {
                    EventIcon = KeyRound;
                    nodeCls = 'bg-sky-50 text-sky-600 border-sky-200';
                    pillCls = 'bg-sky-50 text-sky-700';
                  } else if (actionStr.includes('ADMIN') || actionStr.includes('ROLE')) {
                    EventIcon = ShieldCheck;
                    nodeCls = 'bg-violet-50 text-violet-600 border-violet-200';
                    pillCls = 'bg-violet-50 text-violet-700';
                  }
                  return (
                    <div key={act._id} className="relative flex items-start gap-2.5 pl-3.5">
                      <div className={`absolute -left-4 top-1 w-6 h-6 rounded-full border flex items-center justify-center z-10 ${nodeCls}`}>
                        <EventIcon className="w-3 h-3" />
                      </div>
                      <div className="flex-1 min-w-0 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 px-2.5 py-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${pillCls}`}>
                              {act.action?.replace(/_/g, ' ')}
                            </span>
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                              {act.user?.name || 'System'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                            {act.createdAt ? new Date(act.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{act.details}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200/70 dark:border-rose-800 text-rose-600 flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {isHi ? 'शीर्ष सक्रिय गाँव' : 'Top Active Villages'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isHi ? 'बुकिंग मात्रा के अनुसार रैंक किए गए' : 'Ranked by booking volume'}
                  </p>
                </div>
              </div>
              <Link to="/admin/bookings" className="text-[11px] font-semibold text-emerald-600 hover:underline">
                {isHi ? 'बुकिंग →' : 'Bookings →'}
              </Link>
            </div>
            {topVillages.length === 0 ? (
              <div className="my-auto py-8 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-center space-y-1.5">
                <MapPin className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {isHi ? 'अभी कोई गाँव रैंकिंग नहीं' : 'No village rankings yet'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {isHi ? 'जैसे-जैसे बुकिंग आएंगी, शीर्ष प्रदर्शन करने वाले गाँव यहाँ अपने आप रैंक होंगे।' : 'Top performing villages will rank here automatically as bookings come in.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {topVillages.slice(0, 6).map((v, idx) => {
                  const maxCount = topVillages[0]?.count || 1;
                  const pct = Math.max(12, Math.round((v.count / maxCount) * 100));
                  return (
                    <div key={v._id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                          <span className="w-5 h-5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 text-[10px] font-black inline-flex items-center justify-center">#{idx + 1}</span>
                          {v._id}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {v.count} {isHi ? 'बुकिंग' : 'bookings'} · ₹{(v.revenue || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReports;
