import React, { useState, useEffect } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/ui/Button';
import BookingTimeline from '../../components/bookings/BookingTimeline';
import BookingChatBox from '../../components/common/BookingChatBox';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, CheckCircle, Star, Search, RefreshCw, Wrench } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const RatingStarsInput = ({ value, onChange, label }) => {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</span>
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, idx) => {
          const starVal = idx + 1;
          const isActive = hovered ? starVal <= hovered : starVal <= value;
          return (
            <button
              type="button"
              key={idx}
              onClick={() => onChange(starVal)}
              onMouseEnter={() => setHovered(starVal)}
              onMouseLeave={() => setHovered(0)}
              className="focus:outline-none transition-all hover:scale-110 active:scale-95"
            >
              <Star 
                className={`w-6 h-6 cursor-pointer transition-colors ${
                  isActive ? 'fill-amber-400 text-amber-400' : 'text-slate-200 hover:text-slate-300'
                }`} 
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

const UserBookings = ({ hideTitle = false }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'history'
  const [searchQuery, setSearchQuery] = useState('');
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review states
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedBookingForReview, setSelectedBookingForReview] = useState(null);
  const [rating, setRating] = useState(5);
  const [providerRating, setProviderRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const handleOpenReviewModal = (booking) => {
    setSelectedBookingForReview(booking);
    setRating(5);
    setProviderRating(5);
    setServiceRating(5);
    setReviewText('');
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (reviewText.trim().length < 10) {
      toast.error('Review text must be at least 10 characters long.');
      return;
    }
    try {
      setReviewSubmitting(true);
      await api.post(`/booking/${selectedBookingForReview._id}/review`, {
        rating,
        providerRating,
        serviceRating,
        reviewText: reviewText.trim()
      });
      toast.success('Review submitted successfully!');
      setIsReviewModalOpen(false);
      fetchBookings(pagination.current);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const fetchBookings = async (page = 1) => {
    try {
      setLoading(true);
      // Fixed API endpoint to singular '/booking' matching backend routes
      const response = await api.get(`/booking?page=${page}&limit=10`);
      setBookings(response.data.data || []);
      setPagination(response.data.pagination || { current: 1, pages: 1, total: 0 });
    } catch (err) {
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    
    const handleBookingUpdate = () => {
      fetchBookings(pagination.current); 
    };

    const handleLocationUpdate = ({ bookingId, lat, lng }) => {
      setBookings((prev) => prev.map((b) => (
        String(b._id) === String(bookingId)
          ? { ...b, providerStartLocation: { type: 'Point', coordinates: [lng, lat] } }
          : b
      )));
    };

    const handleNewMessage = ({ bookingId, message }) => {
      setBookings((prev) => prev.map((b) => (
        String(b._id) === String(bookingId)
          ? { ...b, messages: [...(b.messages || []), message] }
          : b
      )));
    };

    socket.on('bookingStatusUpdated', handleBookingUpdate);
    socket.on('booking_location', handleLocationUpdate);
    socket.on('booking_message', handleNewMessage);
    return () => {
      socket.off('bookingStatusUpdated', handleBookingUpdate);
      socket.off('booking_location', handleLocationUpdate);
      socket.off('booking_message', handleNewMessage);
    };
  }, [socket, pagination.current]);

  const [cancelBookingId, setCancelBookingId] = useState(null);

  const handlePrintReceipt = (booking) => {
    const win = window.open('', '_blank', 'width=640,height=720');
    if (!win) {
      toast.error('Please allow popups to view receipt');
      return;
    }
    const dateStr = booking.bookingDate ? new Date(booking.bookingDate).toLocaleDateString('en-IN') : 'N/A';
    win.document.write(`<!DOCTYPE html>
<html><head><title>GramSathi Receipt #${String(booking._id).slice(-6).toUpperCase()}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; padding: 28px; color: #0f172a; max-width: 560px; margin: 0 auto; }
  .box { border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 16px; }
  .brand { font-size: 20px; font-weight: 800; color: #059669; }
  .badge { background: #ecfdf5; color: #047857; padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
  .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px; }
  .total { display: flex; justify-content: space-between; padding-top: 14px; font-size: 16px; font-weight: 800; color: #059669; }
  .foot { margin-top: 20px; font-size: 11px; color: #64748b; text-align: center; }
  @media print { .no-print { display: none; } }
</style></head><body>
  <div class="box">
    <div class="head">
      <div><div class="brand">GramSathi</div><div style="font-size:11px;color:#64748b">Digital Service Booking Receipt</div></div>
      <span class="badge">${booking.status || 'pending'}</span>
    </div>
    <div class="row"><span>Receipt ID</span><strong>#${String(booking._id).slice(-8).toUpperCase()}</strong></div>
    <div class="row"><span>Service</span><strong>${booking.serviceType || 'Service'}</strong></div>
    <div class="row"><span>Provider</span><strong>${booking.providerName || 'Assigned Provider'}</strong></div>
    <div class="row"><span>Provider Contact</span><strong>${booking.providerContact || '—'}</strong></div>
    <div class="row"><span>Booking Date</span><strong>${dateStr}</strong></div>
    <div class="row"><span>Duration</span><strong>${booking.durationHours || 1} Hours</strong></div>
    <div class="row"><span>Address</span><strong>${booking.address || '—'}</strong></div>
    <div class="row"><span>Payment Mode</span><strong>${booking.paymentMethod || 'Cash'} (${booking.paymentStatus || 'unpaid'})</strong></div>
    <div class="total"><span>Total Amount</span><span>₹${booking.totalAmount || 0}</span></div>
    <div class="foot">Generated via GramSathi Digital Village Platform · Thank you!</div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:16px">
    <button onclick="window.print()" style="background:#059669;color:#fff;border:none;padding:8px 18px;border-radius:8px;font-weight:700;cursor:pointer">Print / Save as PDF</button>
  </div>
</body></html>`);
    win.document.close();
  };

  const handleShareWhatsApp = (booking) => {
    const text = `GramSathi Booking #${String(booking._id).slice(-6).toUpperCase()}\nService: ${booking.serviceType}\nDate: ${booking.bookingDate ? new Date(booking.bookingDate).toLocaleDateString('en-IN') : 'N/A'}\nAmount: ₹${booking.totalAmount || 0} (${booking.paymentMethod || 'Cash'})\nStatus: ${booking.status}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCancel = (id) => {
    setCancelBookingId(id);
  };

  const confirmCancelBooking = async () => {
    if (!cancelBookingId) return;
    try {
      await api.put(`/booking/${cancelBookingId}/status`, { status: 'cancelled' });
      toast.success('Booking request cancelled successfully');
      fetchBookings(pagination.current);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const getStatusStyle = (status) => {
    switch(status) {
      case 'pending': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'accepted': return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'rejected':
      case 'cancelled': return 'bg-rose-100 text-rose-800 border-rose-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  // Client side splits + search filter
  const filterBySearch = (list) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(b =>
      (b.serviceType || '').toLowerCase().includes(q) ||
      (b.providerName || '').toLowerCase().includes(q) ||
      (b.address || '').toLowerCase().includes(q) ||
      String(b._id || '').toLowerCase().includes(q)
    );
  };
  const activeBookings = filterBySearch(bookings.filter(b => ['pending', 'accepted', 'in_progress'].includes(b.status)));
  const historyBookings = filterBySearch(bookings.filter(b => ['completed', 'rejected', 'cancelled'].includes(b.status)));
  const currentList = activeTab === 'active' ? activeBookings : historyBookings;

  if (loading && bookings.length === 0) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-border border-t-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className={hideTitle ? "" : "p-4 sm:p-6 max-w-5xl mx-auto"}>
      {!hideTitle && (
        <header className="mb-4">
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight font-heading">
            {isHi ? 'मेरी बुकिंग' : 'My Bookings'}
          </h1>
          <p className="text-muted-foreground mt-1 text-xs">
            {isHi ? 'आपके द्वारा बुक की गई मशीनरी, उपकरण और सेवाओं का विवरण देखें।' : 'View details of machinery, tools, and labor jobs you booked.'}
          </p>
        </header>
      )}

      {/* Booking Tab controls + Search + Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">
        <div className="flex space-x-1 p-1 bg-secondary/70 rounded-xl border border-border w-full sm:w-auto sm:min-w-[300px]">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'active' ? 'bg-card text-emerald-700 dark:text-emerald-400 shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {isHi ? `सक्रिय बुकिंग (${activeBookings.length})` : `Active Bookings (${activeBookings.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'history' ? 'bg-card text-emerald-700 dark:text-emerald-400 shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            {isHi ? `पुराना इतिहास (${historyBookings.length})` : `Past History (${historyBookings.length})`}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isHi ? 'सेवा या पता खोजें...' : 'Search service, ID...'}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchBookings(pagination.current)}
            title={isHi ? 'रीफ्रेश करें' : 'Refresh'}
            className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-emerald-600 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {currentList.length === 0 ? (
        <div className="bg-card rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground shadow-xs">
          <CalendarDays className="w-8 h-8 mx-auto opacity-40 mb-2" />
          <p className="text-xs font-semibold text-foreground mb-1">
            {activeTab === 'active'
              ? (isHi ? 'कोई सक्रिय बुकिंग नहीं मिली।' : 'No active bookings found.')
              : (isHi ? 'कोई पुरानी बुकिंग नहीं मिली।' : 'No past bookings found.')}
          </p>
          <p className="text-[11px] text-muted-foreground mb-3">
            {isHi ? 'गाँव की कोई भी सेवा तुरंत बुक करने के लिए नीचे क्लिक करें:' : 'Need a service in your village? Book directly below:'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              {isHi ? 'सभी गाँव सेवाएं देखें व बुक करें →' : 'Browse & Book Village Services →'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentList.map(booking => (
              <article key={booking._id} className="bg-card rounded-2xl shadow-xs border border-border p-4 flex flex-col justify-between hover:border-emerald-400/60 transition-all relative">
                <div>
                  <div className="flex justify-between items-start mb-4 gap-4">
                    <h3 className="text-lg font-bold text-slate-900 capitalize font-heading">
                      {booking.serviceType} Booking
                    </h3>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${getStatusStyle(booking.status)}`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                  </div>
                  
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400 font-medium">Reserved Date</span>
                      <span className="text-slate-800 font-semibold">{new Date(booking.bookingDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400 font-medium">Service Address</span>
                      <span className="text-slate-800 font-semibold text-right max-w-[200px] truncate" title={booking.address}>{booking.address}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400 font-medium">Total Amount</span>
                      <span className="text-emerald-600 font-black">₹{booking.totalAmount}</span>
                    </div>
                    {booking.durationHours && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400 font-medium">Estimated Duration</span>
                        <span className="text-slate-800 font-semibold">{booking.durationHours} hours</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm border-t border-slate-100 pt-2 mt-2">
                      <span className="text-slate-400 font-medium">Payment Mode</span>
                      <span className="text-slate-800 font-bold">{booking.paymentMethod || 'Cash'}</span>
                    </div>

                    {(booking.status === 'accepted' || booking.status === 'in_progress' || booking.status === 'completed') && booking.providerContact && (
                      <div className="bg-sky-50 border border-sky-100 rounded-xl p-4 mt-4">
                        <h4 className="text-sm font-bold text-sky-900 mb-2">Provider Contact Details</h4>
                        <p className="text-xs text-sky-800 flex justify-between">
                          <span>Name:</span> <strong>{booking.providerName}</strong>
                        </p>
                        <p className="text-xs text-sky-800 flex justify-between mt-1">
                          <span>Phone:</span> <strong>{booking.providerContact}</strong>
                        </p>
                        {booking.status !== 'completed' && (
                          <p className="text-[11px] text-sky-600 mt-2 bg-white p-2 rounded border border-sky-100 leading-normal">
                            Pay <strong>₹{booking.totalAmount}</strong> to the provider via <strong>{booking.paymentMethod || 'Cash'}</strong>.
                          </p>
                        )}
                      </div>
                    )}
                    
                    {/* Booking Timeline */}
                    {booking.timeline && booking.timeline.length > 0 && (
                      <BookingTimeline booking={booking} timeline={booking.timeline} />
                    )}

                    {/* 4-Digit Start PIN for Customer-Provider Verification */}
                    {booking.startPin && (booking.status === 'pending' || booking.status === 'accepted') && (
                      <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-900">🔑 Start Job PIN (प्रोवाइडर को दें):</span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-amber-300 font-black tracking-widest text-amber-700">
                          {booking.startPin}
                        </span>
                      </div>
                    )}

                    {['accepted', 'in_progress'].includes(booking.status) && booking.providerStartLocation?.coordinates?.length === 2 && (() => {
                      const [lng, lat] = booking.providerStartLocation.coordinates;
                      return (
                        <div className="mt-3 p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-800">📍 Provider Live Location</span>
                            <a
                              href={`https://maps.google.com/?q=${lat},${lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-bold text-emerald-700 hover:underline"
                            >
                              Open in Google Maps →
                            </a>
                          </div>
                          <iframe
                            title={`Live Map ${booking._id}`}
                            className="w-full h-36 rounded-lg border border-emerald-200"
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`}
                          />
                        </div>
                      );
                    })()}

                    {['accepted', 'in_progress'].includes(booking.status) && (
                      <BookingChatBox
                        booking={booking}
                        onMessageSent={(bId, msgs) =>
                          setBookings((prev) => prev.map((x) => (x._id === bId ? { ...x, messages: msgs } : x)))
                        }
                      />
                    )}

                    {booking.status === 'completed' && (
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        {booking.review ? (
                          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                            <div className="flex items-center gap-1 text-amber-500 mb-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-3.5 h-3.5 ${i < booking.review.rating ? 'fill-current text-amber-400' : 'text-slate-200'}`} 
                                />
                              ))}
                              <span className="text-xs font-bold text-slate-500 ml-1">Overall</span>
                            </div>
                            <p className="text-xs text-slate-600 italic leading-relaxed">
                              "{booking.review.reviewText}"
                            </p>
                            <div className="flex gap-4 mt-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                              <span>Provider Rating: {booking.review.providerRating}/5</span>
                              <span>Service Rating: {booking.review.serviceRating}/5</span>
                            </div>
                          </div>
                        ) : (
                          <Button 
                            variant="edit"
                            size="sm"
                            className="w-full text-white"
                            onClick={() => handleOpenReviewModal(booking)}
                          >
                            Rate & Review
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 mt-auto space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrintReceipt(booking)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Receipt / PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(booking)}
                      className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Share WhatsApp
                    </button>
                  </div>
                  {(booking.status === 'pending' || booking.status === 'accepted') && (
                    <Button
                      variant="delete"
                      size="sm"
                      className="w-full text-white"
                      onClick={() => handleCancel(booking._id)}
                    >
                      Cancel Booking
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Pagination Controls */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-3 sm:px-6 rounded-2xl shadow-sm mt-8">
              <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Showing page <span className="font-bold text-slate-700">{pagination.current}</span> of <span className="font-bold text-slate-700">{pagination.pages}</span> ({pagination.total} total)
                  </p>
                </div>
                <div>
                  <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => fetchBookings(pagination.current - 1)}
                      disabled={pagination.current === 1}
                      className="relative inline-flex items-center rounded-l-md rounded-r-none border-r-0 h-9 w-9 p-0"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => fetchBookings(pagination.current + 1)}
                      disabled={pagination.current === pagination.pages}
                      className="relative inline-flex items-center rounded-r-md rounded-l-none h-9 w-9 p-0"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </Button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Review & Rating Modal */}
      <AnimatePresence>
        {isReviewModalOpen && selectedBookingForReview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-xl border border-slate-100 max-w-lg w-full overflow-hidden"
            >
              <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 flex justify-between items-center text-white">
                <h3 className="font-bold text-lg font-heading">Rate & Review Service</h3>
                <button 
                  onClick={() => setIsReviewModalOpen(false)}
                  className="text-white/80 hover:text-white transition-colors text-xl font-bold focus:outline-none"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleReviewSubmit} className="p-6 space-y-5">
                <div className="space-y-4">
                  <RatingStarsInput 
                    label="Overall Service Star Rating" 
                    value={rating} 
                    onChange={setRating} 
                  />
                  <RatingStarsInput 
                    label="Provider Rating (Conduct & Professionalism)" 
                    value={providerRating} 
                    onChange={setProviderRating} 
                  />
                  <RatingStarsInput 
                    label="Equipment / Service Rating (Quality & Quality of Work)" 
                    value={serviceRating} 
                    onChange={setServiceRating} 
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Written Review</label>
                  <textarea
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Tell us about your experience (minimum 10 characters)..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none leading-normal"
                    required
                  />
                  <span className="text-[10px] text-slate-400 font-semibold self-end">
                    {reviewText.length}/500 chars (Min: 10)
                  </span>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="cancel"
                    onClick={() => setIsReviewModalOpen(false)}
                    disabled={reviewSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="approve"
                    isLoading={reviewSubmitting}
                  >
                    Submit Review
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!cancelBookingId}
        onClose={() => setCancelBookingId(null)}
        onConfirm={confirmCancelBooking}
        title="Cancel Booking Request"
        message="Are you sure you want to cancel this booking request?"
        confirmText="Cancel Booking"
      />
    </div>
  );
};

export default UserBookings;
