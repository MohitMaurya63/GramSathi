import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Landmark, Building2, Users, MessageSquareWarning, Megaphone, CheckCircle2,
  Clock, AlertCircle, Search, MapPin, RefreshCw, UserPlus, Send, Trash2, ExternalLink,
  BarChart3, LayoutDashboard, FileSpreadsheet, Hammer, ClipboardList, IndianRupee
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PaginationBar from '../../components/common/PaginationBar';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const STATUS_BADGE = {
  Submitted: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
};

const ROLE_LABEL = {
  block_admin: { label: 'Block Officer (BDO)', labelHi: 'ब्लॉक अधिकारी (BDO)', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  panchayat_admin: { label: 'Gram Pradhan', labelHi: 'ग्राम प्रधान', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  sachiv: { label: 'Gram Sachiv', labelHi: 'ग्राम सचिव', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  ward_member: { label: 'Ward Member', labelHi: 'वार्ड सदस्य', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  lekhpal: { label: 'Lekhpal', labelHi: 'लेखपाल', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

const DistrictPanel = ({ standalone = false }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const statusLabel = (s) => {
    if (!isHi) return s;
    if (s === 'Submitted') return 'लंबित';
    if (s === 'In Progress') return 'प्रगति पर';
    if (s === 'Resolved') return 'निस्तारित';
    return s;
  };
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [officer, setOfficer] = useState(null);
  const [needsAssignment, setNeedsAssignment] = useState(false);
  const [stats, setStats] = useState({ total: 0, submitted: 0, inProgress: 0, resolved: 0, panchayatCount: 0, officerCount: 0 });
  const [panchayats, setPanchayats] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);

  // Filters
  const [villageFilter, setVillageFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [escalatedOnly, setEscalatedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [remarks, setRemarks] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [works, setWorks] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [cscApps, setCscApps] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [updatingWorkId, setUpdatingWorkId] = useState(null);
  const [newWorkTitle, setNewWorkTitle] = useState('');
  const [newWorkVillage, setNewWorkVillage] = useState('');
  const [newWorkBudget, setNewWorkBudget] = useState('');
  const [newWorkCategory] = useState('Road / Kharanja');
  const [savingNewWork, setSavingNewWork] = useState(false);
  const [fundEntries, setFundEntries] = useState([]);
  const [fundSummary, setFundSummary] = useState({ totalGrants: 0, totalSpent: 0, balance: 0 });
  const [grantForm, setGrantForm] = useState({
    village: '',
    block: '',
    schemeSource: '15th Finance Commission',
    title: '',
    amount: '',
    referenceNo: '',
  });
  const [savingGrant, setSavingGrant] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });

  // Assign Officer Form
  const [assignEmail, setAssignEmail] = useState('');
  const [assignRole, setAssignRole] = useState('panchayat_admin');
  const [assignVillage, setAssignVillage] = useState('');
  const [assignWard, setAssignWard] = useState('Ward 1');
  const [assigning, setAssigning] = useState(false);

  // Notice Form
  const defaultExpiry = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  };
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeVillage, setNoticeVillage] = useState('');
  const [noticeType, setNoticeType] = useState('notice');
  const [noticeExpiry, setNoticeExpiry] = useState(defaultExpiry);
  const [publishing, setPublishing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '25');
      if (villageFilter !== 'all') params.set('village', villageFilter);
      if (escalatedOnly) params.set('escalated', 'true');
      else if (statusFilter !== 'all') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const [res, cscRes] = await Promise.all([
        api.get(`/complaints/district-overview?${params.toString()}`),
        api.get('/complaints/csc-applications').catch(() => ({ data: { data: [] } })),
      ]);
      const distName = res.data?.officer?.district || '';
      const [fundRes, insRes] = await Promise.all([
        api.get(`/complaints/funds${distName ? `?district=${encodeURIComponent(distName)}` : ''}`).catch(() => ({ data: { data: [], summary: {} } })),
        api.get(`/complaints/inspections${distName ? `?district=${encodeURIComponent(distName)}` : ''}`).catch(() => ({ data: { data: [] } })),
      ]);
      setFundEntries(fundRes.data?.data || []);
      setFundSummary(fundRes.data?.summary || { totalGrants: 0, totalSpent: 0, balance: 0 });
      setInspections(insRes.data?.data || []);
      setOfficer(res.data?.officer || null);
      setNeedsAssignment(Boolean(res.data?.needsAssignment));
      setStats(res.data?.stats || {});
      setPanchayats(res.data?.panchayats || []);
      setBlocks(res.data?.blocks || []);
      setOfficers(res.data?.officers || []);
      setWorks(res.data?.works || []);
      setCscApps(cscRes.data?.data || []);
      const list = res.data?.data || [];
      setComplaints(list);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: list.length });
      setNotices(res.data?.notices || []);
      const r = {};
      list.forEach((c) => { r[c._id] = c.officerRemark || ''; });
      setRemarks(r);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'ज़िला पैनल लोड नहीं हो सका' : 'Failed to load District Panel'));
    } finally {
      setLoading(false);
    }
  }, [villageFilter, statusFilter, escalatedOnly, searchQuery, page]);

  useEffect(() => {
    document.title = isHi ? 'ज़िला पंचायत मॉनिटर | ग्राम साथी' : 'District Panchayat Monitor | GramSathi';
    const t = setTimeout(() => { loadData(); }, 0);
    return () => clearTimeout(t);
  }, [loadData, isHi]);

  const handleStatusUpdate = async (id, nextStatus) => {
    try {
      setUpdatingId(id);
      await api.put(`/complaints/${id}/status`, { status: nextStatus, officerRemark: remarks[id] || '' });
      toast.success(isHi ? `स्थिति "${statusLabel(nextStatus)}" अपडेट हुई` : `Updated to ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'अपडेट विफल रहा' : 'Update failed'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignOfficer = async (e) => {
    e.preventDefault();
    if (!assignEmail.trim() || !assignVillage.trim()) {
      toast.error(isHi ? 'ईमेल और ग्राम पंचायत का नाम आवश्यक है' : 'Email and Gram Panchayat name are required');
      return;
    }
    try {
      setAssigning(true);
      await api.post('/complaints/assign-member', {
        email: assignEmail.trim(),
        role: assignRole,
        village: assignVillage.trim(),
        wardNumber: assignRole === 'ward_member' ? assignWard : '',
      });
      toast.success(isHi ? 'अधिकारी सफलतापूर्वक नियुक्त किया गया' : 'Officer assigned successfully');
      setAssignEmail('');
      setAssignVillage('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'नियुक्ति विफल रही' : 'Assignment failed'));
    } finally {
      setAssigning(false);
    }
  };

  const handleUpdateWorkProgress = async (work, nextProgress) => {
    const pct = Math.max(0, Math.min(100, Number(nextProgress)));
    const nextStatus = pct >= 100 ? 'Completed' : pct > 0 ? 'Ongoing' : 'Planned';
    try {
      setUpdatingWorkId(work._id);
      await api.put(`/complaints/works/${work._id}`, { progress: pct, status: nextStatus });
      toast.success(isHi ? `प्रगति ${pct}% अपडेट हुई` : `Work updated to ${pct}%`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'अपडेट विफल' : 'Update failed'));
    } finally {
      setUpdatingWorkId(null);
    }
  };

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim() || !noticeExpiry) return;
    try {
      setPublishing(true);
      await api.post('/complaints/notices', {
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        type: noticeType,
        village: noticeVillage.trim(),
        district: officer?.district || '',
        state: officer?.state || '',
        expiryDate: noticeExpiry,
      });
      toast.success(noticeType === 'show_cause' ? (isHi ? 'कारण बताओ नोटिस जारी हुआ!' : 'Show-Cause Warning issued!') : (isHi ? 'ज़िला सूचना प्रकाशित हुई!' : 'District notice published!'));
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeVillage('');
      setNoticeType('notice');
      setNoticeExpiry(defaultExpiry());
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रकाशन विफल रहा' : 'Publish failed'));
    } finally {
      setPublishing(false);
    }
  };

  const scopeLabel = officer?.role === 'district_admin'
    ? [officer.district, officer.state].filter(Boolean).join(', ') || (isHi ? 'ज़िला असाइन नहीं' : 'Unassigned District')
    : (isHi ? 'सभी ज़िले (एडमिन व्यू)' : 'All Districts (Admin View)');

  const navItems = [
    { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'panchayats', label: isHi ? 'ग्राम पंचायतें' : 'Panchayats', count: stats.panchayatCount || 0, icon: Building2 },
    { id: 'complaints', label: isHi ? 'शिकायत निगरानी' : 'Complaints', count: stats.total || 0, icon: MessageSquareWarning },
    { id: 'works', label: isHi ? 'विकास कार्य व बजट' : 'Vikas Karya', count: works.length, icon: Hammer },
    { id: 'schemes', label: isHi ? 'योजना / CSC' : 'Schemes / CSC', count: cscApps.length, icon: ClipboardList },
    { id: 'funds', label: isHi ? 'अनुदान आवंटन' : 'Grant Release', count: fundEntries.length, icon: IndianRupee },
    { id: 'inspections', label: isHi ? 'BDO निरीक्षण' : 'Inspections', count: inspections.length, icon: CheckCircle2 },
    { id: 'officers', label: isHi ? 'अधिकारी टीम' : 'Officers', count: stats.officerCount || 0, icon: Users },
    { id: 'notices', label: isHi ? 'ज़िला सूचनाएं' : 'Notices', count: notices.length, icon: Megaphone },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
  ];

  const mainBody = (
    <div className="w-full space-y-2.5">
      {/* Inline Header only when embedded in AdminLayout */}
      {!standalone && (
        <div className="bg-card rounded-xl border border-border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-600 shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-foreground leading-tight">
                {isHi ? 'ज़िला स्तरीय पंचायत पैनल' : 'District Level Panchayat Panel'}
              </h1>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <MapPin className="w-3 h-3 text-sky-500" />
                {scopeLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex bg-secondary p-0.5 rounded-lg border border-border">
              {navItems.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === t.id ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t.label}{t.count !== null && t.count !== undefined ? ` (${t.count})` : ''}
                </button>
              ))}
            </div>
            <button onClick={loadData} className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:text-emerald-600 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      )}

      {needsAssignment && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{isHi ? 'आपके ज़िला अधिकारी खाते में अभी ज़िला सेट नहीं है। सुपर एडमिन से संपर्क करें।' : 'Your District Officer account has no District assigned yet. Ask Super Admin to set your District.'}</span>
        </div>
      )}

      {/* KPI Row (shown on operational tabs; Dashboard/Analytics render their own rich KPIs) */}
      {activeTab !== 'dashboard' && activeTab !== 'analytics' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: isHi ? 'सक्रिय पंचायतें' : 'Active Panchayats', value: stats.panchayatCount || 0, icon: Building2, tone: 'bg-sky-500/10 text-sky-600', onClick: () => setActiveTab('panchayats') },
          { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: stats.total || 0, icon: MessageSquareWarning, tone: 'bg-secondary text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
          { label: isHi ? 'लंबित' : 'Pending', value: stats.submitted || 0, icon: AlertCircle, tone: 'bg-amber-500/10 text-amber-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
          { label: isHi ? 'एस्केलेटेड (>7d)' : 'Escalated (>7d)', value: stats.escalated || 0, icon: AlertCircle, tone: 'bg-rose-500/10 text-rose-600', onClick: () => setActiveTab('complaints') },
          { label: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress || 0, icon: Clock, tone: 'bg-indigo-500/10 text-indigo-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('In Progress'); } },
          { label: isHi ? 'निस्तारित' : 'Resolved', value: stats.resolved || 0, icon: CheckCircle2, tone: 'bg-emerald-500/10 text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" onClick={k.onClick} className="bg-card p-2.5 rounded-xl border border-border flex items-center gap-2.5 shadow-xs cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${k.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{k.label}</p>
                <p className="text-lg font-black text-foreground leading-tight">{k.value}</p>
              </div>
            </button>
          );
        })}
        </div>
      )}

      {/* TAB 1: GRAM PANCHAYATS TABLE + BLOCK RANKING */}
      {activeTab === 'panchayats' && (
        <div className="space-y-3">
          {blocks.length > 0 && (
            <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {isHi ? 'ब्लॉक-वार (BDO) प्रदर्शन सारांश' : 'Block-Wise Performance Summary'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {blocks.map((b) => {
                  const pct = b.total > 0 ? Math.round(((b.resolved || 0) / b.total) * 100) : 0;
                  return (
                    <div key={b._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground truncate">{b._id || (isHi ? 'सामान्य ब्लॉक' : 'General Block')}</span>
                        <span className="text-emerald-600">{pct}%</span>
                      </div>
                      <div className="text-[10px] text-muted-foreground">{b.resolved || 0}/{b.total || 0} {isHi ? 'हल' : 'resolved'} · {b.submitted || 0} {isHi ? 'लंबित' : 'pending'}</div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">{isHi ? 'आपके ज़िले की ग्राम पंचायतें' : 'Gram Panchayats in Your District'}</h2>
            <p className="text-[11px] text-slate-500">{isHi ? 'शिकायतें देखने के लिए किसी भी ग्राम पंचायत पर क्लिक करें' : 'Click any Gram Panchayat to inspect its complaints'}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                <tr className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">{isHi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</th>
                  <th className="py-2.5 px-4 text-center">{isHi ? 'कुल' : 'Total'}</th>
                  <th className="py-2.5 px-4 text-center">{isHi ? 'लंबित' : 'Pending'}</th>
                  <th className="py-2.5 px-4 text-center">{isHi ? 'प्रगति पर' : 'In Progress'}</th>
                  <th className="py-2.5 px-4 text-center">{isHi ? 'निस्तारित' : 'Resolved'}</th>
                  <th className="py-2.5 px-4 text-right">{isHi ? 'कार्रवाई' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {panchayats.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">{isHi ? 'इस ज़िले में अभी तक कोई ग्राम पंचायत शिकायत गतिविधि नहीं है।' : 'No Gram Panchayat complaint activity in this district yet.'}</td>
                  </tr>
                ) : (
                  panchayats.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">{p._id || (isHi ? 'अनाम' : 'Unnamed')}</td>
                      <td className="py-2.5 px-4 text-center font-bold">{p.total}</td>
                      <td className="py-2.5 px-4 text-center text-amber-600 font-semibold">{p.submitted}</td>
                      <td className="py-2.5 px-4 text-center text-sky-600 font-semibold">{p.inProgress}</td>
                      <td className="py-2.5 px-4 text-center text-emerald-600 font-semibold">{p.resolved}</td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => { setVillageFilter(p._id); setActiveTab('complaints'); }}
                            className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            {isHi ? 'शिकायतें देखें' : 'View Issues'}
                          </button>
                          <button
                            onClick={() => {
                              setNoticeType('show_cause');
                              setNoticeVillage(p._id || '');
                              setNoticeTitle(isHi ? `कारण बताओ नोटिस — ${p._id}` : `Show-Cause Notice — ${p._id}`);
                              setNoticeContent(isHi ? `${p._id} पंचायत में लंबित शिकायतों/कार्यों के शीघ्र निस्तारण हेतु 3 दिनों में स्पष्टीकरण प्रस्तुत करें।` : `Explain pending complaints/works in ${p._id} Gram Panchayat and submit compliance within 3 days.`);
                              setActiveTab('notices');
                            }}
                            className="px-2 py-1 text-[11px] font-semibold rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            {isHi ? 'चेतावनी' : 'Show-Cause'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: DISTRICT COMPLAINTS */}
      {activeTab === 'complaints' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isHi ? 'टिकट ID, गाँव या समस्या खोजें...' : 'Search Ticket ID, village, or issue...'}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <select
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">{isHi ? 'सभी पंचायतें' : 'All Panchayats'}</option>
              {panchayats.map((p) => <option key={p._id} value={p._id}>{p._id}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setEscalatedOnly(false); }}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">{isHi ? 'सभी स्थिति' : 'All Statuses'}</option>
              <option value="Submitted">{isHi ? 'लंबित' : 'Submitted'}</option>
              <option value="In Progress">{isHi ? 'प्रगति पर' : 'In Progress'}</option>
              <option value="Resolved">{isHi ? 'निस्तारित' : 'Resolved'}</option>
            </select>
            <button
              type="button"
              onClick={() => setEscalatedOnly((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                escalatedOnly
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white dark:bg-slate-900 text-rose-600 border-rose-200 dark:border-rose-800 hover:bg-rose-50'
              }`}
            >
              {isHi ? `अतिदेय 7d+ (${stats.escalated || 0})` : `Overdue 7d+ (${stats.escalated || 0})`}
            </button>
          </div>

          {complaints.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
              {isHi ? 'चयनित फ़िल्टर के लिए कोई शिकायत नहीं मिली।' : 'No complaints found for the selected filter.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {complaints.map((c) => (
                <div key={c._id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{c.ticketId}</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{c.category}</span>
                        {c.wardNumber && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-50 text-violet-700">{c.wardNumber}</span>}
                        {c.isEscalated && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">{isHi ? 'एस्केलेटेड (>7 दिन)' : 'Escalated (>7d)'}</span>}
                        {c.escalationLevel > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            {c.escalationLevel >= 2 ? 'SLA: District' : 'SLA: Block'}
                          </span>
                        )}
                        {c.reopenCount > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            Reopened ×{c.reopenCount}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${STATUS_BADGE[c.status] || STATUS_BADGE.Submitted}`}>{statusLabel(c.status)}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {c.village}{c.district ? `, ${c.district}` : ''} • {new Date(c.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    {c.gps?.lat && c.gps?.lng && (
                      <a href={`https://www.google.com/maps?q=${c.gps.lat},${c.gps.lng}`} target="_blank" rel="noopener noreferrer" className="text-[10px] font-semibold text-sky-600 inline-flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> {isHi ? 'मैप' : 'Map'}
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">{c.description}</p>
                  {c.wardVerification?.verified && (
                    <div className="text-[11px] bg-violet-50 dark:bg-violet-950/30 text-violet-800 dark:text-violet-300 px-2.5 py-1.5 rounded-lg border border-violet-200/60">
                      <strong>{isHi ? `वार्ड सत्यापन (${c.wardVerification.verifiedByName}):` : `Ward Verification (${c.wardVerification.verifiedByName}):`}</strong> {c.wardVerification.remark}
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={remarks[c._id] ?? ''}
                      onChange={(e) => setRemarks((prev) => ({ ...prev, [c._id]: e.target.value }))}
                      placeholder={isHi ? 'ज़िला अधिकारी टिप्पणी / निर्देश...' : 'District Officer remark / directive...'}
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <div className="flex gap-1.5 shrink-0">
                      {['Submitted', 'In Progress', 'Resolved'].map((st) => (
                        <button
                          key={st}
                          disabled={updatingId === c._id}
                          onClick={() => handleStatusUpdate(c._id, st)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                            c.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {statusLabel(st)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              <PaginationBar
                page={pagination.page || page}
                totalPages={pagination.totalPages || 1}
                total={pagination.total ?? complaints.length}
                onPageChange={(next) => setPage(next)}
                isHi={isHi}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DISTRICT OFFICERS & PANCHAYAT TEAM */}
      {activeTab === 'officers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={handleAssignOfficer} className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 h-fit">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-emerald-600" />
              {isHi ? 'पंचायत अधिकारी नियुक्त करें' : 'Assign Panchayat Officer'}
            </h2>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{isHi ? 'पंजीकृत उपयोगकर्ता ईमेल' : 'Registered User Email'}</label>
              <input type="email" value={assignEmail} onChange={(e) => setAssignEmail(e.target.value)} placeholder="user@example.com" className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{isHi ? 'भूमिका (रोल)' : 'Role'}</label>
                <select value={assignRole} onChange={(e) => setAssignRole(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="block_admin">{isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)'}</option>
                  <option value="panchayat_admin">{isHi ? 'ग्राम प्रधान' : 'Gram Pradhan'}</option>
                  <option value="sachiv">{isHi ? 'ग्राम सचिव' : 'Gram Sachiv'}</option>
                  <option value="ward_member">{isHi ? 'वार्ड सदस्य' : 'Ward Member'}</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{isHi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</label>
                <input type="text" value={assignVillage} onChange={(e) => setAssignVillage(e.target.value)} placeholder={isHi ? 'गाँव का नाम' : 'Village name'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" required />
              </div>
            </div>
            {assignRole === 'ward_member' && (
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{isHi ? 'वार्ड नंबर' : 'Ward Number'}</label>
                <select value={assignWard} onChange={(e) => setAssignWard(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {['Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5'].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
            )}
            <button type="submit" disabled={assigning} className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
              {assigning ? (isHi ? 'नियुक्त हो रहा है...' : 'Assigning...') : (isHi ? 'भूमिका सौंपें' : 'Assign Role')}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isHi ? `नियुक्त अधिकारी और वार्ड सदस्य (${officers.length})` : `Assigned Officers & Ward Members (${officers.length})`}
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {officers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">{isHi ? 'इस ज़िले में अभी कोई पंचायत अधिकारी नियुक्त नहीं है।' : 'No Panchayat officers assigned in this district yet.'}</div>
              ) : (
                officers.map((o) => {
                  const meta = ROLE_LABEL[o.role] || { label: o.role, labelHi: o.role, cls: 'bg-slate-100 text-slate-700 border-slate-200' };
                  return (
                    <div key={o._id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{o.name || o.email}</p>
                        <p className="text-[11px] text-slate-500">{o.email} • {o.village || (isHi ? 'असाइन नहीं' : 'Unassigned')}{o.wardNumber ? ` (${o.wardNumber})` : ''}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${meta.cls}`}>{isHi ? meta.labelHi : meta.label}</span>
                        <button
                          type="button"
                          onClick={() => setConfirmState({
                            open: true,
                            title: isHi ? 'अधिकारी हटाएं?' : 'Revoke Officer Role?',
                            message: isHi ? `${o.name || o.email} की भूमिका हटाकर सामान्य नागरिक कर दिया जाएगा।` : `Unassign ${o.name || o.email} back to regular citizen role?`,
                            onConfirm: async () => {
                              try {
                                await api.put(`/complaints/revoke-member/${o._id}`);
                                toast.success(isHi ? 'अधिकारी भूमिका हटाई गई' : 'Officer role unassigned');
                                loadData();
                              } catch (err) {
                                toast.error(err.response?.data?.message || 'Failed to revoke');
                              }
                            },
                          })}
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          {isHi ? 'हटाएं' : 'Revoke'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3B: DISTRICT VIKAS KARYA & BUDGET */}
      {activeTab === 'works' && (() => {
        const totalBudget = works.reduce((acc, w) => acc + (Number(w.budget) || 0), 0);
        const completedCount = works.filter((w) => w.status === 'Completed' || Number(w.progress) >= 100).length;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल विकास कार्य' : 'Total Works'}</div>
                <div className="text-lg font-black text-foreground">{works.length}</div>
              </div>
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'स्वीकृत बजट' : 'Sanctioned Budget'}</div>
                <div className="text-lg font-black text-emerald-600">₹{totalBudget.toLocaleString('en-IN')}</div>
              </div>
              <div className="bg-card rounded-xl border border-border p-3 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'पूर्ण कार्य' : 'Completed'}</div>
                <div className="text-lg font-black text-sky-600">{completedCount} / {works.length}</div>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newWorkTitle.trim() || !newWorkVillage.trim()) {
                  toast.error(isHi ? 'कार्य का नाम और ग्राम पंचायत आवश्यक है' : 'Work title and Gram Panchayat are required');
                  return;
                }
                try {
                  setSavingNewWork(true);
                  await api.post('/complaints/works', {
                    title: newWorkTitle.trim(),
                    village: newWorkVillage.trim(),
                    category: newWorkCategory,
                    budget: Number(newWorkBudget) || 0,
                    district: officer?.district || '',
                    state: officer?.state || '',
                    progress: 0,
                    status: 'Planned',
                  });
                  toast.success(isHi ? 'ज़िला विकास कार्य स्वीकृत!' : 'District work sanctioned!');
                  setNewWorkTitle('');
                  setNewWorkVillage('');
                  setNewWorkBudget('');
                  loadData();
                } catch (err) {
                  toast.error(err.response?.data?.message || (isHi ? 'स्वीकृति विफल' : 'Failed to sanction work'));
                } finally {
                  setSavingNewWork(false);
                }
              }}
              className="bg-card rounded-xl border border-border p-3 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center"
            >
              <input type="text" value={newWorkTitle} onChange={(e) => setNewWorkTitle(e.target.value)} placeholder={isHi ? '+ नया ज़िला कार्य स्वीकृत करें' : '+ Sanction new district work title'} className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
              <input type="text" value={newWorkVillage} onChange={(e) => setNewWorkVillage(e.target.value)} placeholder={isHi ? 'ग्राम पंचायत' : 'Gram Panchayat'} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
              <input type="number" min="0" value={newWorkBudget} onChange={(e) => setNewWorkBudget(e.target.value)} placeholder={isHi ? 'बजट (₹)' : 'Budget (₹)'} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
              <button type="submit" disabled={savingNewWork} className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                {savingNewWork ? '...' : (isHi ? 'स्वीकृत करें' : 'Sanction Work')}
              </button>
            </form>

            {works.length === 0 ? (
              <div className="bg-card rounded-xl border border-border p-8 text-center text-xs text-muted-foreground">
                {isHi ? 'ज़िले में अभी कोई विकास कार्य दर्ज नहीं है।' : 'No development works logged in this district yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {works.map((w) => {
                  const gallery = Array.from(new Set([...(Array.isArray(w.photos) ? w.photos : []), ...(w.imageUrl ? [w.imageUrl] : [])].filter(Boolean)));
                  return (
                    <div key={w._id} className="bg-card rounded-xl border border-border p-3.5 space-y-2 shadow-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-bold text-foreground">{w.title}</h3>
                          <p className="text-[11px] text-muted-foreground">
                            {w.village}{w.wardNumber ? ` (${w.wardNumber})` : ''} · {w.category} · <strong className="text-emerald-600">₹{Number(w.budget || 0).toLocaleString('en-IN')}</strong>
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                          {w.progress || 0}% ({w.status})
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 transition-all" style={{ width: `${w.progress || 0}%` }} />
                      </div>
                      {gallery.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          {gallery.map((imgUrl, idx) => (
                            <a key={imgUrl + idx} href={imgUrl} target="_blank" rel="noreferrer" className="shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-border">
                              <img src={imgUrl} alt={`${w.title} ${idx + 1}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {[25, 50, 75, 100].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            disabled={updatingWorkId === w._id}
                            onClick={() => handleUpdateWorkProgress(w, pct)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                              Number(w.progress) === pct
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-background text-foreground border-border hover:border-emerald-500'
                            }`}
                          >
                            {pct === 100 ? (isHi ? '100% पूर्ण' : '100% Done') : `${pct}%`}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 3C: DISTRICT SCHEMES / CSC APPLICATIONS */}
      {activeTab === 'schemes' && (
        <div className="bg-card rounded-xl border border-border p-3.5 space-y-2.5 shadow-xs">
          <div className="text-xs font-extrabold uppercase text-foreground border-b border-border/60 pb-2">
            {isHi ? `ज़िला योजना / CSC आवेदन (${cscApps.length})` : `District Schemes & CSC Applications (${cscApps.length})`}
          </div>
          {cscApps.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई आवेदन दर्ज नहीं है।' : 'No CSC / scheme applications logged in this district yet.'}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cscApps.map((app) => (
                <div key={app._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{app.schemeOrCrop}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{app.citizenName} · {app.village || app.block || '—'}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">{app.status}</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-border/50">
                    {['In Review', 'Approved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={app.status === st}
                        onClick={async () => {
                          try {
                            await api.put(`/complaints/csc-applications/${app._id}`, { status: st });
                            toast.success(`Application ${st}`);
                            loadData();
                          } catch {
                            toast.error(isHi ? 'अपडेट विफल' : 'Update failed');
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          app.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-background text-foreground border-border'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <PaginationBar
                page={pagination.page || page}
                totalPages={pagination.totalPages || 1}
                total={pagination.total ?? complaints.length}
                onPageChange={(next) => setPage(next)}
                isHi={isHi}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB: BDO FIELD INSPECTIONS */}
      {activeTab === 'inspections' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isHi ? `ब्लॉक अधिकारियों की निरीक्षण रिपोर्ट (${inspections.length})` : `BDO Field Inspection Reports (${inspections.length})`}
          </h2>
          {inspections.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">{isHi ? 'अभी कोई निरीक्षण रिपोर्ट दर्ज नहीं है।' : 'No field inspection reports logged in this district yet.'}</div>
          ) : (
            <div className="space-y-2">
              {inspections.map((ins) => (
                <div key={ins._id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white">{ins.village}</span>
                      {ins.block && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{ins.block}</span>}
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">{ins.inspectionType}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${ins.rating === 'Satisfactory' ? 'bg-emerald-50 text-emerald-700' : ins.rating === 'Critical' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{ins.rating}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{new Date(ins.visitDate).toLocaleDateString('en-IN')} · {ins.inspectedByName || 'BDO'}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{ins.findings}</p>
                  {ins.photo && (
                    <a href={ins.photo} target="_blank" rel="noreferrer" className="inline-block">
                      <img src={ins.photo} alt="Inspection" className="w-24 h-16 object-cover rounded-lg border border-slate-200" />
                    </a>
                  )}
                  {ins.actionRequired && <p className="text-[11px] text-amber-700 font-semibold">Action: {ins.actionRequired}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: GRANT RELEASE */}
      {activeTab === 'funds' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">{isHi ? 'कुल आवंटित अनुदान' : 'Total Grants Released'}</div>
              <div className="text-lg font-black text-emerald-600">₹{(fundSummary.totalGrants || 0).toLocaleString('en-IN')}</div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">{isHi ? 'पंचायतों द्वारा व्यय' : 'Expenditure Reported'}</div>
              <div className="text-lg font-black text-rose-600">₹{(fundSummary.totalSpent || 0).toLocaleString('en-IN')}</div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">{isHi ? 'अवशेष राशि' : 'Unspent Balance'}</div>
              <div className="text-lg font-black text-sky-600">₹{(fundSummary.balance || 0).toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!grantForm.title.trim() || !(Number(grantForm.amount) > 0)) {
                  return toast.error(isHi ? 'शीर्षक और राशि आवश्यक है' : 'Title and valid amount required');
                }
                try {
                  setSavingGrant(true);
                  await api.post('/complaints/funds', {
                    entryType: 'grant_received',
                    title: grantForm.title,
                    schemeSource: grantForm.schemeSource,
                    amount: Number(grantForm.amount),
                    referenceNo: grantForm.referenceNo,
                    village: grantForm.village,
                    block: grantForm.block,
                    district: officer?.district || '',
                    state: officer?.state || '',
                  });
                  toast.success(isHi ? 'अनुदान राशि जारी की गई' : 'Grant released successfully');
                  setGrantForm({ village: '', block: '', schemeSource: '15th Finance Commission', title: '', amount: '', referenceNo: '' });
                  loadData();
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Failed to release grant');
                } finally {
                  setSavingGrant(false);
                }
              }}
              className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 h-fit"
            >
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-emerald-600" /> {isHi ? 'पंचायत / ब्लॉक को अनुदान जारी करें' : 'Release Grant to Panchayat / Block'}
              </h2>
              <input type="text" required value={grantForm.title} onChange={(e) => setGrantForm((p) => ({ ...p, title: e.target.value }))} placeholder={isHi ? 'किस्त / कार्य शीर्षक' : 'Grant Installment / Purpose'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" list="dist-panchayats-datalist" value={grantForm.village} onChange={(e) => setGrantForm((p) => ({ ...p, village: e.target.value }))} placeholder={isHi ? 'ग्राम पंचायत' : 'Gram Panchayat'} className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <datalist id="dist-panchayats-datalist">
                  {panchayats.map((p) => <option key={p._id} value={p._id} />)}
                </datalist>
                <input type="text" value={grantForm.block} onChange={(e) => setGrantForm((p) => ({ ...p, block: e.target.value }))} placeholder={isHi ? 'ब्लॉक' : 'Block'} className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={grantForm.schemeSource} onChange={(e) => setGrantForm((p) => ({ ...p, schemeSource: e.target.value }))} className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="15th Finance Commission">15th Finance Commission</option>
                  <option value="State Finance Commission">State Finance Commission</option>
                  <option value="MGNREGA">MGNREGA</option>
                  <option value="Swachh Bharat Mission">Swachh Bharat Mission</option>
                  <option value="DM Discretionary Fund">DM Discretionary Fund</option>
                </select>
                <input type="number" required min={1} value={grantForm.amount} onChange={(e) => setGrantForm((p) => ({ ...p, amount: e.target.value }))} placeholder={isHi ? 'राशि (₹)' : 'Amount (₹)'} className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <input type="text" value={grantForm.referenceNo} onChange={(e) => setGrantForm((p) => ({ ...p, referenceNo: e.target.value }))} placeholder={isHi ? 'स्वीकृति / पत्र संख्या' : 'Sanction / Order No.'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
              <button type="submit" disabled={savingGrant} className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                {savingGrant ? (isHi ? 'जारी हो रहा है...' : 'Releasing...') : (isHi ? 'अनुदान जारी करें' : 'Release Grant')}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-2">
              {fundEntries.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
                  {isHi ? 'अभी कोई अनुदान प्रविष्टि नहीं है।' : 'No fund ledger entries recorded in this district yet.'}
                </div>
              ) : (
                fundEntries.map((f) => (
                  <div key={f._id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${f.entryType === 'grant_received' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-700'}`}>
                          {f.entryType === 'grant_received' ? 'Grant' : 'Spent'}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{f.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {[f.village, f.block, f.schemeSource, f.referenceNo].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className={`text-sm font-black shrink-0 ${f.entryType === 'grant_received' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {f.entryType === 'grant_received' ? '+' : '-'}₹{(Number(f.amount) || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DISTRICT NOTICES */}
      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={handlePublishNotice} className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 h-fit">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-emerald-600" /> {isHi ? 'ज़िला सूचना / कारण बताओ नोटिस' : 'Publish District Notice / Show-Cause'}
            </h2>
            <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold">
              <option value="notice">{isHi ? 'सामान्य ज़िला सूचना (Notice)' : 'Standard District Notice'}</option>
              <option value="show_cause">{isHi ? 'कारण बताओ चेतावनी (Show-Cause Warning)' : 'Show-Cause Warning (Slow Panchayat)'}</option>
            </select>
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder={isHi ? 'सूचना का शीर्षक' : 'Notice title'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" required />
            <textarea rows={3} value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} placeholder={isHi ? 'आधिकारिक ज़िला निर्देश...' : 'Official district directive...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 resize-none" required />
            <input type="text" value={noticeVillage} onChange={(e) => setNoticeVillage(e.target.value)} placeholder={isHi ? 'विशिष्ट गाँव (पूरे ज़िले के लिए खाली छोड़ें)' : 'Specific village (leave empty for whole district)'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">{isHi ? 'समाप्ति तिथि *' : 'Expiry Date *'}</label>
              <input type="date" value={noticeExpiry} min={new Date().toISOString().split('T')[0]} onChange={(e) => setNoticeExpiry(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" required />
            </div>
            <button type="submit" disabled={publishing} className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
              <Send className="w-3.5 h-3.5" /> {publishing ? (isHi ? 'प्रकाशित हो रहा है...' : 'Publishing...') : (isHi ? 'सूचना प्रकाशित करें' : 'Publish Notice')}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2">
            {notices.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
                {isHi ? 'अभी कोई ज़िला सूचना प्रकाशित नहीं हुई है।' : 'No district notices published yet.'}
              </div>
            ) : (
              notices.map((n) => (
                <div key={n._id} className={`rounded-xl border p-3.5 flex items-start justify-between gap-2 ${n.type === 'show_cause' ? 'bg-rose-500/5 border-rose-500/40' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {n.type === 'show_cause' && <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white uppercase">Show-Cause</span>}
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</h3>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{n.content}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{n.village || (isHi ? `पूरा ${n.district || 'ज़िला'}` : `All of ${n.district || 'District'}`)}</p>
                  </div>
                  <button onClick={() => setConfirmState({
                    open: true,
                    title: isHi ? 'सूचना हटाएं?' : 'Delete Notice?',
                    message: isHi ? `क्या आप "${n.title}" को स्थायी रूप से हटाना चाहते हैं?` : `Permanently delete "${n.title}"?`,
                    onConfirm: async () => {
                      await api.delete(`/complaints/notices/${n._id}`);
                      toast.success(isHi ? 'सूचना हटाई गई' : 'Notice deleted');
                      loadData();
                    },
                  })} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        return (
          <RoleDashboardView
            title={isHi ? 'ज़िला पंचायत डैशबोर्ड' : 'District Panchayat Dashboard'}
            subtitle={scopeLabel}
            completionPct={resRate}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
              { label: isHi ? 'ग्राम पंचायतें' : 'Gram Panchayats', value: stats.panchayatCount || panchayats.length, tone: 'text-sky-600', hint: `${stats.officerCount || officers.length} ${isHi ? 'अधिकारी' : 'officers'}`, onClick: () => setActiveTab('panchayats') },
            ]}
            recentTitle={isHi ? 'ताज़ा ज़िला शिकायतें' : 'Recent District Complaints'}
            recentItems={complaints.slice(0, 5).map((c) => ({
              id: c._id,
              title: `${c.ticketId || c._id} — ${c.village || (isHi ? 'ग्राम पंचायत' : 'Gram Panchayat')}`,
              meta: `${c.category || '—'} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}`,
              badge: statusLabel(c.status),
              onClick: () => setActiveTab('complaints'),
            }))}
            highlights={[
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%` },
              { label: isHi ? 'सक्रिय ज़िला सूचनाएं' : 'Active District Notices', value: notices.length },
              { label: isHi ? 'तैनात पंचायत अधिकारी' : 'Assigned Officers', value: stats.officerCount || officers.length },
              { label: isHi ? 'निगरानी अधीन पंचायतें' : 'Monitored Panchayats', value: stats.panchayatCount || panchayats.length },
            ]}
            quickActions={[
              { label: isHi ? 'शिकायतें देखें' : 'Complaints', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'विश्लेषण' : 'Analytics', onClick: () => setActiveTab('analytics') },
              { label: isHi ? 'रिपोर्ट डाउनलोड' : 'Reports', onClick: () => setActiveTab('reports') },
            ]}
            extraSections={(
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                      {isHi ? 'ग्राम पंचायत निस्तारण रैंकिंग' : 'Gram Panchayat SLA & Resolution'}
                    </h4>
                    <button type="button" onClick={() => setActiveTab('panchayats')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                      {isHi ? 'सभी देखें →' : 'View All →'}
                    </button>
                  </div>
                  {panchayats.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई पंचायत डेटा उपलब्ध नहीं' : 'No Panchayat records yet'}</p>
                  ) : (
                    <div className="space-y-2">
                      {panchayats.slice(0, 5).map((p) => {
                        const pTotal = p.total || 0;
                        const pResolved = p.resolved || 0;
                        const pPct = pTotal > 0 ? Math.round((pResolved / pTotal) * 100) : 0;
                        return (
                          <div key={p._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-foreground truncate">{p._id || (isHi ? 'अनाम पंचायत' : 'Unnamed')}</span>
                              <span className="text-emerald-600 shrink-0">{pResolved}/{pTotal} ({pPct}%)</span>
                            </div>
                            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pPct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                      {isHi ? 'ताज़ा ज़िला सूचनाएं' : 'Active District Notices'}
                    </h4>
                    <button type="button" onClick={() => setActiveTab('notices')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                      {isHi ? '+ जारी करें' : '+ Publish'}
                    </button>
                  </div>
                  {notices.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई सक्रिय ज़िला सूचना नहीं' : 'No active notices'}</p>
                  ) : (
                    <div className="space-y-2">
                      {notices.slice(0, 4).map((n) => (
                        <div key={n._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70">
                          <div className="text-xs font-bold text-foreground truncate">{n.title}</div>
                          <div className="text-[11px] text-muted-foreground truncate">{n.village || (isHi ? 'संपूर्ण ज़िला' : 'District-Wide')}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          />
        );
      })()}

      {/* TAB 6: ANALYTICS */}
      {activeTab === 'analytics' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const barData = [...panchayats]
          .sort((a, b) => (b.total || 0) - (a.total || 0))
          .slice(0, 10)
          .map((p) => ({ name: p._id || (isHi ? 'अनाम' : 'Unnamed'), value: p.total || 0 }));
        const pieData = [
          { name: isHi ? 'लंबित' : 'Submitted', value: stats.submitted || 0 },
          { name: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress || 0 },
          { name: isHi ? 'निस्तारित' : 'Resolved', value: resolved },
        ];
        return (
          <RoleAnalyticsView
            title={isHi ? 'ज़िला विश्लेषण' : 'District Analytics'}
            subtitle={scopeLabel}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
              { label: isHi ? 'ग्राम पंचायतें' : 'Gram Panchayats', value: stats.panchayatCount || panchayats.length, tone: 'text-sky-600', onClick: () => setActiveTab('panchayats') },
            ]}
            barData={barData}
            barTitle={isHi ? 'शीर्ष ग्राम पंचायतें (शिकायत संख्या)' : 'Top Gram Panchayats by Complaints'}
            pieData={pieData}
            pieTitle={isHi ? 'शिकायत स्थिति वितरण' : 'Complaint Status Distribution'}
          />
        );
      })()}

      {/* TAB 7: REPORTS */}
      {activeTab === 'reports' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const columns = [
          { key: 'ticketId', label: isHi ? 'टिकट आईडी' : 'Ticket ID', accessor: (r) => r.ticketId || r._id },
          { key: 'village', label: isHi ? 'ग्राम पंचायत' : 'Gram Panchayat', accessor: (r) => r.village || '—' },
          { key: 'wardNumber', label: isHi ? 'वार्ड' : 'Ward', accessor: (r) => r.wardNumber || '—' },
          { key: 'category', label: isHi ? 'श्रेणी' : 'Category', accessor: (r) => r.category || '—' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status', accessor: (r) => statusLabel(r.status) },
          { key: 'createdAt', label: isHi ? 'तिथि' : 'Date', accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—') },
        ];
        return (
          <RoleReportsView
            title={isHi ? 'ज़िला रिपोर्ट' : 'District Reports'}
            subtitle={scopeLabel}
            filename={`district-report-${(officer?.district || 'all').toLowerCase().replace(/\s+/g, '-')}`}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
              { label: isHi ? 'ग्राम पंचायतें' : 'Gram Panchayats', value: stats.panchayatCount || panchayats.length, tone: 'text-sky-600', onClick: () => setActiveTab('panchayats') },
            ]}
            columns={columns}
            rows={complaints}
          />
        );
      })()}
    </div>
  );

  if (!standalone) return mainBody;

  return (
    <ConsoleLayout
      consoleTitle={isHi ? 'ज़िला पंचायत पैनल' : 'District Officer Panel'}
      sectionLabel={isHi ? 'ज़िला निगरानी' : 'District Console'}
      locationTitle={officer?.district || (isHi ? 'सभी ज़िले' : 'All Districts')}
      locationSub={officer?.state || ''}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={loadData}
      loading={loading}
      extraFooterLink={{ to: '/panchayat', label: isHi ? 'पब्लिक पंचायत पोर्टल' : 'Public Portal' }}
      avatarLetter={officer?.name || 'D'}
    >
      {mainBody}
      <ConfirmDialog
        isOpen={confirmState.open}
        onClose={() => setConfirmState((p) => ({ ...p, open: false }))}
        onConfirm={confirmState.onConfirm || (() => {})}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={isHi ? 'हाँ, पुष्टि करें' : 'Confirm'}
      />
    </ConsoleLayout>
  );
};

export default DistrictPanel;
