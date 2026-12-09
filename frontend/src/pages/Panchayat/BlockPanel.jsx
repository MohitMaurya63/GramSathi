import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2, MessageSquareWarning, Hammer, Users, Megaphone,
  CheckCircle2, Send, Trash2, RefreshCw, BarChart3, LayoutDashboard, FileSpreadsheet, ClipboardList, ClipboardCheck, Plus
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import { compressImageFile } from '../../utils/compressImage';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PaginationBar from '../../components/common/PaginationBar';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const BlockPanel = ({ standalone = true }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const statusLabel = (s) => {
    if (!isHi) return s;
    if (s === 'Submitted') return 'लंबित';
    if (s === 'In Progress') return 'प्रगति पर';
    if (s === 'Resolved') return 'निस्तारित';
    if (s === 'Completed') return 'पूर्ण';
    if (s === 'Sanctioned') return 'स्वीकृत';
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
  const [panchayats, setPanchayats] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [works, setWorks] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [cscApps, setCscApps] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [inspectionForm, setInspectionForm] = useState({
    village: '',
    inspectionType: 'Vikas Karya',
    visitDate: new Date().toISOString().split('T')[0],
    rating: 'Satisfactory',
    findings: '',
    actionRequired: '',
    photo: '',
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });
  const [savingInspection, setSavingInspection] = useState(false);
  const [escalatedOnly, setEscalatedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [notices, setNotices] = useState([]);
  const defaultExpiry = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  };
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeType, setNoticeType] = useState('notice');
  const [noticeVillage, setNoticeVillage] = useState('');
  const [noticeExpiry, setNoticeExpiry] = useState(defaultExpiry);
  const [publishing, setPublishing] = useState(false);
  const [remarks, setRemarks] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [updatingWorkId, setUpdatingWorkId] = useState(null);

  const loadBlock = useCallback(async () => {
    try {
      setLoading(true);
      const [res, cscRes, insRes] = await Promise.all([
        api.get(`/complaints/block-overview?page=${page}&limit=25`),
        api.get('/complaints/csc-applications').catch(() => ({ data: { data: [] } })),
        api.get('/complaints/inspections').catch(() => ({ data: { data: [] } })),
      ]);
      setOfficer(res.data?.officer || null);
      setNeedsAssignment(Boolean(res.data?.needsAssignment));
      setStats(res.data?.stats || {});
      setPanchayats(res.data?.panchayats || []);
      setOfficers(res.data?.officers || []);
      setWorks(res.data?.works || []);
      setCscApps(cscRes.data?.data || []);
      setInspections(insRes.data?.data || []);
      const list = res.data?.data || [];
      setComplaints(list);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: list.length });
      const r = {};
      list.forEach((c) => { r[c._id] = c.officerRemark || ''; });
      setRemarks(r);
      setNotices(res.data?.notices || []);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'ब्लॉक पैनल लोड नहीं हो सका' : 'Failed to load Block Panel'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    document.title = isHi ? 'ब्लॉक (BDO) पैनल | ग्राम साथी' : 'Block Officer (BDO) Panel | GramSathi';
    const t = setTimeout(() => { loadBlock(); }, 0);
    return () => clearTimeout(t);
  }, [loadBlock, isHi]);

  const handleStatusUpdate = async (id, nextStatus) => {
    try {
      setUpdatingId(id);
      await api.put(`/complaints/${id}/status`, { status: nextStatus, officerRemark: remarks[id] || '' });
      toast.success(isHi ? `स्थिति "${statusLabel(nextStatus)}" अपडेट हुई` : `Updated to ${nextStatus}`);
      loadBlock();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'अपडेट विफल' : 'Update failed'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateWorkProgress = async (work, nextProgress) => {
    const pct = Math.max(0, Math.min(100, Number(nextProgress)));
    const nextStatus = pct >= 100 ? 'Completed' : pct > 0 ? 'Ongoing' : 'Planned';
    try {
      setUpdatingWorkId(work._id);
      await api.put(`/complaints/works/${work._id}`, { progress: pct, status: nextStatus });
      toast.success(isHi ? `प्रगति ${pct}% अपडेट हुई` : `Work updated to ${pct}%`);
      loadBlock();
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
      toast.success(noticeType === 'show_cause' ? (isHi ? 'कारण बताओ नोटिस जारी हुआ!' : 'Show-Cause Notice issued!') : (isHi ? 'ब्लॉक सूचना प्रकाशित हुई!' : 'Block notice published!'));
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeType('notice');
      setNoticeVillage('');
      setNoticeExpiry(defaultExpiry());
      loadBlock();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रकाशन विफल रहा' : 'Publish failed'));
    } finally {
      setPublishing(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'panchayats', label: isHi ? 'ग्राम पंचायतें' : 'Panchayats', count: stats.panchayatCount || 0, icon: Building2 },
    { id: 'complaints', label: isHi ? 'ब्लॉक शिकायतें' : 'Complaints', count: stats.total || 0, icon: MessageSquareWarning },
    { id: 'works', label: isHi ? 'विकास कार्य' : 'Vikas Karya', count: works.length, icon: Hammer },
    { id: 'schemes', label: isHi ? 'योजना / CSC' : 'Schemes / CSC', count: cscApps.length, icon: ClipboardList },
    { id: 'inspections', label: isHi ? 'फील्ड निरीक्षण' : 'Field Inspections', count: inspections.length, icon: ClipboardCheck },
    { id: 'officers', label: isHi ? 'पंचायत अधिकारी' : 'Officers', count: stats.officerCount || 0, icon: Users },
    { id: 'notices', label: isHi ? 'ब्लॉक सूचनाएं' : 'Block Notices', count: notices.length, icon: Megaphone },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
  ];

  const embeddedHeader = (
    <div className="bg-card rounded-xl border border-border px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
          <Building2 className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-foreground leading-tight">
            {isHi ? 'ब्लॉक (BDO) पैनल' : 'Block Officer (BDO) Panel'}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {officer?.block ? `${officer.block}${officer?.district ? `, ${officer.district}` : ''}` : (isHi ? 'सभी ब्लॉक (एडमिन व्यू)' : 'All Blocks (Admin View)')}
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
          onClick={loadBlock}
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
          {isHi ? 'कृपया पहले अपनी प्रोफ़ाइल में ज़िला व ब्लॉक सेव करें।' : 'Please save your District and Block in Profile first.'}
        </div>
      )}

      {activeTab !== 'dashboard' && activeTab !== 'analytics' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { label: isHi ? 'ग्राम पंचायतें' : 'Panchayats', val: stats.panchayatCount || 0, icon: Building2, tone: 'bg-sky-500/10 text-sky-600', onClick: () => setActiveTab('panchayats') },
          { label: isHi ? 'कुल शिकायतें' : 'Complaints', val: stats.total || 0, icon: MessageSquareWarning, tone: 'bg-secondary text-foreground', onClick: () => setActiveTab('complaints') },
          { label: isHi ? 'विकास कार्य' : 'Works', val: works.length, icon: Hammer, tone: 'bg-amber-500/10 text-amber-600', onClick: () => setActiveTab('works') },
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

      {activeTab === 'panchayats' && (
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
          <div className="px-3.5 py-2.5 border-b border-border text-xs font-extrabold text-foreground">
            {isHi ? `${officer?.block || ''} ब्लॉक की ग्राम पंचायतें` : `Gram Panchayats in ${officer?.block || 'Block'}`}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/60 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 px-3">{isHi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'कुल' : 'Total'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'लंबित' : 'Pending'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'प्रगति' : 'In Progress'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'हल' : 'Resolved'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'निस्तारण दर' : 'Rate %'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {panchayats.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">{isHi ? 'कोई डेटा नहीं।' : 'No Panchayat activity yet.'}</td></tr>
                ) : [...panchayats]
                  .sort((a, b) => {
                    const ra = a.total > 0 ? a.resolved / a.total : 0;
                    const rb = b.total > 0 ? b.resolved / b.total : 0;
                    return rb - ra;
                  })
                  .map((p, idx) => {
                    const rate = p.total > 0 ? Math.round((p.resolved / p.total) * 100) : 0;
                    return (
                      <tr key={p._id || 'x'} className="hover:bg-secondary/30">
                        <td className="py-2 px-3 font-bold text-foreground">
                          <span className="text-[10px] text-muted-foreground mr-1.5">#{idx + 1}</span>
                          {p._id || (isHi ? 'अनाम' : 'Unnamed')}
                        </td>
                        <td className="py-2 px-3 text-center font-bold">{p.total}</td>
                        <td className="py-2 px-3 text-center text-amber-600 font-bold">{p.submitted}</td>
                        <td className="py-2 px-3 text-center text-sky-600 font-bold">{p.inProgress}</td>
                        <td className="py-2 px-3 text-center text-emerald-600 font-bold">{p.resolved}</td>
                        <td className="py-2 px-3 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${rate >= 70 ? 'bg-emerald-500/15 text-emerald-700' : rate >= 40 ? 'bg-amber-500/15 text-amber-700' : 'bg-rose-500/15 text-rose-700'}`}>
                            {rate}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'complaints' && (() => {
        const withAge = complaints.map((c) => ({
          ...c,
          isOverdue: Boolean(c.isEscalated),
        }));
        const overdueCount = withAge.filter((c) => c.isOverdue).length;
        const visibleComplaints = escalatedOnly ? withAge.filter((c) => c.isOverdue) : withAge;
        return (
          <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
              <span className="text-xs font-extrabold uppercase text-foreground">
                {isHi ? `ब्लॉक शिकायतें (${visibleComplaints.length})` : `Block Complaints (${visibleComplaints.length})`}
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
                {isHi ? `अतिदेय 7d+ (${overdueCount})` : `Overdue 7d+ (${overdueCount})`}
              </button>
            </div>
            {visibleComplaints.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई शिकायत नहीं।' : 'No complaints.'}</div>
            ) : visibleComplaints.map((c) => (
              <div key={c._id} className="p-3 rounded-xl border border-border bg-secondary/15 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {c.ticketId} · {c.village} · {c.category}
                      {c.isOverdue && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[9px] font-extrabold uppercase">7d+</span>
                      )}
                      {c.escalationLevel > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[9px] font-extrabold uppercase">
                          {c.escalationLevel >= 2 ? 'SLA: District' : 'SLA: Block'}
                        </span>
                      )}
                      {c.reopenCount > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 text-[9px] font-extrabold uppercase">
                          Reopened ×{c.reopenCount}
                        </span>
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
                    placeholder={isHi ? 'BDO अधिकारी टिप्पणी लिखें...' : 'Write BDO remark / action note...'}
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

      {activeTab === 'works' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {works.length === 0 ? (
            <div className="col-span-2 bg-card p-6 rounded-xl border border-border text-center text-xs text-muted-foreground">{isHi ? 'कोई विकास कार्य नहीं।' : 'No works recorded.'}</div>
          ) : works.map((w) => {
            const gallery = Array.from(new Set([...(Array.isArray(w.photos) ? w.photos : []), ...(w.imageUrl ? [w.imageUrl] : [])].filter(Boolean)));
            return (
              <div key={w._id} className="bg-card p-3 rounded-xl border border-border space-y-2">
                <div className="flex justify-between text-xs font-bold text-foreground gap-2">
                  <span className="truncate">{w.title}</span>
                  <span className="text-emerald-600 shrink-0">₹{Number(w.budget || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[11px] text-muted-foreground">{w.village} · {w.wardNumber} · {w.progress || 0}% ({statusLabel(w.status)})</div>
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
                <div className="flex items-center gap-1.5 flex-wrap">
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

      {activeTab === 'schemes' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2 shadow-xs">
          <div className="text-xs font-extrabold uppercase text-foreground border-b border-border/60 pb-2">
            {isHi ? `ब्लॉक योजना / CSC आवेदन (${cscApps.length})` : `Block Schemes & CSC Applications (${cscApps.length})`}
          </div>
          {cscApps.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई आवेदन दर्ज नहीं है।' : 'No CSC / scheme applications in this block yet.'}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cscApps.map((app) => (
                <div key={app._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{app.schemeOrCrop}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{app.citizenName} · {app.village || '—'}</div>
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
                            loadBlock();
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
            </div>
          )}
        </div>
      )}

      {activeTab === 'inspections' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {isHi ? `BDO फील्ड निरीक्षण लॉग (${inspections.length})` : `BDO Field Inspection Visit Log (${inspections.length})`}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {isHi ? 'ग्राम पंचायतों के औचक निरीक्षण, स्कूल/आंगनवाड़ी व विकास कार्यों की रिपोर्ट दर्ज करें।' : 'Record site visits, school/anganwadi checks, and follow-up actions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInspectionOpen((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-700 cursor-pointer shrink-0"
            >
              <Plus size={13} /> {isHi ? 'निरीक्षण दर्ज करें' : 'Log Visit'}
            </button>
          </div>

          {inspectionOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inspectionForm.village.trim() || !inspectionForm.findings.trim()) {
                  return toast.error(isHi ? 'पंचायत और निरीक्षण विवरण आवश्यक है' : 'Panchayat and findings are required');
                }
                try {
                  setSavingInspection(true);
                  await api.post('/complaints/inspections', inspectionForm);
                  toast.success(isHi ? 'निरीक्षण रिपोर्ट दर्ज हुई' : 'Inspection visit logged');
                  setInspectionForm({ village: '', inspectionType: 'Vikas Karya', visitDate: new Date().toISOString().split('T')[0], rating: 'Satisfactory', findings: '', actionRequired: '', photo: '' });
                  setInspectionOpen(false);
                  loadBlock();
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Failed to save inspection');
                } finally {
                  setSavingInspection(false);
                }
              }}
              className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  list="block-panchayat-list"
                  value={inspectionForm.village}
                  onChange={(e) => setInspectionForm((p) => ({ ...p, village: e.target.value }))}
                  placeholder={isHi ? 'ग्राम पंचायत का नाम' : 'Gram Panchayat Name'}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                />
                <datalist id="block-panchayat-list">
                  {panchayats.map((p) => <option key={p._id} value={p._id} />)}
                </datalist>
                <select
                  value={inspectionForm.inspectionType}
                  onChange={(e) => setInspectionForm((p) => ({ ...p, inspectionType: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                >
                  <option value="Vikas Karya">Vikas Karya</option>
                  <option value="School / Anganwadi">School / Anganwadi</option>
                  <option value="Panchayat Bhawan">Panchayat Bhawan</option>
                  <option value="Sanitation / Water">Sanitation / Water</option>
                  <option value="PDS / Ration">PDS / Ration</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="date"
                  value={inspectionForm.visitDate}
                  onChange={(e) => setInspectionForm((p) => ({ ...p, visitDate: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                />
                <select
                  value={inspectionForm.rating}
                  onChange={(e) => setInspectionForm((p) => ({ ...p, rating: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                >
                  <option value="Satisfactory">Satisfactory</option>
                  <option value="Needs Improvement">Needs Improvement</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={inspectionForm.findings}
                onChange={(e) => setInspectionForm((p) => ({ ...p, findings: e.target.value }))}
                placeholder={isHi ? 'निरीक्षण में क्या पाया गया (Findings)...' : 'Field observation & findings...'}
                className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
              />
              <input
                type="text"
                value={inspectionForm.actionRequired}
                onChange={(e) => setInspectionForm((p) => ({ ...p, actionRequired: e.target.value }))}
                placeholder={isHi ? 'प्रस्तावित कार्यवाही / निर्देश (वैकल्पिक)' : 'Action required / follow-up (optional)'}
                className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="px-2.5 py-1 rounded-lg border border-dashed border-border bg-background text-[11px] font-semibold cursor-pointer">
                  📷 {uploadingPhoto ? (isHi ? 'फोटो अपलोड हो रही...' : 'Uploading photo...') : (inspectionForm.photo ? (isHi ? '✓ फोटो संलग्न' : '✓ Photo Attached') : (isHi ? 'निरीक्षण फोटो अपलोड करें' : 'Attach Site Photo'))}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setUploadingPhoto(true);
                        const fd = new FormData();
                        fd.append('images', await compressImageFile(file));
                        const up = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                        setInspectionForm((p) => ({ ...p, photo: up.data?.urls?.[0] || '' }));
                      } catch {
                        toast.error('Photo upload failed');
                      } finally {
                        setUploadingPhoto(false);
                      }
                    }}
                  />
                </label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setInspectionOpen(false)} className="px-3 py-1 rounded-lg border border-border text-xs font-semibold cursor-pointer">
                    {isHi ? 'रद्द करें' : 'Cancel'}
                  </button>
                  <button type="submit" disabled={savingInspection || uploadingPhoto} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                    {savingInspection ? (isHi ? 'सहेज रहे हैं...' : 'Saving...') : (isHi ? 'लॉग सहेजें' : 'Save Inspection')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {inspections.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'अभी कोई निरीक्षण विज़िट दर्ज नहीं है।' : 'No field inspection visits logged yet.'}
            </div>
          ) : (
            <div className="space-y-2">
              {inspections.map((ins) => (
                <div key={ins._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-foreground">{ins.village}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-secondary text-foreground">{ins.inspectionType}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        ins.rating === 'Satisfactory' ? 'bg-emerald-500/15 text-emerald-700' :
                        ins.rating === 'Critical' ? 'bg-rose-500/15 text-rose-700' : 'bg-amber-500/15 text-amber-700'
                      }`}>{ins.rating}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{new Date(ins.visitDate).toLocaleDateString('en-IN')}</span>
                  </div>
                  <p className="text-xs text-foreground">{ins.findings}</p>
                  {ins.photo && (
                    <a href={ins.photo} target="_blank" rel="noreferrer" className="inline-block">
                      <img src={ins.photo} alt="Inspection" className="w-24 h-16 object-cover rounded-lg border border-border" />
                    </a>
                  )}
                  {ins.actionRequired && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                      {isHi ? 'निर्देश:' : 'Action:'} {ins.actionRequired}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'officers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {officers.length === 0 ? (
            <div className="col-span-full bg-card p-6 rounded-xl border border-border text-center text-xs text-muted-foreground">{isHi ? 'कोई अधिकारी नहीं।' : 'No officers assigned.'}</div>
          ) : officers.map((o) => (
            <div key={o._id} className="bg-card p-2.5 rounded-xl border border-border">
              <div className="text-xs font-bold text-foreground">{o.name || o.email}</div>
              <div className="text-[10px] font-extrabold text-emerald-600 uppercase">{roleLabel(o.role)}</div>
              <div className="text-[11px] text-muted-foreground">{[o.village, o.wardNumber].filter(Boolean).join(' · ')}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <form onSubmit={handlePublishNotice} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2">
            <h3 className="text-xs font-extrabold uppercase text-foreground">{isHi ? 'ब्लॉक सूचना / कारण बताओ नोटिस' : 'Publish Block Notice / Show-Cause'}</h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg border border-border bg-background font-semibold">
                <option value="notice">{isHi ? 'ब्लॉक सूचना' : 'Block Notice'}</option>
                <option value="show_cause">{isHi ? 'कारण बताओ चेतावनी' : 'Show-Cause Warning'}</option>
              </select>
              <input type="text" list="block-panchayat-list" value={noticeVillage} onChange={(e) => setNoticeVillage(e.target.value)} placeholder={isHi ? 'पंचायत (वैकल्पिक)' : 'Panchayat (optional)'} className="px-2 py-1.5 text-xs rounded-lg border border-border bg-background" />
            </div>
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder={isHi ? 'शीर्षक' : 'Notice title'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <textarea rows={3} value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} placeholder={isHi ? 'विवरण लिखें...' : 'Official block notice...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'समाप्ति तिथि *' : 'Expiry Date *'}</label>
              <input type="date" value={noticeExpiry} min={new Date().toISOString().split('T')[0]} onChange={(e) => setNoticeExpiry(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            </div>
            <button type="submit" disabled={publishing} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Send className="w-3.5 h-3.5" /> {publishing ? (isHi ? 'जारी हो रहा...' : 'Publishing...') : (isHi ? 'प्रकाशित करें' : 'Publish')}
            </button>
          </form>
          <div className="lg:col-span-7 space-y-2">
            {notices.map((n) => (
              <div key={n._id} className="bg-card p-2.5 rounded-xl border border-border flex justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-foreground">{n.title}</div>
                  <div className="text-[11px] text-muted-foreground">{n.content}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmState({
                    open: true,
                    title: isHi ? 'सूचना हटाएं?' : 'Delete Block Notice?',
                    message: isHi ? `क्या आप "${n.title}" को हटाना चाहते हैं?` : `Permanently delete "${n.title}"?`,
                    onConfirm: async () => {
                      await api.delete(`/complaints/notices/${n._id}`);
                      toast.success(isHi ? 'सूचना हटाई गई' : 'Notice deleted');
                      loadBlock();
                    },
                  })}
                  className="p-1 text-rose-600 cursor-pointer"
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
        const blockScope = officer?.block ? `${officer.block}${officer?.district ? `, ${officer.district}` : ''}` : (isHi ? 'सभी ब्लॉक' : 'All Blocks');
        return (
          <RoleDashboardView
            title={isHi ? 'ब्लॉक (BDO) डैशबोर्ड' : 'Block Officer (BDO) Dashboard'}
            subtitle={blockScope}
            completionPct={resRate}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'विकास कार्य' : 'Vikas Karya', value: works.length, tone: 'text-sky-600', hint: `${stats.panchayatCount || panchayats.length} ${isHi ? 'पंचायतें' : 'panchayats'}`, onClick: () => setActiveTab('works') },
            ]}
            recentTitle={isHi ? 'ताज़ा ब्लॉक शिकायतें' : 'Recent Block Complaints'}
            recentItems={complaints.slice(0, 5).map((c) => ({
              id: c._id,
              title: `${c.ticketId || c._id} — ${c.village || (isHi ? 'ग्राम पंचायत' : 'Gram Panchayat')}`,
              meta: `${c.category || '—'} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}`,
              badge: statusLabel(c.status),
              onClick: () => setActiveTab('complaints'),
            }))}
            highlights={[
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%` },
              { label: isHi ? 'सक्रिय ब्लॉक सूचनाएं' : 'Active Block Notices', value: notices.length },
              { label: isHi ? 'विकास कार्य' : 'Active Works', value: works.length },
              { label: isHi ? 'पंचायत अधिकारी' : 'Block Officers', value: stats.officerCount || officers.length },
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
                      {isHi ? 'ब्लॉक विकास कार्य प्रगति' : 'Block Vikas Karya Progress'}
                    </h4>
                    <button type="button" onClick={() => setActiveTab('works')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                      {isHi ? 'सभी कार्य →' : 'All Works →'}
                    </button>
                  </div>
                  {works.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई विकास कार्य दर्ज नहीं' : 'No development works logged'}</p>
                  ) : (
                    <div className="space-y-2">
                      {works.slice(0, 4).map((w) => (
                        <div key={w._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold gap-2">
                            <span className="text-foreground truncate">{w.title}</span>
                            <span className="text-emerald-600 shrink-0">{w.progress || 0}%</span>
                          </div>
                          <div className="text-[10px] text-muted-foreground">{w.village} · ₹{Number(w.budget || 0).toLocaleString('en-IN')}</div>
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.min(100, w.progress || 0)}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                      {isHi ? 'ब्लॉक पंचायत सूची' : 'Block Panchayats'}
                    </h4>
                    <button type="button" onClick={() => setActiveTab('panchayats')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                      {isHi ? 'सभी देखें →' : 'View All →'}
                    </button>
                  </div>
                  {panchayats.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई पंचायत डेटा नहीं' : 'No panchayats found'}</p>
                  ) : (
                    <div className="space-y-2">
                      {panchayats.slice(0, 4).map((p) => (
                        <div key={p._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 flex items-center justify-between text-xs">
                          <span className="font-bold text-foreground truncate">{p._id}</span>
                          <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                            {p.resolved || 0}/{p.total || 0} {isHi ? 'हल' : 'resolved'}
                          </span>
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
            title={isHi ? 'ब्लॉक विश्लेषण' : 'Block Analytics'}
            subtitle={officer?.block ? `${officer.block}${officer?.district ? `, ${officer.district}` : ''}` : (isHi ? 'सभी ब्लॉक' : 'All Blocks')}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'विकास कार्य' : 'Vikas Karya', value: works.length, tone: 'text-sky-600', hint: `${stats.panchayatCount || panchayats.length} ${isHi ? 'पंचायतें' : 'panchayats'}`, onClick: () => setActiveTab('works') },
            ]}
            barData={barData}
            barTitle={isHi ? 'ग्राम पंचायतवार शिकायतें' : 'Complaints by Gram Panchayat'}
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
          { key: 'village', label: isHi ? 'ग्राम पंचायत' : 'Gram Panchayat', accessor: (r) => r.village || '—' },
          { key: 'category', label: isHi ? 'श्रेणी' : 'Category', accessor: (r) => r.category || '—' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status', accessor: (r) => statusLabel(r.status) },
          { key: 'createdAt', label: isHi ? 'तिथि' : 'Date', accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—') },
        ];
        return (
          <RoleReportsView
            title={isHi ? 'ब्लॉक रिपोर्ट' : 'Block Reports'}
            subtitle={officer?.block ? `${officer.block}${officer?.district ? `, ${officer.district}` : ''}` : (isHi ? 'सभी ब्लॉक' : 'All Blocks')}
            filename={`block-report-${(officer?.block || 'all').toLowerCase().replace(/\s+/g, '-')}`}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'विकास कार्य' : 'Vikas Karya', value: works.length, tone: 'text-sky-600', hint: `${stats.panchayatCount || panchayats.length} ${isHi ? 'पंचायतें' : 'panchayats'}`, onClick: () => setActiveTab('works') },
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
      consoleTitle={isHi ? 'ब्लॉक (BDO) पैनल' : 'Block Officer (BDO)'}
      sectionLabel={isHi ? 'ब्लॉक प्रबंधन' : 'Block Console'}
      locationTitle={officer?.block || (isHi ? 'ब्लॉक असाइन नहीं' : 'All Blocks')}
      locationSub={[officer?.district, officer?.state].filter(Boolean).join(', ')}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={loadBlock}
      loading={loading}
      extraFooterLink={{ to: '/panchayat', label: isHi ? 'पब्लिक पंचायत पोर्टल' : 'Public Portal' }}
      avatarLetter={officer?.name || 'B'}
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

export default BlockPanel;
