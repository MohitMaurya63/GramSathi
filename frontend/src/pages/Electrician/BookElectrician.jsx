import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { bookElectrician, resetBookingState } from '../../redux/electricianSlice';
import Button from '../../components/ui/Button';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Zap, Calendar, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ProviderAvailabilityHint from '../../components/common/ProviderAvailabilityHint';

const BookElectrician = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const provider = location.state?.provider;

  const { bookingSuccess, error, loading } = useSelector((state) => state.electrician);
  const [formData, setFormData] = useState({
    bookingDate: new Date().toISOString().split('T')[0],
    durationHours: 1,
    address: '',
    notes: '',
    paymentMethod: 'Cash'
  });

  const visitCharge = Number(provider?.visitCharge) || 150;
  const totalAmount = visitCharge * Math.max(1, Number(formData.durationHours) || 1);

  useEffect(() => {
    if (bookingSuccess) {
      toast.success(isHi ? 'इलेक्ट्रीशियन सफलतापूर्वक बुक हो गया!' : 'Electrician booked successfully!');
      dispatch(resetBookingState());
      navigate('/bookings');
    }
  }, [bookingSuccess, navigate, dispatch, isHi]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(bookElectrician({
      providerId: provider?.user?._id || id,
      serviceId: id,
      ...formData,
      durationHours: Number(formData.durationHours),
      totalAmount
    }));
  };

  if (!provider) {
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-3">
        <p className="text-xs text-muted-foreground">{isHi ? 'इलेक्ट्रीशियन का विवरण नहीं मिला।' : 'Electrician details not found.'}</p>
        <Button size="sm" onClick={() => navigate('/electricians')}>{isHi ? 'इलेक्ट्रीशियन सूची पर वापस जाएं' : 'Back to Electricians'}</Button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-3">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
        <ArrowLeft className="w-3.5 h-3.5" /> {isHi ? 'इलेक्ट्रीशियन सूची पर वापस जाएं' : 'Back to Electricians'}
      </button>

      <div className="bg-card rounded-2xl shadow-sm border border-border p-4 sm:p-5">
        <header className="mb-4 border-b border-border pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-foreground truncate">{isHi ? `बुक करें: ${provider.user?.name}` : `Book ${provider.user?.name}`}</h1>
              <p className="text-[11px] text-muted-foreground">{isHi ? 'प्रमाणित ग्रामीण इलेक्ट्रीशियन' : 'Certified Village Electrician'}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-black text-primary">₹{visitCharge}<span className="text-[10px] font-medium text-muted-foreground">{isHi ? '/विजिट' : '/visit'}</span></div>
          </div>
        </header>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-600 dark:text-red-400">
            {error.message || (isHi ? 'बुकिंग विफल रही' : 'Booking failed')}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-muted-foreground" /> {isHi ? 'तारीख' : 'Date'}
              </label>
              <input
                type="date"
                name="bookingDate"
                value={formData.bookingDate}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-muted-foreground" /> {isHi ? 'अनुमानित अवधि (घंटे)' : 'Expected Duration (Hrs)'}
              </label>
              <input
                type="number"
                name="durationHours"
                min="1"
                value={formData.durationHours}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                required
              />
            </div>
          </div>
          <ProviderAvailabilityHint serviceType="Electrician" providerId={id} selectedDate={formData.bookingDate} />

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'पता' : 'Address'}</label>
            <textarea
              name="address"
              rows={2}
              value={formData.address}
              onChange={handleChange}
              placeholder={isHi ? 'घर / गाँव का पता...' : 'House / village address...'}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'समस्या का विवरण' : 'Problem Description'}</label>
            <textarea
              name="notes"
              rows={2}
              value={formData.notes}
              onChange={handleChange}
              placeholder={isHi ? 'बिजली की समस्या बताएं (जैसे: मोटर स्टार्टर, वायरिंग)...' : 'Describe the electrical issue (e.g., motor starter, wiring)...'}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'भुगतान का तरीका (सीधे सेवा प्रदाता को)' : 'Payment Method (Direct to Provider)'}</label>
            <select
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
            >
              <option value="Cash">{isHi ? 'काम पूरा होने पर नकद' : 'Cash on Completion'}</option>
              <option value="UPI Direct">{isHi ? 'सीधा UPI (प्रदाता को भुगतान)' : 'UPI Direct (Pay to Provider)'}</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
            <span className="text-xs font-semibold text-foreground">{isHi ? 'अनुमानित कुल राशि' : 'Estimated Total'}</span>
            <span className="text-base font-black text-emerald-600 dark:text-emerald-400">₹{totalAmount.toLocaleString('en-IN')}</span>
          </div>

          <Button type="submit" isLoading={loading} className="w-full py-2.5 text-xs font-bold">
            {isHi ? 'बुकिंग की पुष्टि करें' : 'Confirm Booking'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default BookElectrician;
