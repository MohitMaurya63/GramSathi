import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, CalendarRange, DollarSign, Wrench, Wifi, Clock, CheckCircle, 
  MapPin, CloudRain, Sun, Cloud, Fuel, Flame, RefreshCw, Search, Bell, Settings, Award, Plus, Briefcase, 
  AlertTriangle, FileText, BarChart, ShoppingBag, Send, X, ShieldAlert, ChevronRight, HelpCircle
} from 'lucide-react';
import { AreaChart, Area, BarChart as RechartsBarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { useLocationContext } from '../../context/LocationContext';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../../components/ui/Button';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

// ----------------------------------------------------
// QUICK ACTION COMPONENT MODALS
// ----------------------------------------------------

const QuickActionModal = ({ isOpen, onClose, title, fields, onSubmit, loading }) => {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (isOpen) {
      const initial = {};
      fields.forEach(f => { initial[f.name] = f.defaultValue || ''; });
      setFormData(initial);
    }
  }, [isOpen, fields]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex justify-between items-center px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="text-sm font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <span className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <Plus className="w-3.5 h-3.5" />
            </span>
            {title}
          </h3>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 overflow-y-auto space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {fields.map((field, idx) => {
              const isFullWidth = field.type === 'textarea' || idx === 0 || field.fullWidth;
              return (
                <div key={field.name} className={isFullWidth ? 'sm:col-span-2' : ''}>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    {field.label}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      name={field.name}
                      value={formData[field.name] || ''}
                      onChange={handleChange}
                      className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {field.options.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      name={field.name}
                      value={formData[field.name] || ''}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      required={field.required}
                      rows={2}
                      className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-none"
                    />
                  ) : (
                    <input
                      type={field.type || 'text'}
                      name={field.name}
                      value={formData[field.name] || ''}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      required={field.required}
                      className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="cancel" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="save" size="sm" isLoading={loading}>
              Create Entry
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ----------------------------------------------------
// MAIN DASHBOARD OVERVIEW REDESIGN
// ----------------------------------------------------

const DashboardOverview = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  
  // Dashboard Metrics & Live Data State
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState(0);

  // High-Density Data Lists
  const [bookings, setBookings] = useState([]);
  const [providers, setProviders] = useState([]);
  const [notices, setNotices] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [marketplace, setMarketplace] = useState([]);
  const [news, setNews] = useState([]);
  const [activeNoticeTab, setActiveNoticeTab] = useState('notices');

  // Active Widgets Tab Selection
  const [activeWidgetTab, setActiveWidgetTab] = useState('mandi');
  
  // Active Analytics Tab Selection
  const [activeChartTab, setActiveChartTab] = useState('bookings');

  // Quick Action Modal States
  const [activeModal, setActiveModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Live Information States
  const [weatherData, setWeatherData] = useState(null);
  const [mandiData, setMandiData] = useState([]);
  const [fuelRates, setFuelRates] = useState(null);
  const [metalRates, setMetalRates] = useState(null);

  const { socket } = useSocket();
  const {
    state: selectedState,
    district: selectedDistrict,
    coords,
    statesList,
    districtsList,
    setState,
    setDistrict
  } = useLocationContext();

  useEffect(() => {
    if (!socket) return;
    const handleOnlineCount = (count) => setOnlineUsers(count);
    const joinAdminRoom = () => socket.emit('joinAdmin');

    socket.on('onlineUsersCount', handleOnlineCount);
    socket.on('connect', joinAdminRoom);
    joinAdminRoom();

    return () => {
      socket.off('onlineUsersCount', handleOnlineCount);
      socket.off('connect', joinAdminRoom);
    };
  }, [socket]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const mandiParams = new URLSearchParams({ limit: '6' });
      if (selectedState) mandiParams.set('state', selectedState);
      if (selectedDistrict) mandiParams.set('district', selectedDistrict);

      const weatherParams = new URLSearchParams();
      if (selectedDistrict) weatherParams.set('district', selectedDistrict);
      if (selectedState) weatherParams.set('state', selectedState);
      else if (coords?.lat && coords?.lon) {
        weatherParams.set('lat', coords.lat);
        weatherParams.set('lon', coords.lon);
      }
      const weatherQuery = weatherParams.toString() ? `?${weatherParams.toString()}` : '';

      const fuelParams = new URLSearchParams();
      if (selectedDistrict) fuelParams.set('district', selectedDistrict);
      if (selectedState) fuelParams.set('state', selectedState);
      const fuelQuery = fuelParams.toString() ? `?${fuelParams.toString()}` : '';

      const [
        statsRes, chartRes, bookingsRes, providersRes, jobsRes, 
        marketplaceRes, noticesRes, newsRes, weatherRes, mandiRes, 
        fuelRes, metalRes, emergencyRes
      ] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/chart-data'),
        api.get('/admin/bookings?limit=5'),
        api.get('/admin/providers?limit=5'),
        api.get('/jobs?limit=5'),
        api.get('/marketplace?limit=5'),
        api.get('/cms?type=notice&limit=5'),
        api.get('/cms?type=news&limit=3'),
        api.get(`/dashboard/weather${weatherQuery}`),
        api.get(`/dashboard/mandi?${mandiParams.toString()}`),
        api.get(`/dashboard/fuel${fuelQuery}`),
        api.get('/dashboard/metals'),
        api.get('/admin/emergency?limit=5')
      ]);

      setStats(statsRes.data);
      setChartData(chartRes.data);
      setBookings(bookingsRes.data?.data || []);
      setProviders(providersRes.data?.data || []);
      setJobs(jobsRes.data?.data || []);
      setMarketplace(marketplaceRes.data?.data || []);
      setNotices(noticesRes.data?.data || []);
      setEmergencyContacts(emergencyRes.data?.data || []);
      setNews(newsRes.data?.data || []);
      
      setWeatherData(weatherRes.data);
      setMandiData(mandiRes.data?.data || (Array.isArray(mandiRes.data) ? mandiRes.data : []));
      setFuelRates(fuelRes.data);
      setMetalRates(metalRes.data);

    } catch (error) {
      console.error('Error fetching admin dashboard overview data', error);
      toast.error('Failed to reload command center metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedState, selectedDistrict, coords?.lat, coords?.lon]);

  const handleBookingOverride = async (bookingId, status) => {
    try {
      await api.put(`/admin/bookings/${bookingId}/status`, { status });
      toast.success(`Booking status overridden to ${status.replace('_', ' ')}`);
      // Refresh listings
      const updatedBookings = await api.get('/admin/bookings?limit=5');
      setBookings(updatedBookings.data?.data || []);
      const updatedStats = await api.get('/admin/stats');
      setStats(updatedStats.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update booking status');
    }
  };

  const executeQuickAction = async (formData) => {
    setActionLoading(true);
    try {
      if (activeModal === 'notice') {
        await api.post('/cms', { ...formData, contentType: 'notice', isActive: true });
        toast.success('Notice published successfully');
        const res = await api.get('/cms?type=notice&limit=5');
        setNotices(res.data?.data || []);
      } else if (activeModal === 'job') {
        await api.post('/jobs', { ...formData, isActive: true });
        toast.success('Job posting created successfully');
        const res = await api.get('/jobs?limit=5');
        setJobs(res.data?.data || []);
      } else if (activeModal === 'scheme') {
        await api.post('/schemes', formData);
        toast.success('Government scheme published successfully');
      } else if (activeModal === 'product') {
        await api.post('/marketplace', formData);
        toast.success('Product catalog listing created');
        const res = await api.get('/marketplace?limit=5');
        setMarketplace(res.data?.data || []);
      }
      
      const updatedStats = await api.get('/admin/stats');
      setStats(updatedStats.data);
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create resource entry');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleLanguage = () => {
    const nextLng = i18n.language?.startsWith('hi') ? 'en' : 'hi';
    i18n.changeLanguage(nextLng);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-muted border-t-primary"></div>
      </div>
    );
  }

  // Define Quick Actions forms
  const MODAL_FIELDS = {
    notice: [
      { name: 'title', label: 'Notice Title', placeholder: 'e.g. Panchayat Election Dates 2026', required: true },
      { name: 'content', label: 'Detailed Content', placeholder: 'Provide full notice writeup...', type: 'textarea', required: true },
      { name: 'village', label: 'Village Scope (Optional)', placeholder: 'Leave empty for global' }
    ],
    job: [
      { name: 'role', label: 'Job Profile Role', placeholder: 'e.g. Field Supervisor', required: true },
      { name: 'company', label: 'Company / Contractor', placeholder: 'e.g. Gram Seva Cooperative', required: true },
      { name: 'desc', label: 'Job Description', placeholder: 'Provide details about hours, salary, and requirements...', type: 'textarea', required: true },
      { name: 'location', label: 'Work Location / Block', placeholder: 'e.g. Gonda Block', required: true },
      { name: 'salary', label: 'Salary / Wages', placeholder: 'e.g. Rs 12,000 / month' },
      { name: 'type', label: 'Employment Type', type: 'select', defaultValue: 'Full-time', options: [
        { label: 'Full-time', value: 'Full-time' },
        { label: 'Part-time', value: 'Part-time' },
        { label: 'Daily Wage', value: 'Daily Wage' }
      ]}
    ],
    scheme: [
      { name: 'title', label: 'Government Scheme Title', placeholder: 'e.g. PM Kisan Kalyan Yojana', required: true },
      { name: 'description', label: 'Scheme Description', placeholder: 'Provide qualifications, subsidies, and application steps...', type: 'textarea', required: true },
      { name: 'department', label: 'Nodal Department', placeholder: 'e.g. Agriculture Department', required: true },
      { name: 'eligibility', label: 'Eligibility Metrics', placeholder: 'e.g. Small and marginal farmers with land holdings below 2 hectares' },
      { name: 'benefits', label: 'Subsidy benefits details', placeholder: 'e.g. Rs 6,000 yearly subsidy credit' }
    ],
    product: [
      { name: 'title', label: 'Product Name', placeholder: 'e.g. Organic Basmati Rice seeds', required: true },
      { name: 'description', label: 'Product Details', placeholder: 'Provide weight, age, crop metrics...', type: 'textarea', required: true },
      { name: 'price', label: 'Price (Rs.)', type: 'number', placeholder: 'e.g. 2500', required: true },
      { name: 'unit', label: 'Price Unit', placeholder: 'e.g. per Quintal, per Kg, per Piece', required: true },
      { name: 'category', label: 'Product Category', type: 'select', defaultValue: 'Crops', options: [
        { label: 'Crops', value: 'Crops' },
        { label: 'Seeds', value: 'Seeds' },
        { label: 'Fertilizers', value: 'Fertilizers' },
        { label: 'Equipment', value: 'Equipment' },
        { label: 'Other', value: 'Other' }
      ]},
      { name: 'village', label: 'Pickup Village Location', placeholder: 'e.g. Gonda village', required: true }
    ]
  };

  return (
    <div className="space-y-3 w-full">
      
      {/* 1. Header Command Area */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center p-3 bg-card rounded-2xl border border-border shadow-xs gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-primary/10 text-primary rounded-xl">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-foreground font-heading">
              {i18n.language?.startsWith('hi') ? 'ग्राम साथी कमांड सेंटर' : 'GramSathi Command Center'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {i18n.language?.startsWith('hi')
                ? 'सभी ग्राम पंचायतों, उपयोगकर्ताओं और सेवाओं की लाइव निगरानी'
                : 'Live operations monitor across all Panchayats, users & services'}
            </p>
          </div>
        </div>
        
        {/* Navigation Tools */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = e.target.quickSearch.value.trim();
              navigate(q ? `/admin/users?search=${encodeURIComponent(q)}` : '/admin/users');
            }}
            className="relative flex-1 sm:flex-initial min-w-[200px]"
          >
            <input 
              name="quickSearch"
              type="text"
              placeholder={i18n.language?.startsWith('hi') ? 'यूज़र खोजें (Enter दबाएं)...' : 'Search users (press Enter)...'}
              className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-primary font-medium"
            />
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          </form>

          {stats?.pendingVerifications > 0 && (
            <button
              type="button"
              onClick={() => navigate('/admin/verifications')}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold cursor-pointer hover:bg-amber-500/20"
            >
              <span>⏳ {stats.pendingVerifications} {i18n.language?.startsWith('hi') ? 'लंबित सत्यापन' : 'Pending KYC'}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-primary/10 text-primary rounded-xl border border-primary/20 text-xs font-semibold">
            <Wifi className="w-3.5 h-3.5 animate-pulse" />
            <span>{i18n.language?.startsWith('hi') ? 'ऑनलाइन:' : 'Online:'} {onlineUsers}</span>
          </div>
        </div>
      </header>

      {/* 2. Stat Cards Grid (8 compact stats) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { title: i18n.language?.startsWith('hi') ? 'कुल उपयोगकर्ता' : 'Total Users', value: stats?.users || 0, icon: Users, path: '/admin/users', color: 'text-blue-500 bg-blue-500/5 border-blue-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'सेवा प्रदाता' : 'Providers', value: stats?.providers || 0, icon: Wrench, path: '/admin/providers', color: 'text-sky-500 bg-sky-500/5 border-sky-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'कुल बुकिंग' : 'Total Bookings', value: stats?.bookings || 0, icon: CalendarRange, path: '/admin/bookings', color: 'text-emerald-500 bg-emerald-500/5 border-emerald-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'लंबित बुकिंग' : 'Pending Bookings', value: stats?.pendingBookings || 0, icon: Clock, path: '/admin/bookings', color: 'text-amber-500 bg-amber-500/5 border-amber-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'पूर्ण कार्य' : 'Completed', value: stats?.completedBookings || 0, icon: CheckCircle, path: '/admin/bookings', color: 'text-indigo-500 bg-indigo-500/5 border-indigo-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'कुल आय' : 'Total Revenue', value: `₹${stats?.revenue || 0}`, icon: DollarSign, path: '/admin/analytics', color: 'text-teal-500 bg-teal-500/5 border-teal-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'सक्रिय योजनाएं' : 'Active Schemes', value: stats?.schemes || 0, icon: FileText, path: '/admin/schemes', color: 'text-purple-500 bg-purple-500/5 border-purple-500/10' },
          { title: i18n.language?.startsWith('hi') ? 'सक्रिय सेवाएं' : 'Active Services', value: stats?.services || 0, icon: Wrench, path: '/admin/services', color: 'text-rose-500 bg-rose-500/5 border-rose-500/10' }
        ].map((c, idx) => {
          const Icon = c.icon;
          return (
            <button
              type="button"
              key={idx}
              onClick={() => navigate(c.path)}
              className={`p-4 bg-card rounded-xl border shadow-sm flex flex-col justify-between hover:shadow-md hover:border-emerald-400/60 transition-all text-left relative overflow-hidden group cursor-pointer ${c.color.split(' ')[2]}`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{c.title}</span>
                <div className={`p-1 rounded-lg ${c.color.split(' ')[1]}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-xl font-black text-foreground tracking-tight leading-none">{c.value}</span>
              </div>
            </button>
          );
        })}
      </section>

      {/* 3. Main Dashboard Layout Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* LEFT COLUMN: Analytics & Actions (col-span-8) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Analytics Graphs Card */}
          <article className="bg-card rounded-2xl shadow-sm border border-border p-5 flex flex-col h-[380px]">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border/60 pb-3 mb-4 gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-foreground font-heading">
                  {i18n.language?.startsWith('hi') ? 'पंचायत एनालिटिक्स' : 'Panchayat Analytics'}
                </h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {i18n.language?.startsWith('hi') ? 'समेकित रिपोर्टिंग चार्ट दृश्य' : 'Consolidated reporting chart view'}
                </p>
              </div>
              
              {/* Tab Selector */}
              <div className="flex bg-secondary p-0.5 rounded-lg text-xs border border-border self-stretch sm:self-auto justify-between">
                {[
                  { id: 'bookings', label: i18n.language?.startsWith('hi') ? 'बुकिंग' : 'Bookings' },
                  { id: 'users', label: i18n.language?.startsWith('hi') ? 'यूज़र वृद्धि' : 'User Growth' },
                  { id: 'revenue', label: i18n.language?.startsWith('hi') ? 'आय (₹)' : 'Revenue' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveChartTab(tab.id)}
                    className={`px-3 py-1 font-semibold rounded-md transition-all cursor-pointer ${
                      activeChartTab === tab.id 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                {activeChartTab === 'bookings' ? (
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} dy={8} />
                    <YAxis stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="bookings" stroke="hsl(var(--primary))" strokeWidth={2.5} fillOpacity={1} fill="url(#colorBookings)" />
                  </AreaChart>
                ) : activeChartTab === 'users' ? (
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} dy={8} />
                    <YAxis stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem', fontSize: '12px' }} />
                    <Line type="monotone" dataKey="commission" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                ) : (
                  <RechartsBarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} dy={8} />
                    <YAxis stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem', fontSize: '12px' }} />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={24} />
                  </RechartsBarChart>
                )}
              </ResponsiveContainer>
            </div>
          </article>

          {/* Tabbed High Density Live Info Section */}
          <article className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col">
            <header className="flex flex-col gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
              {/* Row 1: Title + Single-line Non-wrapping Tabs + Refresh */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Wifi className="w-4 h-4 text-emerald-500 shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {i18n.language?.startsWith('hi') ? 'लाइव प्लेटफ़ॉर्म फ़ीड' : 'Live Platform Feeds'}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 max-w-full overflow-x-auto no-scrollbar">
                  <div className="inline-flex items-center flex-nowrap gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
                    {[
                      { id: 'mandi', label: i18n.language?.startsWith('hi') ? 'मंडी' : 'Mandi' },
                      { id: 'fuel', label: i18n.language?.startsWith('hi') ? 'ईंधन' : 'Fuel' },
                      { id: 'metals', label: i18n.language?.startsWith('hi') ? 'सोना-चांदी' : 'Gold & Silver' },
                      { id: 'weather', label: i18n.language?.startsWith('hi') ? 'मौसम' : 'Weather' }
                    ].map(t => (
                      <button
                        key={t.id}
                        onClick={() => setActiveWidgetTab(t.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                          activeWidgetTab === t.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={fetchDashboardData}
                    title="Refresh live feeds"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-emerald-600 transition-colors shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Row 2: Clean Inline Region Selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  <MapPin className="w-3 h-3 text-emerald-500" />
                  Region
                </span>
                <select
                  value={selectedState}
                  onChange={(e) => setState(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 w-44 truncate"
                >
                  {statesList.length === 0 && <option value={selectedState}>{selectedState || 'Loading states...'}</option>}
                  {statesList.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 w-44 truncate"
                >
                  {districtsList.length === 0 && <option value={selectedDistrict}>{selectedDistrict || 'Select district'}</option>}
                  {districtsList.map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>
            </header>

            <div>
              {activeWidgetTab === 'mandi' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {mandiData.slice(0, 6).map((item, i) => {
                    const cropLabel = item.cropName || item.commodity || item.crop || 'Unknown Crop';
                    const marketLabel = item.marketName || item.market || item.district || selectedDistrict || 'APMC Mandi';
                    const modal = Math.round(Number(item.modalPrice ?? item.price ?? 0));
                    const minP = Math.round(Number(item.minPrice ?? 0));
                    const maxP = Math.round(Number(item.maxPrice ?? 0));
                    return (
                      <div key={item._id || i} className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 p-3 rounded-xl flex flex-col justify-between gap-2 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate" title={cropLabel}>
                            {cropLabel}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 truncate" title={marketLabel}>
                            <MapPin className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                            {marketLabel}
                          </p>
                        </div>
                        <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/50">
                          <div>
                            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              ₹{modal.toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] text-slate-400 ml-1">/ qtl</span>
                          </div>
                          {minP > 0 && maxP > 0 && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              ₹{minP.toLocaleString('en-IN')}–{maxP.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {mandiData.length === 0 && (
                    <div className="col-span-full py-6 text-center text-xs text-slate-400">
                      No live AGMARKNET mandi rates found for {selectedDistrict || 'this region'}.
                    </div>
                  )}
                </div>
              )}

              {activeWidgetTab === 'fuel' && fuelRates && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Petrol', value: fuelRates.petrol, unit: '/ L', icon: Fuel, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' },
                    { label: 'Diesel', value: fuelRates.diesel, unit: '/ L', icon: Fuel, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400' },
                    { label: 'CNG', value: fuelRates.cng, unit: '/ kg', icon: Flame, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' },
                    { label: 'LPG (14.2kg)', value: fuelRates.lpg, unit: '/ cyl', icon: Flame, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' }
                  ].map((f, i) => {
                    const Icon = f.icon;
                    return (
                      <div key={i} className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 p-3 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{f.label}</span>
                          <span className={`w-6 h-6 rounded-md flex items-center justify-center ${f.tone}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                          ₹{Number(f.value || 0).toFixed(2)}
                          <span className="text-[10px] font-normal text-slate-400 ml-0.5">{f.unit}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          {fuelRates.district || selectedDistrict || 'India'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeWidgetTab === 'metals' && metalRates && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      label: 'Gold 24K',
                      perGram: Math.round(Number(metalRates.gold24K ?? metalRates.gold24k ?? 0)),
                      bulkLabel: '10g',
                      bulkMult: 10,
                      change: Number(metalRates.gold24KChange ?? metalRates.goldChange ?? 0)
                    },
                    {
                      label: 'Gold 22K',
                      perGram: Math.round(Number(metalRates.gold22K ?? metalRates.gold22k ?? 0)),
                      bulkLabel: '10g',
                      bulkMult: 10,
                      change: Number(metalRates.gold22KChange ?? metalRates.goldChange ?? 0)
                    },
                    {
                      label: 'Silver',
                      perGram: Math.round(Number(metalRates.silver ?? metalRates.silver1kg ?? 0)),
                      bulkLabel: '1kg',
                      bulkMult: 1000,
                      change: Number(metalRates.silverChange ?? 0)
                    }
                  ].map((m, i) => (
                    <div key={i} className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 p-3.5 rounded-xl flex flex-col justify-between gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{m.label}</span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${m.change >= 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'}`}>
                          {m.change >= 0 ? '+' : ''}{m.change.toFixed(2)}%
                        </span>
                      </div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                        ₹{m.perGram.toLocaleString('en-IN')}
                        <span className="text-[10px] font-normal text-slate-400 ml-1">/ 1g</span>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        ₹{(m.perGram * m.bulkMult).toLocaleString('en-IN')} / {m.bulkLabel}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeWidgetTab === 'weather' && weatherData && (() => {
                const cond = (weatherData.condition || 'Clear').toLowerCase();
                const isRain = cond.includes('rain') || cond.includes('drizzle') || cond.includes('storm') || cond.includes('shower');
                const isCloud = !isRain && (cond.includes('cloud') || cond.includes('fog') || cond.includes('haze') || cond.includes('mist') || cond.includes('overcast'));
                const WeatherIcon = isRain ? CloudRain : isCloud ? Cloud : Sun;
                const iconTone = isRain
                  ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400'
                  : isCloud
                  ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  : 'bg-amber-50 text-amber-500 dark:bg-amber-950/40 dark:text-amber-400';
                const locLabel = selectedDistrict
                  ? `${selectedDistrict}${selectedState ? `, ${selectedState}` : ''}`
                  : weatherData.city || 'India';
                return (
                  <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 p-4 rounded-xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}>
                        <WeatherIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white leading-none">
                          {Math.round(Number(weatherData.temp ?? weatherData.temperature ?? 0))}°C
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {weatherData.condition || 'Clear'} • {locLabel}
                        </p>
                      </div>
                    </div>
                    <div className="text-right text-xs text-slate-500 dark:text-slate-400 space-y-1">
                      <div>Humidity: <span className="font-semibold text-slate-800 dark:text-slate-200">{weatherData.humidity ?? 0}%</span></div>
                      <div>Wind: <span className="font-semibold text-slate-800 dark:text-slate-200">{weatherData.wind ?? weatherData.windSpeed ?? 0} km/h</span></div>
                      <div>Rain: <span className="font-semibold text-slate-800 dark:text-slate-200">{weatherData.rain ?? weatherData.rainChance ?? 0}%</span></div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Slim Live Source Footer */}
            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
              <span>
                Source:{' '}
                {activeWidgetTab === 'mandi'
                  ? 'AGMARKNET (data.gov.in)'
                  : activeWidgetTab === 'fuel'
                  ? 'District Fuel Index'
                  : activeWidgetTab === 'metals'
                  ? 'MCX / Bullion Spot Live'
                  : 'Open-Meteo Satellite'}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Live Synced
              </span>
            </div>
          </article>

          {/* Recent Bookings Queue with Direct status transitions */}
          <article className="bg-card rounded-2xl shadow-sm border border-border p-5 space-y-4">
            <header className="flex justify-between items-center border-b border-border/60 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-foreground font-heading">
                  {i18n.language?.startsWith('hi') ? 'हाल की बुकिंग लेन-देन' : 'Recent Booking Transactions'}
                </h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {i18n.language?.startsWith('hi') ? 'प्रोवाइडर बुकिंग स्थिति सीधे अपडेट करें' : 'Bypass and override provider booking states'}
                </p>
              </div>
              <Button size="sm" variant="outline" className="h-8 text-[10px] font-bold" onClick={() => navigate('/admin/bookings')}>
                {i18n.language?.startsWith('hi') ? 'कतार देखें' : 'View Queue'}
              </Button>
            </header>

            <div className="overflow-x-auto thin-scrollbar">
              <table className="min-w-full divide-y divide-border text-left">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="px-4 py-2 text-[10px] font-bold uppercase text-muted-foreground">{i18n.language?.startsWith('hi') ? 'ग्राहक' : 'Customer'}</th>
                    <th className="px-4 py-2 text-[10px] font-bold uppercase text-muted-foreground">{i18n.language?.startsWith('hi') ? 'प्रदाता' : 'Provider'}</th>
                    <th className="px-4 py-2 text-[10px] font-bold uppercase text-muted-foreground">{i18n.language?.startsWith('hi') ? 'सेवा' : 'Service'}</th>
                    <th className="px-4 py-2 text-[10px] font-bold uppercase text-muted-foreground">{i18n.language?.startsWith('hi') ? 'शुल्क' : 'Charge'}</th>
                    <th className="px-4 py-2 text-[10px] font-bold uppercase text-muted-foreground">{i18n.language?.startsWith('hi') ? 'स्थिति' : 'Status'}</th>
                    <th className="px-4 py-2 text-[10px] font-bold uppercase text-muted-foreground text-right">{i18n.language?.startsWith('hi') ? 'त्वरित बदलाव' : 'Quick Override'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bookings.map((booking, i) => (
                    <tr key={i} className="hover:bg-accent/20 text-xs transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground">{booking.user?.name || 'Customer'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{booking.providerName}</td>
                      <td className="px-4 py-3 font-semibold">{booking.serviceType}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-350">₹{booking.totalAmount}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                          booking.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20' :
                          booking.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20' :
                          booking.status === 'cancelled' ? 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20' :
                          'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-950/20'
                        }`}>
                          {booking.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {booking.status === 'pending' && (
                            <>
                              <button 
                                onClick={() => handleBookingOverride(booking._id, 'accepted')}
                                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded text-[9px] font-bold transition-all"
                              >
                                Accept
                              </button>
                              <button 
                                onClick={() => handleBookingOverride(booking._id, 'rejected')}
                                className="px-2 py-1 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded text-[9px] font-bold transition-all"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {booking.status === 'accepted' && (
                            <button 
                              onClick={() => handleBookingOverride(booking._id, 'completed')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded text-[9px] font-bold transition-all"
                            >
                              Complete
                            </button>
                          )}
                          {['pending', 'accepted', 'in_progress'].includes(booking.status) && (
                            <button 
                              onClick={() => handleBookingOverride(booking._id, 'cancelled')}
                              className="px-2 py-1 bg-slate-500 hover:bg-slate-600 active:scale-95 text-white rounded text-[9px] font-bold transition-all"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bookings.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-xs text-muted-foreground">{i18n.language?.startsWith('hi') ? 'कोई हाल की बुकिंग नहीं मिली' : 'No recent bookings found'}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>

        </div>

        {/* RIGHT COLUMN: Action Cards & Panels (col-span-4) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Quick Actions Shortcuts */}
          <article className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                {i18n.language?.startsWith('hi') ? 'ऑपरेटर शॉर्टकट' : 'Operator Shortcuts'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {i18n.language?.startsWith('hi') ? 'ग्राम साथी पर तुरंत अपडेट प्रकाशित करें' : 'Quickly publish updates across GramSathi'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: i18n.language?.startsWith('hi') ? 'सूचना जोड़ें' : 'Add Notice', sub: i18n.language?.startsWith('hi') ? 'गाँव अलर्ट' : 'Village alert', action: 'notice', icon: Bell, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400' },
                { label: i18n.language?.startsWith('hi') ? 'योजना जोड़ें' : 'Add Scheme', sub: i18n.language?.startsWith('hi') ? 'सरकारी योजना' : 'Gov. welfare', action: 'scheme', icon: FileText, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' },
                { label: i18n.language?.startsWith('hi') ? 'नौकरी जोड़ें' : 'Add Job', sub: i18n.language?.startsWith('hi') ? 'स्थानीय भर्ती' : 'Local hiring', action: 'job', icon: Briefcase, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' },
                { label: i18n.language?.startsWith('hi') ? 'उत्पाद डालें' : 'Post Product', sub: i18n.language?.startsWith('hi') ? 'ग्राम बाज़ार' : 'Gram Bazaar', action: 'product', icon: ShoppingBag, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400' }
              ].map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.action}
                    onClick={() => setActiveModal(act.action)}
                    className="group p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all text-left flex flex-col gap-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${act.tone}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block leading-tight">{act.label}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{act.sub}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5 space-y-1.5">
              <button
                onClick={() => navigate('/admin/roles')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" />
                  {i18n.language?.startsWith('hi') ? 'यूज़र रोल प्रबंधन' : 'Manage User Roles'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => navigate('/admin/logs')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Settings className="w-3.5 h-3.5 text-slate-500" />
                  {i18n.language?.startsWith('hi') ? 'सिस्टम गतिविधि लॉग्स' : 'System Activity Logs'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </article>

          {/* Top Providers widget */}
          <article className="bg-card rounded-2xl shadow-sm border border-border p-5 space-y-4">
            <header className="flex justify-between items-center border-b border-border/60 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-foreground font-heading">{i18n.language?.startsWith('hi') ? 'सेवा प्रदाता' : 'Service Providers'}</h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">{i18n.language?.startsWith('hi') ? 'शीर्ष रेटेड सक्रिय विशेषज्ञ' : 'Top-rated active specialists'}</p>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-[9px] font-bold" onClick={() => navigate('/admin/providers')}>
                {i18n.language?.startsWith('hi') ? 'सभी देखें' : 'View All'}
              </Button>
            </header>

            <div className="space-y-3 max-h-[260px] overflow-y-auto thin-scrollbar pr-1">
              {providers.slice(0, 4).map((p, idx) => (
                <div key={idx} className="flex justify-between items-center p-2.5 bg-accent/40 rounded-xl border border-border/40 hover:bg-accent transition-colors">
                  <div className="min-w-0">
                    <span className="text-xs font-black text-foreground block truncate">{p.name}</span>
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{p.role} • {p.village || 'Gonda'}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-black text-amber-500 block">★ {p.providerRating || 4.5}</span>
                    <span className={`inline-flex px-1.5 py-0.2 mt-1 rounded text-[8px] font-bold uppercase ${p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
              {providers.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground">{i18n.language?.startsWith('hi') ? 'कोई सेवा प्रदाता सूचीबद्ध नहीं है' : 'No providers cataloged'}</div>
              )}
            </div>
          </article>

          {/* Broadcast & Emergency Segment */}
          <article className="bg-card rounded-2xl shadow-sm border border-border p-5 space-y-4">
            <header className="flex justify-between items-start border-b border-border/60 pb-3 gap-2">
              <div className="flex-1">
                <h3 className="text-sm font-extrabold text-foreground font-heading flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  {i18n.language?.startsWith('hi') ? 'प्रसारण और आपातकाल' : 'Broadcast & Emergency'}
                </h3>
                <div className="flex bg-secondary p-0.5 rounded-lg text-xs border border-border mt-2 w-fit">
                  <button
                    onClick={() => setActiveNoticeTab('notices')}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all cursor-pointer ${
                      activeNoticeTab === 'notices'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {i18n.language?.startsWith('hi') ? 'सूचनाएं' : 'Notices'}
                  </button>
                  <button
                    onClick={() => setActiveNoticeTab('emergency')}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all cursor-pointer ${
                      activeNoticeTab === 'emergency'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {i18n.language?.startsWith('hi') ? 'आपातकाल' : 'Emergency'}
                  </button>
                </div>
              </div>
              <Button 
                size="sm" 
                variant="outline" 
                className="h-7 text-[9px] font-bold shrink-0 self-start" 
                onClick={() => navigate(activeNoticeTab === 'notices' ? '/admin/cms' : '/admin/emergency')}
              >
                {i18n.language?.startsWith('hi') ? 'प्रबंधित करें' : 'Manage'}
              </Button>
            </header>

            <div className="space-y-3 max-h-[220px] overflow-y-auto thin-scrollbar pr-1">
              {activeNoticeTab === 'notices' ? (
                <>
                  {notices.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="p-3 bg-red-50/50 dark:bg-rose-950/10 rounded-xl border border-rose-100/50 dark:border-rose-900/10 space-y-1">
                      <h4 className="text-xs font-black text-rose-950 dark:text-rose-300 leading-snug">{item.title}</h4>
                      <p className="text-[10px] text-rose-800 dark:text-rose-400 line-clamp-2 leading-relaxed">{item.content}</p>
                    </div>
                  ))}
                  {notices.length === 0 && (
                    <div className="py-6 text-center text-xs text-muted-foreground">{i18n.language?.startsWith('hi') ? 'कोई सक्रिय सूचना प्रकाशित नहीं है' : 'No active notices published'}</div>
                  )}
                </>
              ) : (
                <>
                  {emergencyContacts.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="p-3 bg-accent/45 rounded-xl border border-border/45 flex justify-between items-center gap-2 hover:bg-accent transition-colors">
                      <div className="min-w-0">
                        <h4 className="text-xs font-black text-foreground truncate">{item.name}</h4>
                        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider truncate">{item.category} • {item.village || 'Gonda'}</p>
                      </div>
                      <a 
                        href={`tel:${item.number}`}
                        className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-bold transition-all shrink-0 cursor-pointer"
                      >
                        {item.number}
                      </a>
                    </div>
                  ))}
                  {emergencyContacts.length === 0 && (
                    <div className="py-6 text-center text-xs text-muted-foreground">{i18n.language?.startsWith('hi') ? 'कोई आपातकालीन संपर्क सूचीबद्ध नहीं है' : 'No emergency contacts listed'}</div>
                  )}
                </>
              )}
            </div>
          </article>

        </div>

      </div>

      {/* 4. Bottom Grid: Jobs & Marketplace items summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* Local Jobs Panel */}
        <article className="bg-card rounded-2xl shadow-sm border border-border p-5 space-y-4 h-[320px] flex flex-col">
          <header className="flex justify-between items-center border-b border-border/60 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-foreground font-heading">{i18n.language?.startsWith('hi') ? 'हाल की नौकरी रिक्तियां' : 'Recent Job Vacancies'}</h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">{i18n.language?.startsWith('hi') ? 'सक्रिय स्थानीय नौकरी सूचियां और ठेकेदार पद' : 'Active local job listings and contractor positions'}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </header>
          <div className="flex-1 overflow-y-auto thin-scrollbar space-y-2.5 pr-1 py-1">
            {jobs.slice(0, 4).map((j, idx) => (
              <div key={idx} className="flex justify-between items-center p-2.5 bg-accent/40 rounded-xl border border-border/40">
                <div>
                  <h4 className="text-xs font-black text-foreground">{j.role}</h4>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase">{j.company} • {j.location}</span>
                </div>
                <span className="text-xs font-black text-emerald-600">{j.salary || 'N/A'}</span>
              </div>
            ))}
            {jobs.length === 0 && (
              <div className="py-12 text-center text-xs text-muted-foreground flex-1 flex flex-col items-center justify-center">{i18n.language?.startsWith('hi') ? 'वर्तमान में कोई नौकरी सूचीबद्ध नहीं है' : 'No jobs currently listed'}</div>
            )}
          </div>
        </article>

        {/* Marketplace products panel */}
        <article className="bg-card rounded-2xl shadow-sm border border-border p-5 space-y-4 h-[320px] flex flex-col">
          <header className="flex justify-between items-center border-b border-border/60 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-foreground font-heading">{i18n.language?.startsWith('hi') ? 'मार्केटप्लेस कैटलॉग' : 'Marketplace Catalog'}</h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">{i18n.language?.startsWith('hi') ? 'बिक्री के लिए उपलब्ध फसलें, बीज और उपकरण' : 'Crops, seeds, and equipment available for sale'}</p>
            </div>
            <ShoppingBag className="w-4.5 h-4.5 text-muted-foreground" />
          </header>
          <div className="flex-1 overflow-y-auto thin-scrollbar space-y-2.5 pr-1 py-1">
            {marketplace.slice(0, 4).map((m, idx) => (
              <div key={idx} className="flex justify-between items-center p-2.5 bg-accent/40 rounded-xl border border-border/40">
                <div>
                  <h4 className="text-xs font-black text-foreground">{m.title}</h4>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase">{m.category} • {m.village}</span>
                </div>
                <span className="text-xs font-black text-primary">₹{m.price} <span className="text-[9px] text-muted-foreground">/{m.unit}</span></span>
              </div>
            ))}
            {marketplace.length === 0 && (
              <div className="py-12 text-center text-xs text-muted-foreground flex-1 flex flex-col items-center justify-center">{i18n.language?.startsWith('hi') ? 'कोई मार्केटप्लेस उत्पाद सूचीबद्ध नहीं है' : 'No marketplace products listed'}</div>
            )}
          </div>
        </article>

      </div>

      {/* Quick Action Input Forms Modals */}
      <AnimatePresence>
        {activeModal && (
          <QuickActionModal
            isOpen={!!activeModal}
            onClose={() => setActiveModal(null)}
            title={`Publish New ${activeModal.charAt(0).toUpperCase() + activeModal.slice(1)}`}
            fields={MODAL_FIELDS[activeModal] || []}
            onSubmit={executeQuickAction}
            loading={actionLoading}
          />
        )}
      </AnimatePresence>

    </div>
  );
};

export default DashboardOverview;
