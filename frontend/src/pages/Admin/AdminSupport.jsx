import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Inbox, Phone, CheckCircle2, Clock, Trash2, RefreshCw, Search, Mail, MessageSquare, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import Button from '../../components/ui/Button';

const AdminSupport = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/support');
      const list = res.data?.data || [];
      setMessages(list);
      setSelectedId((prev) => {
        if (prev && list.some((item) => item._id === prev)) return prev;
        return list[0]?._id || null;
      });
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'सहायता संदेश लोड करने में विफल' : 'Failed to load support messages'));
    } finally {
      setLoading(false);
    }
  }, [isHi]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleToggleStatus = async (msg) => {
    const nextStatus = msg.status === 'resolved' ? 'open' : 'resolved';
    try {
      await api.put(`/support/${msg._id}`, { status: nextStatus });
      toast.success(
        isHi
          ? (nextStatus === 'resolved' ? 'हल किया गया चिह्नित' : 'खुला चिह्नित')
          : `Marked as ${nextStatus}`
      );
      fetchMessages();
    } catch {
      toast.error(isHi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/support/${deleteTarget._id}`);
      toast.success(isHi ? 'सहायता संदेश हटाया गया' : 'Support message deleted');
      setDeleteTarget(null);
      fetchMessages();
    } catch {
      toast.error(isHi ? 'हटाने में विफल' : 'Delete failed');
    }
  };

  const filtered = messages.filter((m) => {
    const matchStatus = statusFilter === 'all' || (m.status || 'open') === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      (m.name || '').toLowerCase().includes(q) ||
      (m.phone || '').includes(q) ||
      (m.message || '').toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const activeMessage = filtered.find((m) => m._id === selectedId) || filtered[0] || null;
  const openCount = messages.filter((m) => (m.status || 'open') !== 'resolved').length;

  return (
    <div className="w-full space-y-4">
      {/* Compact Header Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 shrink-0">
            <Inbox className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {isHi ? 'सहायता इनबॉक्स' : 'Support Inbox'}
              </h1>
              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                {isHi ? `${openCount} खुले` : `${openCount} Open`}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {isHi ? `ग्रामीण सहायता अनुरोध (कुल ${messages.length})` : `Villager help requests (${messages.length} total)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isHi ? 'नाम, फ़ोन खोजें...' : 'Search name, phone...'}
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            <option value="all">{isHi ? `सभी (${messages.length})` : `All (${messages.length})`}</option>
            <option value="open">{isHi ? `खुले (${openCount})` : `Open (${openCount})`}</option>
            <option value="resolved">{isHi ? `हल किए गए (${messages.length - openCount})` : `Resolved (${messages.length - openCount})`}</option>
          </select>
          <button
            onClick={fetchMessages}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-emerald-600 cursor-pointer"
            title={isHi ? 'इनबॉक्स ताज़ा करें' : 'Refresh inbox'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Split-View Inbox Layout */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center">
          <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
          <p className="text-xs font-medium text-slate-500">{isHi ? 'कोई सहायता संदेश नहीं मिला।' : 'No support messages found.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Ticket List */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[68vh]">
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {isHi ? `संदेश (${filtered.length})` : `Messages (${filtered.length})`}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto thin-scrollbar">
              {filtered.map((m) => {
                const isResolved = m.status === 'resolved';
                const isActive = activeMessage?._id === m._id;
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => setSelectedId(m._id)}
                    className={`w-full text-left px-3.5 py-3 transition-colors flex flex-col gap-1 ${
                      isActive
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-l-2 border-l-emerald-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isResolved ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {m.name || (isHi ? 'ग्रामीण' : 'Villager')}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(m.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                      {m.message}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Detail Reader Pane */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between min-h-[300px]">
            {activeMessage ? (
              <>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {activeMessage.name || (isHi ? 'ग्रामीण' : 'Villager')}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            activeMessage.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                          }`}
                        >
                          {activeMessage.status === 'resolved' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {activeMessage.status === 'resolved' ? (isHi ? 'हल किया गया' : 'Resolved') : (isHi ? 'खुला' : 'Open')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {isHi ? 'प्राप्त:' : 'Received on'} {new Date(activeMessage.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {activeMessage.phone && (
                        <a
                          href={`tel:${activeMessage.phone}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" /> {activeMessage.phone}
                        </a>
                      )}
                      {activeMessage.email && (
                        <a
                          href={`mailto:${activeMessage.email}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" /> {isHi ? 'ईमेल' : 'Email'}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      {isHi ? 'संदेश' : 'Message'}
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {activeMessage.message}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={activeMessage.status === 'resolved' ? 'outline' : 'save'}
                    onClick={() => handleToggleStatus(activeMessage)}
                  >
                    {activeMessage.status === 'resolved'
                      ? (isHi ? 'टिकट फिर से खोलें' : 'Reopen Ticket')
                      : (isHi ? 'हल किया गया चिह्नित करें' : 'Mark as Resolved')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="delete"
                    onClick={() => setDeleteTarget(activeMessage)}
                    className="flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {isHi ? 'हटाएं' : 'Delete'}
                  </Button>
                </div>
              </>
            ) : (
              <div className="m-auto text-xs text-slate-400">{isHi ? 'विवरण देखने के लिए एक संदेश चुनें' : 'Select a message to view details'}</div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setDeleteTarget(null)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 relative z-10">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isHi ? 'सहायता संदेश हटाएं' : 'Delete Support Message'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {isHi
                    ? `क्या आप "${deleteTarget.name}" का संदेश स्थायी रूप से हटाना चाहते हैं?`
                    : `Permanently delete message from "${deleteTarget.name}"?`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button variant="cancel" size="sm" onClick={() => setDeleteTarget(null)}>
                {isHi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button variant="delete" size="sm" onClick={handleDeleteConfirm}>
                {isHi ? 'हटाएं' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSupport;
