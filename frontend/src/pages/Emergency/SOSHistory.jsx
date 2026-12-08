import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import api from '../../api/axios';
import { 
  AlertTriangle, MapPin, Clock, CheckCircle2, XCircle, 
  Phone, User, Shield, RefreshCw, ExternalLink, MessageSquare,
  Siren, Info
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const statusConfig = {
  sent: { label: 'Alert Sent', labelHi: 'अलर्ट भेजा गया', color: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500', icon: Siren },
  acknowledged: { label: 'Acknowledged', labelHi: 'स्वीकृत', color: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', icon: Info },
  resolved: { label: 'Resolved', labelHi: 'हल किया गया', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', icon: CheckCircle2 },
  false_alarm: { label: 'False Alarm', labelHi: 'गलत अलार्म', color: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400', icon: XCircle },
};

const smsStatusConfig = {
  sent: 'bg-emerald-50 text-emerald-700',
  simulated: 'bg-sky-50 text-sky-700',
  failed: 'bg-red-50 text-red-700',
  partial: 'bg-amber-50 text-amber-700',
  pending: 'bg-slate-100 text-slate-500',
};

const smsStatusLabelsHi = {
  sent: 'भेजा गया',
  simulated: 'सिमुलेटेड',
  failed: 'विफल',
  partial: 'आंशिक',
  pending: 'लंबित',
};

const SOSHistory = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector(state => state.auth);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [notes, setNotes] = useState('');

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/emergency/sos/logs', { params });
      setLogs(res.data.logs || []);
    } catch (err) {
      toast.error(isHi ? 'SOS लॉग लोड करने में विफल।' : 'Failed to load SOS logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, [statusFilter]);

  const handleUpdateStatus = async (logId) => {
    if (!newStatus) return toast.error(isHi ? 'कृपया एक स्थिति चुनें' : 'Please select a status');
    setUpdatingId(logId);
    try {
      await api.put(`/emergency/sos/${logId}/status`, { status: newStatus, notes });
      toast.success(isHi ? 'SOS स्थिति अपडेट की गई!' : 'SOS status updated!');
      setSelectedLog(null);
      setNewStatus('');
      setNotes('');
      fetchLogs();
    } catch (err) {
      toast.error(isHi ? 'स्थिति अपडेट करने में विफल।' : 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString(isHi ? 'hi-IN' : 'en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const totalSent = logs.filter(l => l.status === 'sent').length;
  const totalResolved = logs.filter(l => l.status === 'resolved').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-rose-600 to-pink-700 p-6 sm:p-8 mb-6 shadow-xl shadow-red-500/20 mb-8">
        <div className="absolute top-0 right-0 w-56 h-56 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-rose-300/10 rounded-full -ml-10 -mb-10 blur-2xl" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="p-4 bg-white/20 backdrop-blur-sm rounded-2xl border border-white/25 shadow-lg">
            <Siren className="w-8 h-8 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-black text-white tracking-tight mb-1">
              {isHi ? 'SOS आपातकालीन लॉग' : 'SOS Emergency Log'}
            </h1>
            <p className="text-sm text-rose-100/80">
              {isHi
                ? 'रियल-टाइम आपातकालीन अलर्ट इतिहास — घटनाओं को ट्रैक करें, जवाब दें और हल करें'
                : 'Real-time emergency alert history — track, respond, and resolve incidents'}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="text-center px-4 py-2 bg-white/10 rounded-2xl border border-white/15">
              <p className="text-2xl font-black text-white">{totalSent}</p>
              <p className="text-[10px] text-rose-200 font-bold uppercase tracking-wider">{isHi ? 'सक्रिय' : 'Active'}</p>
            </div>
            <div className="text-center px-4 py-2 bg-white/10 rounded-2xl border border-white/15">
              <p className="text-2xl font-black text-white">{totalResolved}</p>
              <p className="text-[10px] text-rose-200 font-bold uppercase tracking-wider">{isHi ? 'हल किया गया' : 'Resolved'}</p>
            </div>
            <div className="text-center px-4 py-2 bg-white/10 rounded-2xl border border-white/15">
              <p className="text-2xl font-black text-white">{logs.length}</p>
              <p className="text-[10px] text-rose-200 font-bold uppercase tracking-wider">{isHi ? 'कुल' : 'Total'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          {['', 'sent', 'acknowledged', 'resolved', 'false_alarm'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                statusFilter === s
                  ? 'bg-red-600 text-white border-red-600 shadow-md'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-red-300'
              }`}
            >
              {s === '' ? (isHi ? 'सभी अलर्ट' : 'All Alerts') : (isHi ? statusConfig[s]?.labelHi : statusConfig[s]?.label)}
            </button>
          ))}
        </div>
        <button
          onClick={fetchLogs}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-600 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {isHi ? 'रीफ़्रेश करें' : 'Refresh'}
        </button>
      </div>

      {/* Logs List */}
      {loading ? (
        <div className="flex flex-col gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
              <div className="flex gap-4">
                <div className="w-12 h-12 bg-slate-200 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <Siren className="w-12 h-12 mx-auto text-slate-200 mb-3" />
          <p className="font-bold text-slate-600">{isHi ? 'कोई SOS अलर्ट नहीं मिला' : 'No SOS alerts found'}</p>
          <p className="text-xs text-slate-400 mt-1">
            {isHi ? 'ट्रिगर होने पर आपातकालीन अलर्ट यहाँ दिखाई देंगे' : 'Emergency alerts will appear here when triggered'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map(log => {
            const sc = statusConfig[log.status] || statusConfig.sent;
            const StatusIcon = sc.icon;
            const isExpanded = selectedLog === log._id;
            const mapsUrl = log.latitude && log.longitude
              ? `https://maps.google.com/?q=${log.latitude},${log.longitude}`
              : null;

            return (
              <div
                key={log._id}
                className={`bg-white rounded-2xl border shadow-sm transition-all overflow-hidden ${
                  log.status === 'sent' ? 'border-red-200 shadow-red-100/50' : 'border-slate-200'
                }`}
              >
                {/* Alert strip for active alerts */}
                {log.status === 'sent' && (
                  <div className="h-1 w-full bg-gradient-to-r from-red-500 via-rose-500 to-pink-500 animate-pulse" />
                )}

                <div className="p-5">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Icon */}
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      log.status === 'sent' ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                      <AlertTriangle className="w-6 h-6" />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-black text-slate-900">
                          🚨 SOS — {log.userName}
                        </h3>
                        {/* Status badge */}
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${sc.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {isHi ? sc.labelHi : sc.label}
                        </span>
                        {/* SMS badge */}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${smsStatusConfig[log.smsStatus] || 'bg-slate-100 text-slate-500'}`}>
                          SMS: {isHi ? (smsStatusLabelsHi[log.smsStatus] || log.smsStatus) : log.smsStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 mb-3">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{log.userVillage}, {log.userDistrict}</span>
                        </div>
                        {log.userMobile && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a href={`tel:${log.userMobile}`} className="text-sky-600 hover:underline font-bold">{log.userMobile}</a>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatDate(log.createdAt)}</span>
                        </div>
                      </div>

                      {/* GPS + Responders row */}
                      <div className="flex flex-wrap gap-2 items-center">
                        {mapsUrl && (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl text-xs font-bold text-sky-700 transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            {isHi ? 'नक्शे पर देखें' : 'View on Map'}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600">
                          <Shield className="w-3.5 h-3.5 text-slate-400" />
                          {isHi ? `${log.respondersNotified} प्रतिक्रियाकर्ताओं को सूचित किया गया` : `${log.respondersNotified} Responders Notified`}
                        </span>
                        {log.smsSentTo?.length > 0 && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700">
                            <MessageSquare className="w-3.5 h-3.5" />
                            {isHi ? `${log.smsSentTo.length} संपर्कों को SMS भेजा गया` : `SMS to ${log.smsSentTo.length} contacts`}
                          </span>
                        )}
                        {log.notes && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-medium text-amber-700 max-w-xs truncate">
                            📝 {log.notes}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Admin Actions */}
                    {isAdmin && log.status !== 'resolved' && (
                      <div className="shrink-0">
                        <button
                          onClick={() => setSelectedLog(isExpanded ? null : log._id)}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {isExpanded ? (isHi ? 'बंद करें' : 'Close') : (isHi ? 'स्थिति अपडेट करें' : 'Update Status')}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline Update Panel */}
                  {isExpanded && isAdmin && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <p className="text-xs font-black text-slate-700 mb-3">
                        {isHi ? 'अलर्ट स्थिति अपडेट करें' : 'Update Alert Status'}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <select
                          value={newStatus}
                          onChange={e => setNewStatus(e.target.value)}
                          className="flex-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-red-400 cursor-pointer"
                        >
                          <option value="">{isHi ? 'नई स्थिति चुनें...' : 'Select New Status...'}</option>
                          <option value="acknowledged">{isHi ? 'स्वीकृत' : 'Acknowledged'}</option>
                          <option value="resolved">{isHi ? 'हल किया गया' : 'Resolved'}</option>
                          <option value="false_alarm">{isHi ? 'गलत अलार्म' : 'False Alarm'}</option>
                        </select>
                        <input
                          type="text"
                          value={notes}
                          onChange={e => setNotes(e.target.value)}
                          placeholder={isHi ? 'समाधान नोट्स जोड़ें (वैकल्पिक)' : 'Add resolution notes (optional)'}
                          className="flex-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-red-400"
                        />
                        <button
                          onClick={() => handleUpdateStatus(log._id)}
                          disabled={updatingId === log._id || !newStatus}
                          className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          {updatingId === log._id ? (isHi ? 'सहेजा जा रहा है...' : 'Saving...') : (isHi ? 'अपडेट सहेजें' : 'Save Update')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Setup Notice */}
      <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-black text-amber-800 mb-1">
            {isHi ? 'वास्तविक SMS अलर्ट सक्षम करें' : 'Enable Real SMS Alerts'}
          </p>
          <p className="text-xs text-amber-700 leading-relaxed">
            {isHi ? (
              <>
                प्रतिक्रियाकर्ताओं को वास्तविक SMS भेजने के लिए अपने <strong>Twilio क्रेडेंशियल</strong> <code className="bg-amber-100 px-1 rounded">backend/.env</code> में जोड़ें: 
                <code className="bg-amber-100 px-1 rounded ml-1">TWILIO_ACCOUNT_SID</code>, <code className="bg-amber-100 px-1 rounded">TWILIO_AUTH_TOKEN</code>, <code className="bg-amber-100 px-1 rounded">TWILIO_PHONE_NUMBER</code>, 
                और <code className="bg-amber-100 px-1 rounded">SOS_EMERGENCY_CONTACTS</code> (कॉमा से अलग किए गए फ़ोन नंबर)।
              </>
            ) : (
              <>
                Add your <strong>Twilio credentials</strong> to <code className="bg-amber-100 px-1 rounded">backend/.env</code>: 
                <code className="bg-amber-100 px-1 rounded ml-1">TWILIO_ACCOUNT_SID</code>, <code className="bg-amber-100 px-1 rounded">TWILIO_AUTH_TOKEN</code>, <code className="bg-amber-100 px-1 rounded">TWILIO_PHONE_NUMBER</code>, 
                and <code className="bg-amber-100 px-1 rounded">SOS_EMERGENCY_CONTACTS</code> (comma-separated phone numbers) to dispatch real SMS to responders.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default SOSHistory;
