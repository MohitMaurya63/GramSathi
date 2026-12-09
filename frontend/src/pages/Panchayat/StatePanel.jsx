import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Landmark, Building2, Users, MessageSquareWarning, Megaphone,
  CheckCircle2, Clock, Send, Trash2, MapPin, RefreshCw, BarChart3,
  LayoutDashboard, FileSpreadsheet, Hammer, ClipboardList, UserPlus, IndianRupee, FileText
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PaginationBar from '../../components/common/PaginationBar';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const StatePanel = ({ standalone = true }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const statusLabel = (s) => {
    if (!isHi) return s;
    if (s === 'Submitted') return 'लंबित';
    if (s === 'In Progress') return 'प्रगति पर';
    if (s === 'Resolved') return 'निस्तारित';
    return s;
  };
  const roleLabel = (r) => {
    if (!isHi) return r?.replace('_', ' ');
    if (r === 'panchayat_admin') return 'ग्राम प्रधान';
    if (r === 'sachiv') return 'ग्राम सचिव';
    if (r === 'ward_member') return 'वार्ड सदस्य';
    if (r === 'district_admin') return 'ज़िला अधिकारी';
    if (r === 'block_admin') return 'ब्लॉक अधिकारी';
    if (r === 'state_admin') return 'राज्य अधिकारी';
    return r?.replace('_', ' ');
  };
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [officer, setOfficer] = useState(null);
  const [needsAssignment, setNeedsAssignment] = useState(false);
  const [stats, setStats] = useState({});
  const defaultExpiry = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  };
  const [districts, setDistricts] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [works, setWorks] = useState([]);
  const [cscApps, setCscApps] = useState([]);
  const [notices, setNotices] = useState([]);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeType, setNoticeType] = useState('circular');
  const [goNumber, setGoNumber] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [noticeExpiry, setNoticeExpiry] = useState(defaultExpiry);
  const [publishing, setPublishing] = useState(false);

  const [fundEntries, setFundEntries] = useState([]);
  const [fundSummary, setFundSummary] = useState({ totalGrants: 0, totalSpent: 0, balance: 0 });
  const [grantForm, setGrantForm] = useState({
    district: '',
    schemeSource: 'State Finance Commission',
    title: '',
    amount: '',
    referenceNo: '',
  });
  const [savingGrant, setSavingGrant] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });

  // Complaint actions & overdue filter
  const [escalatedOnly, setEscalatedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [remarks, setRemarks] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

  // Appoint District / Block Officer form
  const [assignEmail, setAssignEmail] = useState('');
  const [assignRole, setAssignRole] = useState('district_admin');
  const [assignDistrict, setAssignDistrict] = useState('');
  const [assignBlock, setAssignBlock] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadState = useCallback(async () => {
    try {
      setLoading(true);
      const [res, cscRes] = await Promise.all([
        api.get(`/complaints/state-overview?page=${page}&limit=25`),
        api.get('/complaints/csc-applications').catch(() => ({ data: { data: [] } })),
      ]);
      const stateName = res.data?.officer?.state || '';
      const fundRes = await api.get(`/complaints/funds${stateName ? `?state=${encodeURIComponent(stateName)}` : ''}`).catch(() => ({ data: { data: [], summary: {} } }));
      setFundEntries(fundRes.data?.data || []);
      setFundSummary(fundRes.data?.summary || { totalGrants: 0, totalSpent: 0, balance: 0 });
      setOfficer(res.data?.officer || null);
      setNeedsAssignment(Boolean(res.data?.needsAssignment));
      setStats(res.data?.stats || {});
      setDistricts(res.data?.districts || []);
      setOfficers(res.data?.officers || []);
      setWorks(res.data?.works || []);
      setCscApps(cscRes.data?.data || []);
      const list = res.data?.data || [];
      setComplaints(list);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: list.length });
      const r = {};
      list.forEach((c) => { r[c._id] = c.officerRemark || ''; });
      setRemarks(r);
      setNotices(res.data?.notices || []);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'राज्य पैनल लोड नहीं हो सका' : 'Failed to load State Panel'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    document.title = isHi ? 'राज्य नोडल अधिकारी पैनल | ग्राम साथी' : 'State Nodal Panel | GramSathi';
    const t = setTimeout(() => { loadState(); }, 0);
    return () => clearTimeout(t);
  }, [loadState, isHi]);

  const handleStatusUpdate = async (id, nextStatus) => {
    try {
      setUpdatingId(id);
      await api.put(`/complaints/${id}/status`, { status: nextStatus, officerRemark: remarks[id] || '' });
      toast.success(isHi ? `राज्य निर्देश व स्थिति "${statusLabel(nextStatus)}" अपडेट हुई` : `Updated to ${nextStatus}`);
      loadState();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'अपडेट विफल' : 'Update failed'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignOfficer = async (e) => {
    e.preventDefault();
    if (!assignEmail.trim() || !assignDistrict.trim()) {
      toast.error(isHi ? 'ईमेल और ज़िले का नाम आवश्यक है' : 'Email and district name are required');
      return;
    }
    try {
      setAssigning(true);
      await api.post('/complaints/assign-member', {
        email: assignEmail.trim(),
        role: assignRole,
        district: assignDistrict.trim(),
        block: assignRole === 'block_admin' ? assignBlock.trim() : '',
      });
      toast.success(isHi ? 'अधिकारी सफलतापूर्वक नियुक्त किया गया' : 'Officer appointed successfully');
      setAssignEmail('');
      setAssignDistrict('');
      setAssignBlock('');
      loadState();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'नियुक्ति विफल' : 'Assignment failed'));
    } finally {
      setAssigning(false);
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
        goNumber: goNumber.trim(),
        attachmentUrl: attachmentUrl.trim(),
        attachmentName: attachmentName.trim(),
        state: officer?.state || '',
        expiryDate: noticeExpiry,
      });
      toast.success(isHi ? 'राज्य निर्देश / शासनादेश प्रकाशित हुआ!' : 'State notice / GO published!');
      setNoticeTitle('');
      setNoticeContent('');
      setGoNumber('');
      setAttachmentUrl('');
      setAttachmentName('');
      setNoticeExpiry(defaultExpiry());
      loadState();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रकाशन विफल रहा' : 'Publish failed'));
    } finally {
      setPublishing(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'districts', label: isHi ? 'ज़िला निगरानी' : 'Districts', count: stats.districtCount || 0, icon: Landmark },
    { id: 'complaints', label: isHi ? 'राज्य शिकायतें' : 'Complaints', count: stats.total || 0, icon: MessageSquareWarning },
    { id: 'works', label: isHi ? 'विकास कार्य व बजट' : 'Vikas Karya', count: works.length, icon: Hammer },
    { id: 'schemes', label: isHi ? 'योजना / CSC आवेदन' : 'Schemes / CSC', count: cscApps.length, icon: ClipboardList },
    { id: 'funds', label: isHi ? 'राज्य अनुदान आवंटन' : 'State Grants', count: fundEntries.length, icon: IndianRupee },
    { id: 'officers', label: isHi ? 'अधिकारी नेटवर्क' : 'Officers', count: stats.officerCount || 0, icon: Users },
    { id: 'notices', label: isHi ? 'शासनादेश (GO)' : 'GO & Notices', count: notices.length, icon: Megaphone },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
  ];

  const embeddedHeader = (
    <div className="bg-card rounded-xl border border-border px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
          <Landmark className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-foreground leading-tight">
            {isHi ? 'राज्य अधिकारी पैनल' : 'State Nodal Console'}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 p-1 bg-muted/50 rounded-lg border border-border overflow-x-auto">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}{tab.count !== null && tab.count !== undefined ? ` (${tab.count})` : ''}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={loadState}
          className="p-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground cursor-pointer"
          title={isHi ? 'ताज़ा करें' : 'Refresh'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );

  const content = (
    <div className="space-y-3">
      {!standalone && embeddedHeader}
      {needsAssignment && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-300">
          {isHi ? 'कृपया पहले अपनी प्रोफ़ाइल में राज्य (State) सेव करें।' : 'Please save your State in Profile first.'}
        </div>
      )}

      {activeTab !== 'dashboard' && activeTab !== 'analytics' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { label: isHi ? 'सक्रिय ज़िले' : 'Active Districts', val: stats.districtCount || 0, icon: Building2, tone: 'bg-sky-500/10 text-sky-600', onClick: () => setActiveTab('districts') },
          { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', val: stats.total || 0, icon: MessageSquareWarning, tone: 'bg-secondary text-foreground', onClick: () => setActiveTab('complaints') },
          { label: isHi ? 'लंबित / प्रगति' : 'Pending / Active', val: (stats.submitted || 0) + (stats.inProgress || 0), icon: Clock, tone: 'bg-amber-500/10 text-amber-600', onClick: () => setActiveTab('complaints') },
          { label: isHi ? 'निस्तारित' : 'Resolved', val: stats.resolved || 0, icon: CheckCircle2, tone: 'bg-emerald-500/10 text-emerald-600', onClick: () => setActiveTab('complaints') },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" onClick={k.onClick} className="bg-card p-2.5 rounded-xl border border-border flex items-center gap-2.5 shadow-xs cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${k.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{k.label}</div>
                <div className="text-lg font-black text-foreground">{k.val}</div>
              </div>
            </button>
          );
        })}
        </div>
      )}

      {activeTab === 'districts' && (
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
          <div className="px-3.5 py-2.5 border-b border-border text-xs font-extrabold text-foreground">
            {isHi ? 'ज़िला-वार शिकायत व निस्तारण रिपोर्ट' : 'District-wise Summary'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/60 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 px-3">{isHi ? 'ज़िला' : 'District'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'कुल' : 'Total'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'लंबित' : 'Pending'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'प्रगति' : 'In Progress'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'हल' : 'Resolved'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'संतुष्टि ★' : 'Rating ★'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {districts.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">{isHi ? 'कोई डेटा नहीं मिला।' : 'No district activity yet.'}</td></tr>
                ) : districts.map((d) => (
                  <tr key={d._id || 'unknown'} className="hover:bg-secondary/30">
                    <td className="py-2 px-3 font-bold text-foreground flex items-center gap-1"><MapPin className="w-3 h-3 text-emerald-600" /> {d._id || (isHi ? 'असाइन नहीं' : 'Unassigned')}</td>
                    <td className="py-2 px-3 text-center font-bold">{d.total}</td>
                    <td className="py-2 px-3 text-center text-amber-600 font-bold">{d.submitted}</td>
                    <td className="py-2 px-3 text-center text-sky-600 font-bold">{d.inProgress}</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">{d.resolved}</td>
                    <td className="py-2 px-3 text-center font-bold text-amber-600">
                      {d.ratedCount > 0 ? `★ ${Number(d.avgRating).toFixed(1)} (${d.ratedCount})` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'complaints' && (() => {
        const visibleComplaints = escalatedOnly ? complaints.filter((c) => c.isEscalated) : complaints;
        return (
          <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
              <span className="text-xs font-extrabold uppercase text-foreground">
                {isHi ? `राज्य शिकायत निवारण (${visibleComplaints.length})` : `State Grievances (${visibleComplaints.length})`}
              </span>
              <button
                type="button"
                onClick={() => setEscalatedOnly((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  escalatedOnly
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-background text-rose-600 border-rose-200 dark:border-rose-800 hover:bg-rose-50'
                }`}
              >
                {isHi ? `अतिदेय 7d+ (${stats.escalated || 0})` : `Overdue 7d+ (${stats.escalated || 0})`}
              </button>
            </div>
            {visibleComplaints.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई शिकायत नहीं मिली।' : 'No complaints found.'}</div>
            ) : visibleComplaints.map((c) => (
              <div key={c._id} className="p-3 rounded-xl border border-border bg-secondary/15 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {c.ticketId} · {c.category} ({c.district || c.village})
                      {c.isEscalated && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[9px] font-extrabold uppercase">7d+</span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{c.description}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-secondary shrink-0">{statusLabel(c.status)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/60">
                  <input
                    type="text"
                    value={remarks[c._id] || ''}
                    onChange={(e) => setRemarks((prev) => ({ ...prev, [c._id]: e.target.value }))}
                    placeholder={isHi ? 'DM / ज़िले को राज्य निर्देश लिखें...' : 'Directive to DM / state remark...'}
                    className="flex-1 min-w-[180px] px-2.5 py-1 text-xs rounded-lg border border-border bg-background"
                  />
                  {['Submitted', 'In Progress', 'Resolved'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingId === c._id || c.status === st}
                      onClick={() => handleStatusUpdate(c._id, st)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        c.status === st
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-background text-foreground border-border hover:border-emerald-500'
                      }`}
                    >
                      {statusLabel(st)}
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
        );
      })()}

      {activeTab === 'works' && (() => {
        const totalBudget = works.reduce((acc, w) => acc + (Number(w.budget) || 0), 0);
        const completedWorks = works.filter((w) => w.status === 'Completed' || Number(w.progress) >= 100).length;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'राज्य विकास कार्य' : 'State Works'}</div>
                <div className="text-lg font-black text-foreground">{works.length}</div>
              </div>
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल स्वीकृत बजट' : 'Sanctioned Funds'}</div>
                <div className="text-lg font-black text-emerald-600">₹{totalBudget.toLocaleString('en-IN')}</div>
              </div>
              <div className="bg-card rounded-xl border border-border p-3 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'पूर्ण कार्य' : 'Completed'}</div>
                <div className="text-lg font-black text-sky-600">{completedWorks} / {works.length}</div>
              </div>
            </div>
            {works.length === 0 ? (
              <div className="bg-card p-6 rounded-xl border border-border text-center text-xs text-muted-foreground">{isHi ? 'कोई विकास कार्य दर्ज नहीं।' : 'No state development works yet.'}</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {works.slice(0, 30).map((w) => (
                  <div key={w._id} className="bg-card p-3 rounded-xl border border-border space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-foreground gap-2">
                      <span className="truncate">{w.title}</span>
                      <span className="text-emerald-600 shrink-0">₹{Number(w.budget || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">{w.district} · {w.village} · {w.progress || 0}% ({w.status})</div>
                    <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600" style={{ width: `${w.progress || 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {activeTab === 'schemes' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2 shadow-xs">
          <div className="text-xs font-extrabold uppercase text-foreground border-b border-border/60 pb-2">
            {isHi ? `राज्य योजना व CSC आवेदन ट्रैकर (${cscApps.length})` : `State Schemes & CSC Adoption Tracker (${cscApps.length})`}
          </div>
          {cscApps.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई आवेदन दर्ज नहीं।' : 'No scheme/CSC applications logged yet.'}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {cscApps.map((app) => (
                <div key={app._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{app.schemeOrCrop}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{app.citizenName} · {[app.village, app.district].filter(Boolean).join(', ')}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">{app.status}</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {['In Review', 'Approved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          try {
                            await api.put(`/complaints/csc-applications/${app._id}`, { status: st });
                            toast.success(`Status updated to ${st}`);
                            loadState();
                          } catch {
                            toast.error('Update failed');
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
            </div>
          )}
        </div>
      )}

      {activeTab === 'officers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <form onSubmit={handleAssignOfficer} className="lg:col-span-4 bg-card rounded-xl border border-border p-3 space-y-2 h-fit">
            <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
              {isHi ? 'ज़िला / ब्लॉक अधिकारी नियुक्त करें' : 'Appoint District / Block Officer'}
            </h3>
            <input type="email" value={assignEmail} onChange={(e) => setAssignEmail(e.target.value)} placeholder={isHi ? 'पंजीकृत ईमेल' : 'Registered user email'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <select value={assignRole} onChange={(e) => setAssignRole(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background">
              <option value="district_admin">{isHi ? 'ज़िला अधिकारी (DM/DPRO)' : 'District Officer'}</option>
              <option value="block_admin">{isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)'}</option>
            </select>
            <input type="text" value={assignDistrict} onChange={(e) => setAssignDistrict(e.target.value)} placeholder={isHi ? 'ज़िले का नाम (जैसे: Gonda)' : 'District name (e.g. Gonda)'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            {assignRole === 'block_admin' && (
              <input type="text" value={assignBlock} onChange={(e) => setAssignBlock(e.target.value)} placeholder={isHi ? 'ब्लॉक का नाम' : 'Block name'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
            )}
            <button type="submit" disabled={assigning} className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
              {assigning ? (isHi ? 'नियुक्त हो रहा...' : 'Appointing...') : (isHi ? 'अधिकारी नियुक्त करें' : 'Appoint Officer')}
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2 h-fit">
            {officers.length === 0 ? (
              <div className="col-span-full bg-card p-6 rounded-xl border border-border text-center text-xs text-muted-foreground">{isHi ? 'कोई अधिकारी नहीं।' : 'No officers assigned.'}</div>
            ) : officers.map((o) => (
              <div key={o._id} className="bg-card p-2.5 rounded-xl border border-border flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-foreground">{o.name || o.email}</div>
                  <div className="text-[10px] font-extrabold text-emerald-600 uppercase">{roleLabel(o.role)}</div>
                  <div className="text-[11px] text-muted-foreground">{[o.village, o.block, o.district].filter(Boolean).join(', ')}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmState({
                    open: true,
                    title: isHi ? 'अधिकारी हटाएं?' : 'Revoke Officer?',
                    message: isHi ? `${o.name || o.email} की भूमिका हटाकर नागरिक कर दी जाएगी।` : `Unassign ${o.name || o.email} back to citizen role?`,
                    onConfirm: async () => {
                      await api.put(`/complaints/revoke-member/${o._id}`);
                      toast.success(isHi ? 'अधिकारी हटाया गया' : 'Officer revoked');
                      loadState();
                    },
                  })}
                  className="px-2 py-0.5 rounded text-[10px] font-bold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                >
                  {isHi ? 'हटाएं' : 'Revoke'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'funds' && (() => {
        const byDistrict = fundEntries.reduce((acc, f) => {
          const dist = f.district || (isHi ? 'अन्य' : 'Unassigned');
          if (!acc[dist]) acc[dist] = { district: dist, grants: 0, spent: 0 };
          if (f.entryType === 'grant_received') acc[dist].grants += Number(f.amount) || 0;
          else acc[dist].spent += Number(f.amount) || 0;
          return acc;
        }, {});
        const districtRows = Object.values(byDistrict);
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'राज्य कुल आवंटित अनुदान' : 'Total State Grants'}</div>
                <div className="text-lg font-black text-emerald-600">₹{(fundSummary.totalGrants || 0).toLocaleString('en-IN')}</div>
              </div>
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल व्यय रिपोर्टेड' : 'Total Expenditure'}</div>
                <div className="text-lg font-black text-rose-600">₹{(fundSummary.totalSpent || 0).toLocaleString('en-IN')}</div>
              </div>
              <div className="bg-card rounded-xl border border-border p-3">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'शेष राज्य राशि' : 'Unspent Balance'}</div>
                <div className="text-lg font-black text-sky-600">₹{(fundSummary.balance || 0).toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!grantForm.district.trim() || !grantForm.title.trim() || !(Number(grantForm.amount) > 0)) {
                    return toast.error(isHi ? 'ज़िला, शीर्षक और राशि आवश्यक है' : 'District, title and valid amount required');
                  }
                  try {
                    setSavingGrant(true);
                    await api.post('/complaints/funds', {
                      entryType: 'grant_received',
                      title: grantForm.title,
                      schemeSource: grantForm.schemeSource,
                      amount: Number(grantForm.amount),
                      referenceNo: grantForm.referenceNo,
                      district: grantForm.district,
                      state: officer?.state || '',
                    });
                    toast.success(isHi ? 'ज़िले को राज्य अनुदान जारी किया गया' : 'State grant allocated to district');
                    setGrantForm({ district: '', schemeSource: 'State Finance Commission', title: '', amount: '', referenceNo: '' });
                    loadState();
                  } catch (err) {
                    toast.error(err.response?.data?.message || 'Failed to allocate grant');
                  } finally {
                    setSavingGrant(false);
                  }
                }}
                className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2 h-fit"
              >
                <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600" /> {isHi ? 'ज़िले को राज्य अनुदान आवंटित करें' : 'Allocate Grant to District'}
                </h3>
                <input type="text" required list="state-districts-datalist" value={grantForm.district} onChange={(e) => setGrantForm((p) => ({ ...p, district: e.target.value }))} placeholder={isHi ? 'ज़िला चुनें (जैसे Gonda)' : 'Target District (e.g. Gonda)'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                <datalist id="state-districts-datalist">
                  {districts.map((d) => <option key={d._id} value={d._id} />)}
                </datalist>
                <input type="text" required value={grantForm.title} onChange={(e) => setGrantForm((p) => ({ ...p, title: e.target.value }))} placeholder={isHi ? 'अनुदान शीर्षक / योजना किस्त' : 'Grant Purpose / Installment'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={grantForm.schemeSource} onChange={(e) => setGrantForm((p) => ({ ...p, schemeSource: e.target.value }))} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background">
                    <option value="State Finance Commission">State Finance Commission</option>
                    <option value="15th Finance Commission">15th Finance Commission</option>
                    <option value="MGNREGA">MGNREGA</option>
                    <option value="Swachh Bharat Mission">Swachh Bharat Mission</option>
                    <option value="CM Gramin Vikas">CM Gramin Vikas</option>
                  </select>
                  <input type="number" required min={1} value={grantForm.amount} onChange={(e) => setGrantForm((p) => ({ ...p, amount: e.target.value }))} placeholder={isHi ? 'राशि (₹)' : 'Amount (₹)'} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                </div>
                <input type="text" value={grantForm.referenceNo} onChange={(e) => setGrantForm((p) => ({ ...p, referenceNo: e.target.value }))} placeholder={isHi ? 'शासनादेश / स्वीकृति संख्या' : 'GO / Sanction Ref No.'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                <button type="submit" disabled={savingGrant} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  {savingGrant ? (isHi ? 'आवंटित हो रहा है...' : 'Allocating...') : (isHi ? 'अनुदान आवंटित करें' : 'Allocate Grant')}
                </button>
              </form>

              <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 space-y-2">
                <h3 className="text-xs font-extrabold uppercase text-foreground">{isHi ? 'ज़िला-वार अनुदान एवं व्यय सारांश' : 'District-wise Grant Allocation Summary'}</h3>
                {districtRows.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई अनुदान डेटा नहीं है।' : 'No state/district grant records yet.'}</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border text-[10px] text-muted-foreground uppercase">
                          <th className="py-1.5 text-left">{isHi ? 'ज़िला' : 'District'}</th>
                          <th className="py-1.5 text-right">{isHi ? 'आवंटित' : 'Grants'}</th>
                          <th className="py-1.5 text-right">{isHi ? 'व्यय' : 'Spent'}</th>
                          <th className="py-1.5 text-right">{isHi ? 'शेष' : 'Balance'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {districtRows.map((row) => (
                          <tr key={row.district}>
                            <td className="py-1.5 font-bold text-foreground">{row.district}</td>
                            <td className="py-1.5 text-right text-emerald-600 font-bold">₹{row.grants.toLocaleString('en-IN')}</td>
                            <td className="py-1.5 text-right text-rose-600 font-bold">₹{row.spent.toLocaleString('en-IN')}</td>
                            <td className="py-1.5 text-right text-sky-600 font-bold">₹{(row.grants - row.spent).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <form onSubmit={handlePublishNotice} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2">
            <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-600" /> {isHi ? 'शासनादेश (GO) / राज्य निर्देश जारी करें' : 'Publish State Circular / GO (PDF)'}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background font-semibold">
                <option value="circular">{isHi ? 'शासनादेश / Circular' : 'Govt. Circular / GO'}</option>
                <option value="notice">{isHi ? 'सामान्य राज्य निर्देश' : 'General State Notice'}</option>
              </select>
              <input type="text" value={goNumber} onChange={(e) => setGoNumber(e.target.value)} placeholder={isHi ? 'GO संख्या (जैसे GO-2026/14)' : 'GO No. (e.g. GO-2026/14)'} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
            </div>
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder={isHi ? 'शीर्षक' : 'Notice / Circular title'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <textarea rows={3} value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} placeholder={isHi ? 'विवरण लिखें...' : 'Official directive...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <div className="p-2 rounded-lg border border-dashed border-border bg-secondary/20 space-y-1.5">
              <label className="block text-[10px] font-bold text-muted-foreground">
                {isHi ? 'शासनादेश PDF अपलोड करें (वैकल्पिक, max 10MB)' : 'Upload Circular / GO PDF (Optional, max 10MB)'}
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    setUploadingPdf(true);
                    const fd = new FormData();
                    fd.append('document', file);
                    const upRes = await api.post('/upload/document', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                    setAttachmentUrl(upRes.data?.url || '');
                    setAttachmentName(upRes.data?.name || file.name);
                    toast.success(isHi ? 'PDF अपलोड हो गई' : 'PDF attached successfully');
                  } catch (err) {
                    toast.error(err.response?.data?.message || 'PDF upload failed');
                  } finally {
                    setUploadingPdf(false);
                  }
                }}
                className="w-full text-[11px]"
              />
              {uploadingPdf && <p className="text-[10px] text-amber-600 font-semibold">{isHi ? 'PDF अपलोड हो रही है...' : 'Uploading PDF...'}</p>}
              {attachmentUrl && (
                <p className="text-[10px] text-emerald-600 font-bold truncate">✓ Attached: {attachmentName || 'Circular.pdf'}</p>
              )}
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'समाप्ति तिथि *' : 'Expiry Date *'}</label>
              <input type="date" value={noticeExpiry} min={new Date().toISOString().split('T')[0]} onChange={(e) => setNoticeExpiry(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            </div>
            <button type="submit" disabled={publishing || uploadingPdf} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              <Send className="w-3.5 h-3.5" /> {publishing ? (isHi ? 'जारी हो रहा...' : 'Publishing...') : (isHi ? 'प्रकाशित करें' : 'Publish')}
            </button>
          </form>
          <div className="lg:col-span-7 space-y-2">
            {notices.map((n) => (
              <div key={n._id} className="bg-card p-2.5 rounded-xl border border-border flex justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {n.type === 'circular' && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-600 text-white uppercase">
                        {n.goNumber ? `GO ${n.goNumber}` : 'Circular'}
                      </span>
                    )}
                    <div className="text-xs font-bold text-foreground">{n.title}</div>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{n.content}</div>
                  {n.attachmentUrl && (
                    <a href={n.attachmentUrl} target="_blank" rel="noreferrer" className="inline-block mt-1 text-[11px] font-bold text-emerald-600 hover:underline">
                      📄 {n.attachmentName || 'View GO PDF'}
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmState({
                    open: true,
                    title: isHi ? 'शासनादेश / सूचना हटाएं?' : 'Delete Notice / GO?',
                    message: isHi ? `क्या आप "${n.title}" को हटाना चाहते हैं?` : `Permanently delete "${n.title}"?`,
                    onConfirm: async () => {
                      await api.delete(`/complaints/notices/${n._id}`);
                      toast.success(isHi ? 'हटाया गया' : 'Notice deleted');
                      loadState();
                    },
                  })}
                  className="p-1 text-rose-600 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'dashboard' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        return (
          <RoleDashboardView
            title={isHi ? 'राज्य नोडल डैशबोर्ड' : 'State Nodal Dashboard'}
            subtitle={officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
            completionPct={resRate}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'सक्रिय ज़िले' : 'Districts', value: stats.districtCount || districts.length, tone: 'text-sky-600', hint: `${stats.officerCount || officers.length} ${isHi ? 'अधिकारी' : 'officers'}`, onClick: () => setActiveTab('districts') },
            ]}
            recentTitle={isHi ? 'ताज़ा राज्य शिकायतें' : 'Recent State Complaints'}
            recentItems={complaints.slice(0, 5).map((c) => ({
              id: c._id,
              title: `${c.ticketId || c._id} — ${c.district || c.village || (isHi ? 'ज़िला' : 'District')}`,
              meta: `${c.village || '—'} · ${c.category || '—'} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}`,
              badge: statusLabel(c.status),
              onClick: () => setActiveTab('complaints'),
            }))}
            highlights={[
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%` },
              { label: isHi ? 'सक्रिय राज्य निर्देश' : 'Active State Notices', value: notices.length },
              { label: isHi ? 'निगरानी अधीन ज़िले' : 'Monitored Districts', value: stats.districtCount || districts.length },
              { label: isHi ? 'अधिकारी नेटवर्क' : 'Officer Network', value: stats.officerCount || officers.length },
            ]}
            quickActions={[
              { label: isHi ? 'शिकायतें देखें' : 'Complaints', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'विश्लेषण' : 'Analytics', onClick: () => setActiveTab('analytics') },
              { label: isHi ? 'रिपोर्ट डाउनलोड' : 'Reports', onClick: () => setActiveTab('reports') },
            ]}
            extraSections={(
              <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    {isHi ? 'ज़िला-वार शिकायत निस्तारण तुलना' : 'District-Wise Performance Comparison'}
                  </h4>
                  <button type="button" onClick={() => setActiveTab('districts')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                    {isHi ? 'सभी ज़िले →' : 'All Districts →'}
                  </button>
                </div>
                {districts.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई ज़िला डेटा नहीं' : 'No district metrics yet'}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {districts.slice(0, 6).map((d) => {
                      const dTotal = d.total || 0;
                      const dResolved = d.resolved || 0;
                      const dPct = dTotal > 0 ? Math.round((dResolved / dTotal) * 100) : 0;
                      return (
                        <div key={d._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-foreground truncate">{d._id || (isHi ? 'अनाम' : 'Unassigned')}</span>
                            <span className="text-emerald-600">{dPct}%</span>
                          </div>
                          <div className="text-[10px] text-muted-foreground">{dResolved}/{dTotal} {isHi ? 'निस्तारित' : 'resolved'}</div>
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${dPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          />
        );
      })()}

      {activeTab === 'analytics' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const barData = [...districts]
          .sort((a, b) => (b.total || 0) - (a.total || 0))
          .slice(0, 10)
          .map((d) => ({ name: d._id || (isHi ? 'असाइन नहीं' : 'Unassigned'), value: d.total || 0 }));
        const pieData = [
          { name: isHi ? 'लंबित' : 'Submitted', value: stats.submitted || 0 },
          { name: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress || 0 },
          { name: isHi ? 'निस्तारित' : 'Resolved', value: resolved },
        ];
        return (
          <RoleAnalyticsView
            title={isHi ? 'राज्य विश्लेषण' : 'State Analytics'}
            subtitle={officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'सक्रिय ज़िले' : 'Districts', value: stats.districtCount || districts.length, tone: 'text-sky-600', onClick: () => setActiveTab('districts') },
            ]}
            barData={barData}
            barTitle={isHi ? 'ज़िलावार शिकायतें' : 'Complaints by District'}
            pieData={pieData}
            pieTitle={isHi ? 'शिकायत स्थिति वितरण' : 'Complaint Status Distribution'}
          />
        );
      })()}

      {activeTab === 'reports' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const columns = [
          { key: 'ticketId', label: isHi ? 'टिकट आईडी' : 'Ticket ID', accessor: (r) => r.ticketId || r._id },
          { key: 'district', label: isHi ? 'ज़िला' : 'District', accessor: (r) => r.district || '—' },
          { key: 'village', label: isHi ? 'ग्राम पंचायत' : 'Village', accessor: (r) => r.village || '—' },
          { key: 'category', label: isHi ? 'श्रेणी' : 'Category', accessor: (r) => r.category || '—' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status', accessor: (r) => statusLabel(r.status) },
          { key: 'createdAt', label: isHi ? 'तिथि' : 'Date', accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—') },
        ];
        return (
          <RoleReportsView
            title={isHi ? 'राज्य रिपोर्ट' : 'State Reports'}
            subtitle={officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
            filename={`state-report-${(officer?.state || 'all').toLowerCase().replace(/\s+/g, '-')}`}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'सक्रिय ज़िले' : 'Districts', value: stats.districtCount || districts.length, tone: 'text-sky-600', onClick: () => setActiveTab('districts') },
            ]}
            columns={columns}
            rows={complaints}
          />
        );
      })()}
    </div>
  );

  if (!standalone) return content;

  return (
    <ConsoleLayout
      consoleTitle={isHi ? 'राज्य अधिकारी पैनल' : 'State Nodal Console'}
      sectionLabel={isHi ? 'राज्य नियंत्रण' : 'State Control'}
      locationTitle={officer?.state || (isHi ? 'सभी राज्य' : 'All States')}
      locationSub={isHi ? 'राज्य स्तरीय निगरानी' : 'State Monitoring'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={loadState}
      loading={loading}
      extraFooterLink={{ to: '/panchayat', label: isHi ? 'पब्लिक पंचायत पोर्टल' : 'Public Portal' }}
      avatarLetter={officer?.name || 'S'}
    >
      {content}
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

export default StatePanel;
