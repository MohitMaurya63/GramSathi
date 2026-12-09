import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BookingChatBox from '../../components/common/BookingChatBox';
import { 
  LayoutDashboard, Wrench, Clock, User, 
  Plus, DollarSign, Activity, CalendarRange, 
  X, Phone, MapPin, BarChart3, FileSpreadsheet, Trash2, Star, Printer, CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const ProviderDashboard = ({ standalone = true }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [activeTab, setActiveTab] = useState('overview');
  
  // Dashboard & Stats State
  const [dashboardData, setDashboardData] = useState({ 
    stats: { earnings: 0, active: 0, pending: 0, completedJobs: 0 }, 
    services: [] 
  });
  const [dashboardLoading, setDashboardLoading] = useState(true);

  // Bookings list
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');

  // Profile State
  const [profileData, setProfileData] = useState({ 
    name: '', 
    mobile: '', 
    village: '', 
    block: '', 
    district: '', 
    state: '',
    upiId: ''
  });

  // Service Modal State
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const [myCustomListings, setMyCustomListings] = useState([]);
  const [selectedDynamicCat, setSelectedDynamicCat] = useState(null);

  useEffect(() => {
    api.get('/dynamic-services/categories').then((res) => setDynamicCategories(res.data?.data || [])).catch(() => {});
    api.get('/dynamic-services/my-listings').then((res) => setMyCustomListings(res.data?.data || [])).catch(() => {});
  }, []);
  const [serviceType, setServiceType] = useState('Tractor');

  // Service Form Fields
  const [serviceFormData, setServiceFormData] = useState({
    tractorType: '',
    brand: '',
    ratePerHour: '',
    dailyRate: '',
    visitCharge: '',
    village: '',
    district: ''
  });
  const [serviceSaving, setServiceSaving] = useState(false);

  // Availability Management Modal
  const [upiInput, setUpiInput] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });

  const fetchDashboard = async () => {
    try {
      setDashboardLoading(true);
      const res = await api.get('/provider/dashboard');
      if (res.data) {
        setDashboardData({
          stats: {
            earnings: res.data.stats?.earnings || 0,
            active: res.data.stats?.active || 0,
            pending: res.data.stats?.pending || 0,
            completedJobs: res.data.stats?.completedJobs || 0
          },
          services: res.data.services || []
        });
      }
    } catch (err) {
      console.error('Failed to load provider dashboard:', err);
    } finally {
      setDashboardLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      setBookingsLoading(true);
      const res = await api.get('/booking/provider?page=1&limit=20');
      const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setBookings(list);
    } catch (err) {
      console.error('Failed to load provider bookings:', err);
      setBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      fetchDashboard();
      fetchBookings();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleBookingAction = async (bookingId, status, booking = null) => {
    let startPin;
    if (status === 'in_progress' || (status === 'completed' && booking?.status === 'accepted')) {
      startPin = window.prompt('Enter 4-digit Start PIN from Customer:');
      if (!startPin) return;
    }

    try {
      await api.put(`/booking/${bookingId}/status`, { status, ...(startPin ? { startPin } : {}) });
      toast.success(`Booking ${status === 'accepted' ? 'Accepted' : 'Updated'}!`);

      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status } : b));
      setDashboardData(prev => ({
        ...prev,
        stats: {
          ...prev.stats,
          pending: Math.max(0, prev.stats.pending - 1),
          active: status === 'accepted' ? prev.stats.active + 1 : prev.stats.active
        }
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update booking status');
    }
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    setServiceSaving(true);
    try {
      if (selectedDynamicCat) {
        await api.post('/dynamic-services/listings', {
          category: selectedDynamicCat._id,
          title: serviceFormData.tractorType || `${selectedDynamicCat.name} Service`,
          providerName: profileData.name || '',
          mobile: profileData.mobile || '',
          rate: Number(serviceFormData.ratePerHour) || 0,
          village: serviceFormData.village || profileData.village || '',
          district: profileData.district || '',
          state: profileData.state || '',
          isAvailable: true
        });
        toast.success(`${selectedDynamicCat.name} listing submitted!`);
        const res = await api.get('/dynamic-services/my-listings');
        setMyCustomListings(res.data?.data || []);
        setSelectedDynamicCat(null);
        setIsServiceModalOpen(false);
        return;
      }

      let endpoint = '/tractor';
      if (serviceType === 'JCB') endpoint = '/jcb';
      if (serviceType === 'Labour') endpoint = '/labour';
      if (serviceType === 'Electrician') endpoint = '/electrician';
      if (serviceType === 'Plumber') endpoint = '/plumber';

      await api.post(endpoint, serviceFormData);
      toast.success(`${serviceType} registered successfully!`);
      setIsServiceModalOpen(false);
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to register ${serviceType}`);
    } finally {
      setServiceSaving(false);
    }
  };

  const handleMarkPaid = async (booking) => {
    try {
      await api.put(`/booking/${booking._id}/payment`, {
        paymentStatus: 'paid',
        paymentMethod: booking.paymentMethod || 'Cash',
      });
      toast.success(isHi ? 'भुगतान प्राप्त दर्ज हुआ' : 'Marked as Paid');
      setBookings((prev) => prev.map((b) => (b._id === booking._id ? { ...b, paymentStatus: 'paid' } : b)));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update payment');
    }
  };

  const handlePrintInvoice = (b) => {
    const amt = Number(b.totalAmount ?? b.amount ?? 0);
    const earnings = Number(b.providerEarnings ?? Math.round(amt * 0.9));
    const customer = b.user?.name || b.customerName || 'Customer';
    const w = window.open('', '_blank', 'width=720,height=640');
    if (!w) return;
    w.document.write(`
      <html><head><title>GramSathi Service Receipt</title>
      <style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h1{font-size:18px;margin:0}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px;border:1px solid #ddd;font-size:13px}</style></head>
      <body>
        <h1>GramSathi — Service Job Receipt</h1>
        <p style="font-size:12px;color:#555">Booking ID: ${(b._id || '').slice(-8).toUpperCase()} | Date: ${new Date(b.bookingDate || b.createdAt || Date.now()).toLocaleDateString('en-IN')}</p>
        <table>
          <tr><td><strong>Service</strong></td><td>${b.serviceName || b.serviceType}</td></tr>
          <tr><td><strong>Customer</strong></td><td>${customer} (${b.user?.mobile || b.customerPhone || '—'})</td></tr>
          <tr><td><strong>Address</strong></td><td>${b.address || b.village || '—'}</td></tr>
          <tr><td><strong>Duration</strong></td><td>${b.durationHours || 1} hrs</td></tr>
          <tr><td><strong>Total Amount</strong></td><td>₹${amt.toLocaleString('en-IN')}</td></tr>
          <tr><td><strong>Provider Net Earnings</strong></td><td>₹${earnings.toLocaleString('en-IN')}</td></tr>
          <tr><td><strong>Payment</strong></td><td>${b.paymentMethod || 'Cash'} (${b.paymentStatus || 'unpaid'})</td></tr>
        </table>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  const handleToggleService = async (service) => {
    try {
      const nextAvail = !service.isAvailable;
      await api.put(`/provider/${service.type.toLowerCase()}/${service.id}`, { isAvailable: nextAvail });
      toast.success(nextAvail ? (isHi ? 'सेवा सक्रिय की गई' : 'Service resumed') : (isHi ? 'सेवा रोकी गई' : 'Service paused'));
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update availability');
    }
  };

  const handleEditRate = async (service) => {
    const val = window.prompt(isHi ? 'नया रेट (₹) दर्ज करें:' : `Enter new rate (₹) for ${service.name}:`, String(service.rate || 0));
    if (val === null) return;
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) return toast.error('Invalid rate');
    try {
      await api.put(`/provider/${service.type.toLowerCase()}/${service.id}`, { rate: num });
      toast.success(isHi ? 'रेट अपडेट हुआ' : 'Rate updated');
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update rate');
    }
  };

  const handleUpdateGPS = (service) => {
    if (!navigator.geolocation) return toast.error('GPS not supported');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.put(`/provider/${service.type.toLowerCase()}/${service.id}/location`, {
            longitude: pos.coords.longitude,
            latitude: pos.coords.latitude,
          });
          toast.success(isHi ? 'GPS लोकेशन अपडेट हुई' : 'GPS location updated');
          fetchDashboard();
        } catch {
          toast.error('Failed to save GPS location');
        }
      },
      () => toast.error('Location permission denied')
    );
  };

  const ratedBookings = bookings.filter((b) => b.review?.rating);
  const avgProviderRating = ratedBookings.length > 0
    ? (ratedBookings.reduce((s, b) => s + Number(b.review.rating || 0), 0) / ratedBookings.length).toFixed(1)
    : null;

  const tabs = [
    { id: 'overview', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'services', label: isHi ? 'मेरी सेवाएं' : 'My Services', count: (dashboardData.services?.length || 0) + (myCustomListings?.length || 0), icon: Wrench },
    { id: 'bookings', label: isHi ? 'बुकिंग अनुरोध' : 'Bookings', count: bookings.length, icon: Clock },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
    { id: 'profile', label: isHi ? 'प्रोफ़ाइल व पेमेंट' : 'Profile & UPI', count: null, icon: User }
  ];

  const completedBookingsCount = bookings.filter((b) => b.status === 'completed').length;
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const confirmedBookingsCount = bookings.filter((b) => ['accepted', 'confirmed', 'in_progress'].includes(b.status)).length;
  const cancelledBookingsCount = bookings.filter((b) => ['cancelled', 'rejected'].includes(b.status)).length;
  const totalEarningsValue = dashboardData.stats.earnings || bookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + (Number(b.totalAmount ?? b.amount) || 0), 0);

  const serviceTypeCounts = bookings.reduce((acc, b) => {
    const key = b.serviceType || (isHi ? 'अन्य' : 'Other');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const providerBarData = Object.entries(serviceTypeCounts).map(([name, value]) => ({ name, value }));
  const providerPieData = [
    { name: isHi ? 'लंबित' : 'Pending', value: pendingBookingsCount },
    { name: isHi ? 'स्वीकृत / प्रगति पर' : 'Confirmed', value: confirmedBookingsCount },
    { name: isHi ? 'पूर्ण' : 'Completed', value: completedBookingsCount },
    { name: isHi ? 'रद्द / अस्वीकृत' : 'Cancelled', value: cancelledBookingsCount },
  ];

  const drillToBookings = (status) => {
    setBookingStatusFilter(status);
    setActiveTab('bookings');
  };

  const filteredBookings = bookings.filter((b) => {
    if (bookingStatusFilter === 'all') return true;
    if (bookingStatusFilter === 'Pending') return b.status === 'pending';
    if (bookingStatusFilter === 'Confirmed') return ['accepted', 'confirmed', 'in_progress'].includes(b.status);
    if (bookingStatusFilter === 'Completed') return b.status === 'completed';
    return true;
  });

  const providerKpis = [
    { label: isHi ? 'कुल बुकिंग' : 'Total Bookings', value: bookings.length, tone: 'text-violet-600', onClick: () => drillToBookings('all') },
    { label: isHi ? 'पूर्ण कार्य' : 'Completed', value: completedBookingsCount, tone: 'text-emerald-600', onClick: () => drillToBookings('Completed') },
    { label: isHi ? 'लंबित अनुरोध' : 'Pending', value: pendingBookingsCount, tone: 'text-amber-600', onClick: () => drillToBookings('Pending') },
    { label: isHi ? 'कुल कमाई' : 'Total Earnings', value: `₹${Number(totalEarningsValue).toLocaleString('en-IN')}`, tone: 'text-sky-600', onClick: () => drillToBookings('Completed') },
  ];

  const mainContent = (
    <div className="w-full space-y-2.5">

      {/* ── Tab Content ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15 }}
        >
          {/* ==================== OVERVIEW TAB ==================== */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              
              {/* Clean Compact Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                
                {/* 1. Total Earnings */}
                <button
                  type="button"
                  onClick={() => setActiveTab('analytics')}
                  className="bg-card p-3 rounded-xl border border-border shadow-xs flex justify-between items-center cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{isHi ? 'कुल कमाई' : 'Total Earnings'}</span>
                    <h3 className="text-xl font-black text-foreground mt-0.5">₹{dashboardData.stats.earnings.toLocaleString('en-IN')}</h3>
                  </div>
                  <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </button>

                {/* 2. Active Jobs */}
                <button
                  type="button"
                  onClick={() => drillToBookings('Confirmed')}
                  className="bg-card p-3 rounded-xl border border-border shadow-xs flex justify-between items-center cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{isHi ? 'सक्रिय कार्य' : 'Active Jobs'}</span>
                    <h3 className="text-xl font-black text-foreground mt-0.5">{dashboardData.stats.active}</h3>
                  </div>
                  <div className="p-2 bg-sky-500/10 text-sky-600 rounded-xl">
                    <Activity className="w-5 h-5" />
                  </div>
                </button>

                {/* 3. Pending Requests */}
                <button
                  type="button"
                  onClick={() => drillToBookings('Pending')}
                  className="bg-card p-3 rounded-xl border border-border shadow-xs flex justify-between items-center cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{isHi ? 'लंबित अनुरोध' : 'Pending Requests'}</span>
                    <h3 className="text-xl font-black text-foreground mt-0.5">{dashboardData.stats.pending}</h3>
                  </div>
                  <div className="p-2 bg-amber-500/10 text-amber-600 rounded-xl">
                    <Clock className="w-5 h-5" />
                  </div>
                </button>

                {/* 4. Completed Jobs */}
                <button
                  type="button"
                  onClick={() => drillToBookings('Completed')}
                  className="bg-card p-3 rounded-xl border border-border shadow-xs flex justify-between items-center cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{isHi ? 'पूर्ण कार्य' : 'Completed Jobs'}</span>
                    <h3 className="text-xl font-black text-foreground mt-0.5">{dashboardData.stats.completedJobs}</h3>
                  </div>
                  <div className="p-2 bg-purple-500/10 text-purple-600 rounded-xl">
                    <CalendarRange className="w-5 h-5" />
                  </div>
                </button>

              </div>

              {/* ── Compact Pending Requests & Quick Actions ── */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                
                {/* Left: Pending Requests */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Booking Requests ({bookings.filter(b => b.status === 'pending').length})
                    </h3>
                  </div>

                  <div className="space-y-2">
                    {bookings.map(booking => (
                      <div 
                        key={booking._id} 
                        className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.2 rounded">
                              {booking.serviceType}
                            </span>
                            <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {booking.serviceName || booking.serviceType}
                            </h4>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {booking.user?.name || booking.customerName || 'Customer'} • {booking.address || booking.village || '—'} • {booking.durationHours ? `${booking.durationHours}h` : (booking.hours || '—')}
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0 flex-wrap">
                          <span className="text-xs font-black text-slate-900 dark:text-white">₹{Number(booking.totalAmount ?? booking.amount ?? 0).toLocaleString('en-IN')}</span>

                          {booking.status === 'pending' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleBookingAction(booking._id, 'accepted', booking)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleBookingAction(booking._id, 'rejected', booking)}
                                className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          ) : booking.status === 'accepted' ? (
                            <button
                              onClick={() =>
                                handleBookingAction(
                                  booking._id,
                                  ['Tractor', 'JCB'].includes(booking.serviceType) ? 'in_progress' : 'completed',
                                  booking
                                )
                              }
                              className="px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                            >
                              {['Tractor', 'JCB'].includes(booking.serviceType) ? 'Start Job (PIN)' : 'Complete (PIN)'}
                            </button>
                          ) : booking.status === 'in_progress' ? (
                            <button
                              onClick={() => handleBookingAction(booking._id, 'completed', booking)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                            >
                              Complete Job
                            </button>
                          ) : (
                            <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded-lg uppercase">
                              {booking.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Quick Register Services */}
                <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-slate-500" /> Quick Add Service
                  </h3>

                  <div className="space-y-2">
                    {[
                      { name: 'Tractor for Hire', icon: '🚜', type: 'Tractor' },
                      { name: 'JCB Earthmover', icon: '🏗️', type: 'JCB' },
                      { name: 'Electrician Service', icon: '⚡', type: 'Electrician' },
                      { name: 'Plumber Service', icon: '🚰', type: 'Plumber' },
                      { name: 'Labour Team', icon: '👷', type: 'Labour' }
                    ].map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => { setSelectedDynamicCat(null); setServiceType(s.type); setIsServiceModalOpen(true); }}
                        className="w-full p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-slate-400 bg-slate-50/50 dark:bg-slate-900/30 text-left font-bold text-xs flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                          <span>{s.icon}</span>
                          <span>{s.name}</span>
                        </span>
                        <Plus className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))}
                    {dynamicCategories.map((cat) => (
                      <button
                        key={cat._id}
                        onClick={() => { setSelectedDynamicCat(cat); setServiceType(cat.name); setIsServiceModalOpen(true); }}
                        className="w-full p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/60 hover:border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20 text-left font-bold text-xs flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                          <span className="text-emerald-600">✦</span>
                          <span>{cat.name}</span>
                        </span>
                        <Plus className="w-3.5 h-3.5 text-emerald-600" />
                      </button>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ==================== MY SERVICES TAB ==================== */}
          {activeTab === 'services' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Registered Equipment & Services</h2>
                  <p className="text-xs text-slate-500">Manage your active service listings and rates</p>
                </div>
                <button
                  onClick={() => setIsServiceModalOpen(true)}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  + Add Equipment
                </button>
              </div>

              {dashboardData.services.length === 0 && myCustomListings.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground border border-dashed border-border rounded-2xl">
                  <p className="text-xs font-semibold">No live equipment or services listed yet. Click "+ Add Equipment" above to publish your first service.</p>
                </div>
              ) : (
              <div className="space-y-4">
              {dashboardData.services.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {dashboardData.services.map((service, idx) => (
                  <div key={service.id || idx} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm font-bold">
                          {service.type === 'Tractor' ? '🚜' : service.type === 'JCB' ? '🏗️' : '⚡'}
                        </span>
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">{service.name}</h4>
                          <span className="text-[10px] text-slate-400 font-bold uppercase">{service.type}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleService(service)}
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-md cursor-pointer ${
                          service.isAvailable !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {service.isAvailable !== false ? (isHi ? 'सक्रिय' : 'Active') : (isHi ? 'रुका हुआ' : 'Paused')}
                      </button>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Rate:</span>
                        <strong className="text-slate-900 dark:text-white">₹{service.rate}</strong>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Village:</span>
                        <strong>{service.village || '—'}</strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button type="button" onClick={() => handleEditRate(service)} className="px-2 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-[10px] font-bold cursor-pointer">
                        {isHi ? 'रेट बदलें' : 'Edit Rate'}
                      </button>
                      <button type="button" onClick={() => handleUpdateGPS(service)} className="px-2 py-1 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
                        <MapPin className="w-3 h-3" /> GPS
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({
                          open: true,
                          title: isHi ? 'सेवा हटाएं?' : 'Delete Service?',
                          message: isHi ? `${service.name} (${service.type}) को हटाया जाएगा।` : `Remove ${service.name} (${service.type}) listing?`,
                          onConfirm: async () => {
                            await api.delete(`/provider/${service.type.toLowerCase()}/${service.id}`);
                            toast.success(isHi ? 'सेवा हटाई गई' : 'Service removed');
                            fetchDashboard();
                          },
                        })}
                        className="p-1 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              )}

              {myCustomListings.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase text-muted-foreground">
                    {isHi ? `कस्टम / अन्य सेवाएं (${myCustomListings.length})` : `Custom Category Services (${myCustomListings.length})`}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {myCustomListings.map((item) => (
                      <div key={item._id} className="bg-white dark:bg-slate-950 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-3.5 space-y-1.5">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <div className="text-xs font-bold text-foreground">{item.title}</div>
                            <div className="text-[10px] text-emerald-600 font-bold uppercase">{item.category?.name || 'Custom Service'}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 text-[10px] font-bold">
                            ₹{item.rate || 0}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">{[item.village, item.district].filter(Boolean).join(', ')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </div>
              )}
            </div>
          )}

          {/* ==================== BOOKINGS TAB ==================== */}
          {activeTab === 'bookings' && (
            <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Booking Pipeline</h2>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-background border border-border text-foreground font-semibold cursor-pointer"
                >
                  <option value="all">{isHi ? 'सभी बुकिंग' : 'All Bookings'}</option>
                  <option value="Pending">{isHi ? 'लंबित' : 'Pending'}</option>
                  <option value="Confirmed">{isHi ? 'स्वीकृत / सक्रिय' : 'Confirmed'}</option>
                  <option value="Completed">{isHi ? 'पूर्ण' : 'Completed'}</option>
                </select>
              </div>
              <div className="space-y-2.5">
                {filteredBookings.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    {isHi ? 'इस स्थिति में कोई बुकिंग नहीं है।' : 'No bookings match this status.'}
                  </div>
                ) : filteredBookings.map((b, idx) => {
                  const custName = b.user?.name || b.customerName || 'Customer';
                  const custPhone = b.user?.mobile || b.customerPhone || '';
                  const amt = Number(b.totalAmount ?? b.amount ?? 0);
                  return (
                  <div key={b._id || idx} className="p-3 border border-slate-100 dark:border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-secondary text-foreground">{b.serviceType}</span>
                          <h4 className="font-bold text-slate-900 dark:text-white">{b.serviceName || b.serviceType}</h4>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            b.paymentStatus === 'paid' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/10 text-amber-700'
                          }`}>
                            {b.paymentMethod || 'Cash'} · {b.paymentStatus || 'unpaid'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {custName} {custPhone ? `(${custPhone})` : ''} • {b.address || b.village || '—'}
                          {b.bookingDate ? ` • ${new Date(b.bookingDate).toLocaleDateString('en-IN')}` : ''}
                          {b.durationHours ? ` • ${b.durationHours}h` : ''}
                        </p>
                        {b.review?.rating && (
                          <p className="text-[11px] text-amber-600 font-semibold">
                            ★ {b.review.rating}/5 {b.review.comment ? `— "${b.review.comment}"` : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        <span className="font-black text-slate-900 dark:text-white">₹{amt.toLocaleString('en-IN')}</span>
                        {custPhone && (
                          <a href={`tel:${custPhone}`} className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 text-[10px] font-bold inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> Call
                          </a>
                        )}
                        {b.status === 'pending' && (
                          <>
                            <button onClick={() => handleBookingAction(b._id, 'accepted', b)} className="px-2.5 py-1 bg-emerald-600 text-white font-bold text-[10px] rounded-lg cursor-pointer">Accept</button>
                            <button onClick={() => handleBookingAction(b._id, 'rejected', b)} className="px-2.5 py-1 bg-slate-200 text-slate-700 font-bold text-[10px] rounded-lg cursor-pointer">Decline</button>
                          </>
                        )}
                        {b.status === 'accepted' && (
                          <button
                            onClick={() => handleBookingAction(b._id, ['Tractor', 'JCB'].includes(b.serviceType) ? 'in_progress' : 'completed', b)}
                            className="px-2.5 py-1 bg-sky-600 text-white font-bold text-[10px] rounded-lg cursor-pointer"
                          >
                            {['Tractor', 'JCB'].includes(b.serviceType) ? 'Start Job (PIN)' : 'Complete (PIN)'}
                          </button>
                        )}
                        {b.status === 'in_progress' && (
                          <button onClick={() => handleBookingAction(b._id, 'completed', b)} className="px-2.5 py-1 bg-emerald-600 text-white font-bold text-[10px] rounded-lg cursor-pointer">
                            Complete Job
                          </button>
                        )}
                        {['accepted', 'in_progress'].includes(b.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!navigator.geolocation) return toast.error('GPS not supported');
                              navigator.geolocation.getCurrentPosition(
                                async (pos) => {
                                  try {
                                    await api.put(`/booking/${b._id}/location`, {
                                      lat: pos.coords.latitude,
                                      lng: pos.coords.longitude,
                                    });
                                    toast.success(isHi ? 'लाइव लोकेशन ग्राहक को भेजी गई!' : 'Live GPS shared with customer!');
                                  } catch {
                                    toast.error('Failed to share GPS');
                                  }
                                },
                                () => toast.error('Location permission denied')
                              );
                            }}
                            className="px-2.5 py-1 bg-indigo-600 text-white font-bold text-[10px] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" /> {isHi ? 'लाइव GPS भेजें' : 'Share Live GPS'}
                          </button>
                        )}
                        {b.status === 'completed' && b.paymentStatus !== 'paid' && (
                          <button onClick={() => handleMarkPaid(b)} className="px-2.5 py-1 bg-amber-600 text-white font-bold text-[10px] rounded-lg inline-flex items-center gap-1 cursor-pointer">
                            <CheckCircle2 className="w-3 h-3" /> Mark Paid
                          </button>
                        )}
                        {b.status === 'completed' && (
                          <button onClick={() => handlePrintInvoice(b)} className="px-2.5 py-1 border border-border bg-background text-foreground font-bold text-[10px] rounded-lg inline-flex items-center gap-1 cursor-pointer">
                            <Printer className="w-3 h-3" /> Bill
                          </button>
                        )}
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px] rounded uppercase">
                          {b.status}
                        </span>
                      </div>
                    </div>
                    {['accepted', 'in_progress'].includes(b.status) && (
                      <BookingChatBox
                        booking={b}
                        onMessageSent={(bId, msgs) =>
                          setBookings((prev) => prev.map((x) => (x._id === bId ? { ...x, messages: msgs } : x)))
                        }
                      />
                    )}
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== ANALYTICS TAB ==================== */}
          {activeTab === 'analytics' && (
            <RoleAnalyticsView
              title={isHi ? 'सेवा प्रदाता विश्लेषण' : 'Service Provider Analytics'}
              subtitle={
                profileData?.village
                  ? `${profileData.village}${profileData?.district ? `, ${profileData.district}` : ''}`
                  : (isHi ? 'लाइव बुकिंग व कमाई का विश्लेषण' : 'Live bookings & earnings analytics')
              }
              kpis={providerKpis}
              barTitle={isHi ? 'सेवा प्रकार के अनुसार बुकिंग' : 'Bookings by Service Type'}
              barData={providerBarData}
              pieTitle={isHi ? 'बुकिंग स्थिति वितरण' : 'Booking Status Distribution'}
              pieData={providerPieData}
            />
          )}

          {/* ==================== REPORTS TAB ==================== */}
          {activeTab === 'reports' && (
            <RoleReportsView
              title={isHi ? 'सेवा प्रदाता रिपोर्ट' : 'Service Provider Reports'}
              subtitle={
                profileData?.village
                  ? `${profileData.village}${profileData?.district ? `, ${profileData.district}` : ''}`
                  : (isHi ? 'सभी बुकिंग रिकॉर्ड और Excel / PDF / CSV निर्यात' : 'All booking records & Excel / PDF / CSV export')
              }
              filename="provider-bookings-report"
              kpis={providerKpis}
              columns={[
                { key: 'serviceType', label: isHi ? 'सेवा प्रकार' : 'Service Type' },
                { key: 'serviceName', label: isHi ? 'सेवा नाम' : 'Service Name' },
                { key: 'customerName', label: isHi ? 'ग्राहक' : 'Customer' },
                { key: 'village', label: isHi ? 'गाँव' : 'Village' },
                {
                  key: 'amount',
                  label: isHi ? 'राशि (₹)' : 'Amount (₹)',
                  accessor: (r) => `₹${Number(r.amount || 0).toLocaleString('en-IN')}`,
                },
                { key: 'status', label: isHi ? 'स्थिति' : 'Status' },
                {
                  key: 'createdAt',
                  label: isHi ? 'तिथि' : 'Date',
                  accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'),
                },
              ]}
              rows={bookings}
            />
          )}

          {/* ==================== PROFILE TAB ==================== */}
          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs max-w-xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Provider Account Profile</h2>
                  <p className="text-xs text-slate-500">Service district and mobile contact details</p>
                </div>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md">
                  Verified
                </span>
              </div>

              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 font-medium">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-400">Full Name:</label>
                    <p className="font-bold text-slate-900 dark:text-white">{profileData.name}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Mobile Number:</label>
                    <p className="font-bold text-slate-900 dark:text-white">{profileData.mobile}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-400">District & Village:</label>
                    <p className="font-bold text-slate-900 dark:text-white">{profileData.village}, {profileData.district}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Customer Rating:</label>
                    <p className="font-bold text-amber-600 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {avgProviderRating ? `${avgProviderRating}/5 (${ratedBookings.length} reviews)` : (isHi ? 'अभी कोई रेटिंग नहीं' : 'No ratings yet')}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const nextUpi = (upiInput || profileData.upiId || '').trim();
                    if (!nextUpi) return toast.error('Enter UPI ID');
                    try {
                      setSavingUpi(true);
                      await api.put('/auth/profile', { upiId: nextUpi });
                      setProfileData((p) => ({ ...p, upiId: nextUpi }));
                      toast.success(isHi ? 'UPI ID सहेजी गई' : 'Payout UPI ID updated');
                    } catch (err) {
                      toast.error(err.response?.data?.message || 'Failed to save UPI ID');
                    } finally {
                      setSavingUpi(false);
                    }
                  }}
                  className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2"
                >
                  <label className="block text-slate-400">Payout UPI ID:</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={upiInput || profileData.upiId || ''}
                      onChange={(e) => setUpiInput(e.target.value)}
                      placeholder="name@upi"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs text-foreground"
                    />
                    <button type="submit" disabled={savingUpi} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                      {savingUpi ? 'Saving...' : 'Save UPI'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ── Compact Add Service Modal ── */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setIsServiceModalOpen(false)}></div>
          <div className="bg-white dark:bg-slate-950 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 relative z-10 animate-in fade-in zoom-in duration-150">
            <header className="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Register {serviceType} Service</h3>
              <button onClick={() => setIsServiceModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </header>

            <form onSubmit={handleSaveService} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="Tractor">Tractor for Hire</option>
                  <option value="JCB">JCB Earthmover</option>
                  <option value="Electrician">Electrician</option>
                  <option value="Plumber">Plumber</option>
                  <option value="Labour">Labour Team</option>
                </select>
              </div>

              <Input
                label="Model / Title"
                placeholder="e.g. Mahindra 575 DI or Tubewell Wiring"
                value={serviceFormData.tractorType}
                onChange={(e) => setServiceFormData({ ...serviceFormData, tractorType: e.target.value })}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Rate (₹)"
                  type="number"
                  placeholder="e.g. 600"
                  value={serviceFormData.ratePerHour}
                  onChange={(e) => setServiceFormData({ ...serviceFormData, ratePerHour: e.target.value })}
                  required
                />
                <Input
                  label="Village / District"
                  value={serviceFormData.village}
                  onChange={(e) => setServiceFormData({ ...serviceFormData, village: e.target.value })}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button onClick={() => setIsServiceModalOpen(false)} variant="cancel" type="button">Cancel</Button>
                <Button type="submit" isLoading={serviceSaving} className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
                  Register Service
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );

  if (!standalone) return mainContent;

  return (
    <ConsoleLayout
      consoleTitle={isHi ? 'सेवा प्रदाता पोर्टल' : 'Provider Console'}
      sectionLabel={isHi ? 'प्रोवाइडर मेनू' : 'Provider Menu'}
      locationTitle={profileData?.village || (isHi ? 'सेवा प्रदाता' : 'Service Provider')}
      locationSub={profileData?.district || ''}
      navItems={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={() => { fetchDashboard(); fetchBookings(); }}
      loading={dashboardLoading || bookingsLoading}
      headerActions={
        <button
          type="button"
          onClick={() => setIsServiceModalOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {isHi ? 'सेवा जोड़ें' : 'Add Service'}
        </button>
      }
      extraFooterLink={{ to: '/services', label: isHi ? 'सभी सेवाएं देखें' : 'Browse Services' }}
      avatarLetter={profileData?.name || 'P'}
    >
      {mainContent}
      <ConfirmDialog
        isOpen={confirmState.open}
        onClose={() => setConfirmState((p) => ({ ...p, open: false }))}
        onConfirm={confirmState.onConfirm || (() => {})}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={isHi ? 'हाँ, हटाएं' : 'Delete'}
      />
    </ConsoleLayout>
  );
};

export default ProviderDashboard;
