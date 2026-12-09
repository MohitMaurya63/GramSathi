import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { bookTractor, resetBookingState } from '../../redux/tractorSlice';
import Button from '../../components/ui/Button';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Tractor, MapPin, Calendar, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ProviderAvailabilityHint from '../../components/common/ProviderAvailabilityHint';

const BookTractor = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const provider = location.state?.provider;

  const { bookingSuccess, error, loading } = useSelector((state) => state.tractor);
  const [formData, setFormData] = useState({
    bookingDate: new Date().toISOString().split('T')[0],
    durationHours: 2,
    address: '',
    notes: '',
    paymentMethod: 'Cash'
  });

  const ratePerHour = Number(provider?.ratePerHour) || 700;
  const totalAmount = ratePerHour * Math.max(1, Number(formData.durationHours) || 1);

  useEffect(() => {
    if (bookingSuccess) {
      toast.success(isHi ? 'ट्रैक्टर सफलतापूर्वक बुक हो गया! मालिक जल्द ही पुष्टि करेंगे।' : 'Tractor booked successfully! Provider will confirm shortly.');
      dispatch(resetBookingState());
      navigate('/bookings');
    }
  }, [bookingSuccess, navigate, dispatch, isHi]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(bookTractor({
      providerId: provider?.owner?._id || id,
      serviceId: id,
      ...formData,
      durationHours: Number(formData.durationHours),
      totalAmount
    }));
  };

  if (!provider) {
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-3">
        <p className="text-xs text-muted-foreground">{isHi ? 'ट्रैक्टर का विवरण नहीं मिला। कृपया सूची से एक ट्रैक्टर चुनें।' : 'Tractor details not found. Please select a tractor from the list.'}</p>
        <Button size="sm" onClick={() => navigate('/tractors')}>{isHi ? 'ट्रैक्टर सूची पर वापस जाएं' : 'Back to Tractors'}</Button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-3">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
        <ArrowLeft className="w-3.5 h-3.5" /> {isHi ? 'ट्रैक्टर सूची पर वापस जाएं' : 'Back to Tractors'}
      </button>

      <div className="bg-card rounded-2xl shadow-sm border border-border p-4 sm:p-5">
        <header className="mb-4 border-b border-border pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Tractor className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-foreground truncate">
                {isHi ? `बुक करें: ${provider.owner?.name || 'ट्रैक्टर मालिक'}` : `Book ${provider.owner?.name || 'Tractor Owner'}`}
              </h1>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <span>{provider.tractorType || (isHi ? 'ट्रैक्टर' : 'Tractor')}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" /> {provider.village}</span>
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-black text-primary">₹{ratePerHour}<span className="text-[10px] font-medium text-muted-foreground">{isHi ? '/घंटा' : '/hr'}</span></div>
          </div>
        </header>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-600 dark:text-red-400">
            {error.message || (isHi ? 'बुकिंग विफल रही। कृपया पुनः प्रयास करें।' : 'Booking failed. Please try again.')}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-foreground mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-muted-foreground" /> {isHi ? 'बुकिंग की तारीख' : 'Booking Date'}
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
                <Clock className="w-3 h-3 text-muted-foreground" /> {isHi ? 'अवधि (घंटे)' : 'Duration (Hours)'}
              </label>
              <input
                type="number"
                name="durationHours"
                min="1"
                max="24"
                value={formData.durationHours}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                required
              />
            </div>
          </div>
          <ProviderAvailabilityHint serviceType="Tractor" providerId={id} selectedDate={formData.bookingDate} />

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'खेत / गाँव का पता' : 'Field / Village Address'}</label>
            <textarea
              name="address"
              rows={2}
              value={formData.address}
              onChange={handleChange}
              placeholder={isHi ? 'गाँव, लैंडमार्क या खेत का स्थान दर्ज करें...' : 'Enter village, landmark, or field location...'}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'काम का विवरण (वैकल्पिक)' : 'Work Details (Optional)'}</label>
            <textarea
              name="notes"
              rows={2}
              value={formData.notes}
              onChange={handleChange}
              placeholder={isHi ? 'जैसे: 3 बीघा जुताई, रोटावेटर / ट्रॉली की आवश्यकता...' : 'e.g. Plowing 3 bigha, Rotavator / Trolley needed...'}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'भुगतान का तरीका (सीधे मालिक को)' : 'Payment Method (Direct to Owner)'}</label>
            <select
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
            >
              <option value="Cash">{isHi ? 'काम पूरा होने पर नकद' : 'Cash on Completion'}</option>
              <option value="UPI Direct">{isHi ? 'सीधा UPI (मालिक को भुगतान)' : 'UPI Direct (Pay to Owner)'}</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
            <span className="text-xs font-semibold text-foreground">{isHi ? `अनुमानित कुल (${formData.durationHours} घंटे)` : `Estimated Total (${formData.durationHours} hrs)`}</span>
            <span className="text-base font-black text-emerald-600 dark:text-emerald-400">₹{totalAmount.toLocaleString('en-IN')}</span>
          </div>

          <Button type="submit" isLoading={loading} className="w-full py-2.5 text-xs font-bold">
            {isHi ? 'ट्रैक्टर बुकिंग की पुष्टि करें' : 'Confirm Tractor Booking'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default BookTractor;
