import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { bookLabour, resetBookingState } from '../../redux/labourSlice';
import Button from '../../components/ui/Button';
import { toast } from 'react-hot-toast';
import { ArrowLeft, HardHat, Calendar, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const HireLabour = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const labour = location.state?.labour;

  const { bookingSuccess, error, loading } = useSelector((state) => state.labour);
  const [formData, setFormData] = useState({
    bookingDate: new Date().toISOString().split('T')[0],
    durationHours: 8,
    address: '',
    notes: '',
    paymentMethod: 'Cash'
  });

  const dailyRate = Number(labour?.dailyRate) || 400;
  const totalAmount = Math.round((dailyRate / 8) * Math.max(1, Number(formData.durationHours) || 8));

  useEffect(() => {
    if (bookingSuccess) {
      toast.success(isHi ? 'मज़दूर की बुकिंग सफलतापूर्वक हो गई! स्वीकृति की प्रतीक्षा है।' : 'Labour hired successfully! Waiting for acceptance.');
      dispatch(resetBookingState());
      navigate('/bookings');
    }
  }, [bookingSuccess, navigate, dispatch, isHi]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(bookLabour({
      providerId: labour?.user?._id || id,
      serviceId: id,
      ...formData,
      durationHours: Number(formData.durationHours),
      totalAmount
    }));
  };

  if (!labour) {
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-3">
        <p className="text-xs text-muted-foreground">{isHi ? 'मज़दूर का विवरण नहीं मिला।' : 'Labour details not found.'}</p>
        <Button size="sm" onClick={() => navigate('/labour')}>{isHi ? 'मज़दूर सूची पर वापस जाएं' : 'Back to Labour List'}</Button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-3">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
        <ArrowLeft className="w-3.5 h-3.5" /> {isHi ? 'मज़दूर सूची पर वापस जाएं' : 'Back to Labour List'}
      </button>

      <div className="bg-card rounded-2xl shadow-sm border border-border p-4 sm:p-5">
        <header className="mb-4 border-b border-border pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <HardHat className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-foreground truncate">{isHi ? `बुक करें: ${labour.user?.name}` : `Hire ${labour.user?.name}`}</h1>
              <p className="text-[11px] text-muted-foreground">{isHi ? 'कौशल:' : 'Skill:'} <span className="font-semibold text-foreground">{labour.skillType}</span></p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-black text-primary">₹{dailyRate}<span className="text-[10px] font-medium text-muted-foreground">{isHi ? '/दिन' : '/day'}</span></div>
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
                <Clock className="w-3 h-3 text-muted-foreground" /> {isHi ? 'अवधि (घंटे)' : 'Duration (Hours)'}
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

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'कार्य का पता' : 'Work Address'}</label>
            <textarea
              name="address"
              rows={2}
              value={formData.address}
              onChange={handleChange}
              placeholder={isHi ? 'गाँव में खेत / कार्य स्थल का पता...' : 'Field / site address in village...'}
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
              placeholder={isHi ? 'आवश्यक काम का विवरण लिखें...' : 'Describe the work required...'}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-foreground mb-1">{isHi ? 'भुगतान का तरीका (सीधे कामगार को)' : 'Payment Method (Direct to Worker)'}</label>
            <select
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
            >
              <option value="Cash">{isHi ? 'काम पूरा होने पर नकद' : 'Cash on Completion'}</option>
              <option value="UPI Direct">{isHi ? 'सीधा UPI (कामगार को भुगतान)' : 'UPI Direct (Pay to Worker)'}</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
            <span className="text-xs font-semibold text-foreground">{isHi ? `अनुमानित मजदूरी (${formData.durationHours} घंटे)` : `Estimated Wage (${formData.durationHours} hrs)`}</span>
            <span className="text-base font-black text-emerald-600 dark:text-emerald-400">₹{totalAmount.toLocaleString('en-IN')}</span>
          </div>

          <Button type="submit" isLoading={loading} className="w-full py-2.5 text-xs font-bold">
            {isHi ? 'बुकिंग की पुष्टि करें' : 'Confirm Hiring'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default HireLabour;
