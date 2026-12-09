import { useEffect, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios';

const ProviderAvailabilityHint = ({ serviceType, providerId, selectedDate }) => {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!serviceType || !providerId) return;
    let cancelled = false;
    api.get(`/booking/availability/${serviceType}/${providerId}`)
      .then((res) => { if (!cancelled) setInfo(res.data?.data || null); })
      .catch(() => { if (!cancelled) setInfo(null); });
    return () => { cancelled = true; };
  }, [serviceType, providerId]);

  if (!info) return null;

  const dateOnly = selectedDate ? String(selectedDate).split('T')[0] : '';
  const isBlocked = dateOnly && info.availability?.blockedDates?.includes(dateOnly);
  const onVacation = Boolean(info.availability?.vacationMode);
  const dailyStart = info.availability?.daily?.startHour || '08:00';
  const dailyEnd = info.availability?.daily?.endHour || '18:00';
  const dayBooked = dateOnly ? (info.bookedSlots || []).filter((s) => s.date === dateOnly) : [];

  return (
    <div className="space-y-1 text-[11px]">
      <div className="flex items-center gap-1.5 text-muted-foreground font-semibold">
        <Clock className="w-3.5 h-3.5 text-emerald-600" />
        <span>Working Hours: {dailyStart} – {dailyEnd}</span>
      </div>
      {onVacation && (
        <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 font-bold flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Provider is currently on vacation / paused.
        </div>
      )}
      {isBlocked && (
        <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 font-bold flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Selected date ({dateOnly}) is blocked by provider. Please pick another date.
        </div>
      )}
      {!onVacation && !isBlocked && dayBooked.length > 0 && (
        <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-800 dark:text-sky-300 font-semibold">
          Booked slots on {dateOnly}: {dayBooked.map((s) => `${s.startHour}:00 (${s.durationHours}h)`).join(', ')}
        </div>
      )}
      {!onVacation && !isBlocked && dayBooked.length === 0 && dateOnly && (
        <div className="text-emerald-600 font-semibold inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> Date available for booking
        </div>
      )}
    </div>
  );
};

export default ProviderAvailabilityHint;
