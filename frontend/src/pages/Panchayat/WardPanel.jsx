import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck, CheckCircle2, Clock, AlertCircle, ExternalLink, Megaphone, Search, RefreshCw,
  LayoutDashboard, BarChart3, FileSpreadsheet, Hammer, Plus, ClipboardList
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const STATUS_BADGE = {
  Submitted: 'bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300',
  'In Progress': 'bg-sky-500/10 text-sky-700 border-sky-500/30 dark:text-sky-300',
  Resolved: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
};

const WardPanel = ({ standalone = true }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const statusLabel = (s) => {
    if (!isHi) return s;
    if (s === 'Submitted') return 'लंबित';
    if (s === 'In Progress') return 'प्रगति पर';
    if (s === 'Resolved') return 'निस्तारित';
    return s;
  };
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [officer, setOfficer] = useState(null);
  const [needsAssignment, setNeedsAssignment] = useState(false);
  const [stats, setStats] = useState({ total: 0, submitted: 0, inProgress: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);
  const [works, setWorks] = useState([]);
  const [surveys, setSurveys] = useState([]);
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyForm, setSurveyForm] = useState({
    headName: '',
    mobile: '',
    familyMembers: 4,
    rationCardType: 'PHH',
    schemes: ['PM Awas'],
    eligibilityStatus: 'Eligible',
    remarks: '',
  });
  const [savingSurvey, setSavingSurvey] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [verifyRemarks, setVerifyRemarks] = useState({});
  const [verifyingId, setVerifyingId] = useState(null);
  const [newIssueOpen, setNewIssueOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState('Water / Handpump');
  const [issueDesc, setIssueDesc] = useState('');
  const [issueCitizenName, setIssueCitizenName] = useState('');
  const [savingIssue, setSavingIssue] = useState(false);

  const loadWard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/complaints/my-panchayat');
      const off = res.data?.officer || null;
      setOfficer(off);
      setNeedsAssignment(Boolean(res.data?.needsAssignment));
      setStats(res.data?.stats || { total: 0, submitted: 0, inProgress: 0, resolved: 0 });
      const list = res.data?.data || [];
      setComplaints(list);
      setNotices(res.data?.notices || []);
      if (off?.village) {
        const [wRes, sRes] = await Promise.all([
          api.get(`/complaints/works?village=${encodeURIComponent(off.village)}`).catch(() => ({ data: { data: [] } })),
          api.get('/complaints/ward-surveys').catch(() => ({ data: { data: [] } })),
        ]);
        setWorks(wRes.data?.data || []);
        setSurveys(sRes.data?.data || []);
      }
      const r = {};
      list.forEach((c) => { r[c._id] = c.wardVerification?.remark || ''; });
      setVerifyRemarks(r);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'वार्ड पैनल लोड नहीं हो सका' : 'Failed to load Ward Member Panel'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = isHi ? 'वार्ड सदस्य पैनल | ग्राम साथी' : 'Ward Member Panel | GramSathi';
    const t = setTimeout(() => { loadWard(); }, 0);
    return () => clearTimeout(t);
  }, [loadWard, isHi]);

  const handleVerify = async (id) => {
    try {
      setVerifyingId(id);
      await api.put(`/complaints/${id}/ward-verify`, {
        remark: verifyRemarks[id] || (isHi ? 'वार्ड सदस्य द्वारा स्थलीय जांच पूर्ण' : 'Site inspected & verified by Ward Member'),
      });
      toast.success(isHi ? 'स्थलीय सत्यापन ग्राम प्रधान व सचिव को भेजा गया!' : 'Ground verification submitted to Pradhan & Sachiv!');
      loadWard();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'सत्यापन विफल रहा' : 'Verification failed'));
    } finally {
      setVerifyingId(null);
    }
  };

  const filteredComplaints = complaints.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.ticketId || '').toLowerCase().includes(q) ||
      (c.category || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q)
    );
  });

  const navItems = [
    { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'complaints', label: isHi ? 'शिकायत सत्यापन' : 'Ground Verification', count: stats.total, icon: ShieldCheck },
    { id: 'works', label: isHi ? 'वार्ड विकास कार्य' : 'Vikas Karya', count: works.length, icon: Hammer },
    { id: 'surveys', label: isHi ? 'लाभार्थी सर्वे' : 'Beneficiary Survey', count: surveys.length, icon: ClipboardList },
    { id: 'notices', label: isHi ? 'पंचायत सूचनाएं' : 'Panchayat Notices', count: notices.length, icon: Megaphone },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
  ];

  const categoryCounts = complaints.reduce((acc, c) => {
    const key = c.category || (isHi ? 'अन्य' : 'Other');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const barData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));
  const pieData = [
    { name: isHi ? 'लंबित' : 'Submitted', value: stats.submitted },
    { name: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress },
    { name: isHi ? 'निस्तारित' : 'Resolved', value: stats.resolved },
  ];

  const drillToComplaints = (status) => {
    setStatusFilter(status);
    setActiveTab('complaints');
  };

  const wardKpis = [
    { label: isHi ? 'वार्ड की शिकायतें' : 'Ward Issues', value: stats.total, tone: 'text-violet-600', onClick: () => drillToComplaints('all') },
    { label: isHi ? 'लंबित' : 'Submitted', value: stats.submitted, tone: 'text-amber-600', onClick: () => drillToComplaints('Submitted') },
    { label: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress, tone: 'text-sky-600', onClick: () => drillToComplaints('In Progress') },
    { label: isHi ? 'निस्तारित' : 'Resolved', value: stats.resolved, tone: 'text-emerald-600', onClick: () => drillToComplaints('Resolved') },
  ];

  const embeddedHeader = (
    <div className="bg-card rounded-xl border border-border px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-foreground leading-tight">
            {isHi ? `वार्ड सदस्य पैनल${officer?.wardNumber ? ` (${officer.wardNumber})` : ''}` : `Ward Panel${officer?.wardNumber ? ` (${officer.wardNumber})` : ''}`}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {officer?.village ? `${officer.village}${officer?.district ? `, ${officer.district}` : ''}` : (isHi ? 'सभी वार्ड (एडमिन व्यू)' : 'All Wards (Admin View)')}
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
          onClick={loadWard}
          className="p-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground cursor-pointer"
          title={isHi ? 'ताज़ा करें' : 'Refresh'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );

  const body = (
    <div className="space-y-2.5">
      {!standalone && embeddedHeader}
      {needsAssignment && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
          <span>
            {isHi
              ? 'आपका वार्ड/गाँव अभी प्रोफ़ाइल में सेट नहीं है। पहले प्रोफ़ाइल में अपना गाँव व वार्ड नंबर सेव करें।'
              : 'Your Ward Member account has no Village/Ward assigned yet. Update your Profile first.'}
          </span>
          <button type="button" onClick={() => navigate('/profile')} className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] shrink-0 cursor-pointer">
            {isHi ? 'प्रोफ़ाइल खोलें' : 'Open Profile'}
          </button>
        </div>
      )}

      {/* KPI Row (shown on operational tabs; Dashboard/Analytics render their own rich KPIs) */}
      {activeTab !== 'dashboard' && activeTab !== 'analytics' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: isHi ? 'वार्ड की शिकायतें' : 'Ward Issues', value: stats.total, icon: AlertCircle, tone: 'bg-violet-500/10 text-violet-600', status: 'all' },
          { label: isHi ? 'लंबित' : 'Pending', value: stats.submitted, icon: AlertCircle, tone: 'bg-amber-500/10 text-amber-600', status: 'Submitted' },
          { label: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress, icon: Clock, tone: 'bg-sky-500/10 text-sky-600', status: 'In Progress' },
          { label: isHi ? 'निस्तारित' : 'Resolved', value: stats.resolved, icon: CheckCircle2, tone: 'bg-emerald-500/10 text-emerald-600', status: 'Resolved' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => drillToComplaints(k.status)}
              className="bg-card p-2.5 rounded-xl border border-border flex items-center gap-2.5 shadow-xs cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${k.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">{k.label}</p>
                <p className="text-lg font-black text-foreground leading-tight">{k.value}</p>
              </div>
            </button>
          );
        })}
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="bg-card rounded-xl border border-border p-3 shadow-xs space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isHi ? 'टिकट ID या समस्या खोजें...' : 'Search by Ticket ID or issue...'}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground font-semibold cursor-pointer"
            >
              <option value="all">{isHi ? 'सभी स्थिति' : 'All Statuses'}</option>
              <option value="Submitted">{isHi ? 'लंबित' : 'Submitted'}</option>
              <option value="In Progress">{isHi ? 'प्रगति पर' : 'In Progress'}</option>
              <option value="Resolved">{isHi ? 'निस्तारित' : 'Resolved'}</option>
            </select>
            <button
              type="button"
              onClick={() => setNewIssueOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {isHi ? 'समस्या दर्ज करें' : 'Log Citizen Issue'}
            </button>
          </div>

          {newIssueOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!issueDesc.trim()) return;
                try {
                  setSavingIssue(true);
                  await api.post('/complaints', {
                    category: issueCategory,
                    description: issueDesc.trim(),
                    reporterName: issueCitizenName.trim() || (officer?.name ? `${officer.name} (Ward Member)` : 'Ward Member'),
                    village: officer?.village || '',
                    block: officer?.block || '',
                    district: officer?.district || '',
                    state: officer?.state || '',
                    wardNumber: officer?.wardNumber || '',
                  });
                  toast.success(isHi ? 'वार्ड समस्या दर्ज हो गई!' : 'Ward issue logged!');
                  setIssueDesc('');
                  setIssueCitizenName('');
                  setNewIssueOpen(false);
                  loadWard();
                } catch (err) {
                  toast.error(err.response?.data?.message || (isHi ? 'दर्ज नहीं हो सकी' : 'Failed to log issue'));
                } finally {
                  setSavingIssue(false);
                }
              }}
              className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/30 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select value={issueCategory} onChange={(e) => setIssueCategory(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border">
                  <option value="Water / Handpump">{isHi ? 'पेयजल / हैंडपंप' : 'Water / Handpump'}</option>
                  <option value="Road / Kharanja">{isHi ? 'सड़क / खड़ंजा' : 'Road / Kharanja'}</option>
                  <option value="Electricity / Streetlight">{isHi ? 'बिजली / स्ट्रीटलाइट' : 'Electricity / Streetlight'}</option>
                  <option value="Sanitation / Nali">{isHi ? 'सफाई / नाली' : 'Sanitation / Nali'}</option>
                </select>
                <input
                  type="text"
                  value={issueCitizenName}
                  onChange={(e) => setIssueCitizenName(e.target.value)}
                  placeholder={isHi ? 'ग्रामीण का नाम (वैकल्पिक)' : 'Villager name (optional)'}
                  className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={issueDesc}
                  onChange={(e) => setIssueDesc(e.target.value)}
                  placeholder={isHi ? 'समस्या का विवरण लिखें...' : 'Describe the ward issue...'}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border"
                  required
                />
                <button type="submit" disabled={savingIssue} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  {savingIssue ? '...' : (isHi ? 'दर्ज करें' : 'Submit')}
                </button>
              </div>
            </form>
          )}

          {filteredComplaints.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'आपके वार्ड में अभी कोई शिकायत नहीं है।' : 'No complaints assigned to your ward right now.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredComplaints.map((c) => (
                <div key={c._id} className="rounded-xl border border-border bg-secondary/15 p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">{c.ticketId}</span>
                        <span className="text-xs font-bold text-foreground">{c.category}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${STATUS_BADGE[c.status] || STATUS_BADGE.Submitted}`}>{statusLabel(c.status)}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{c.village}{c.wardNumber ? ` · ${c.wardNumber}` : ''}</p>
                    </div>
                    {c.gps?.lat && c.gps?.lng && (
                      <a href={`https://www.google.com/maps?q=${c.gps.lat},${c.gps.lng}`} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-sky-600 inline-flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> {isHi ? 'मैप' : 'Map'}
                      </a>
                    )}
                  </div>

                  <p className="text-xs text-foreground">{c.description}</p>

                  {c.wardVerification?.verified && (
                    <div className="text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2.5 py-1.5 rounded-lg border border-emerald-500/20">
                      <strong>{isHi ? 'सत्यापित:' : 'Verified:'}</strong> {c.wardVerification.remark}
                    </div>
                  )}

                  <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={verifyRemarks[c._id] ?? ''}
                      onChange={(e) => setVerifyRemarks((prev) => ({ ...prev, [c._id]: e.target.value }))}
                      placeholder={isHi ? 'ग्राम प्रधान / सचिव के लिए स्थलीय जांच टिप्पणी...' : 'Enter ground inspection note for Pradhan / Sachiv...'}
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground"
                    />
                    <button
                      type="button"
                      disabled={verifyingId === c._id}
                      onClick={() => handleVerify(c._id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {c.wardVerification?.verified
                        ? (isHi ? 'सत्यापन अपडेट करें' : 'Update Verification')
                        : (isHi ? 'साइट सत्यापित करें' : 'Mark Site Verified')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'works' && (
        <div className="bg-card rounded-xl border border-border p-3 shadow-xs space-y-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
            {isHi ? `वार्ड व पंचायत विकास कार्य (${works.length})` : `Ward & Panchayat Vikas Karya (${works.length})`}
          </div>
          {works.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई विकास कार्य दर्ज नहीं है।' : 'No development works logged yet.'}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {works.map((w) => {
                const gallery = Array.from(new Set([...(Array.isArray(w.photos) ? w.photos : []), ...(w.imageUrl ? [w.imageUrl] : [])].filter(Boolean)));
                return (
                  <div key={w._id} className="p-3 rounded-xl border border-border bg-secondary/15 space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-foreground gap-2">
                      <span className="truncate">{w.title}</span>
                      <span className="text-emerald-600 shrink-0">₹{Number(w.budget || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">{w.wardNumber || w.category} · {w.progress || 0}% ({w.status})</div>
                    <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600" style={{ width: `${w.progress || 0}%` }} />
                    </div>
                    {gallery.length > 0 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                        {gallery.map((imgUrl, idx) => (
                          <a key={imgUrl + idx} href={imgUrl} target="_blank" rel="noreferrer" className="shrink-0 w-10 h-10 rounded-lg overflow-hidden border border-border">
                            <img src={imgUrl} alt={`${w.title} ${idx + 1}`} className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'surveys' && (
        <div className="bg-card rounded-xl border border-border p-3 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {isHi ? `वार्ड परिवार / लाभार्थी सर्वे (${surveys.length})` : `Ward Household & Beneficiary Survey (${surveys.length})`}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {isHi ? 'PM आवास, पेंशन, राशन कार्ड व आयुष्मान पात्रता सर्वे रिकॉर्ड करें।' : 'Log household eligibility for PM Awas, Pension, Ration Card & Ayushman.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSurveyOpen((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-700 cursor-pointer shrink-0"
            >
              <Plus size={13} /> {isHi ? 'नया सर्वे जोड़ें' : 'Add Household'}
            </button>
          </div>

          {surveyOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!surveyForm.headName.trim()) return toast.error(isHi ? 'मुखिया का नाम लिखें' : 'Head of household name required');
                try {
                  setSavingSurvey(true);
                  await api.post('/complaints/ward-surveys', surveyForm);
                  toast.success(isHi ? 'परिवार सर्वे दर्ज हुआ' : 'Household survey saved');
                  setSurveyForm({ headName: '', mobile: '', familyMembers: 4, rationCardType: 'PHH', schemes: ['PM Awas'], eligibilityStatus: 'Eligible', remarks: '' });
                  setSurveyOpen(false);
                  loadWard();
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Failed to save survey');
                } finally {
                  setSavingSurvey(false);
                }
              }}
              className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  value={surveyForm.headName}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, headName: e.target.value }))}
                  placeholder={isHi ? 'परिवार के मुखिया का नाम' : 'Head of Household Name'}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                />
                <input
                  type="text"
                  value={surveyForm.mobile}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, mobile: e.target.value }))}
                  placeholder={isHi ? 'मोबाइल नंबर' : 'Mobile Number'}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={surveyForm.familyMembers}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, familyMembers: Number(e.target.value) || 1 }))}
                  placeholder={isHi ? 'सदस्य संख्या' : 'Family Members'}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                />
                <select
                  value={surveyForm.rationCardType}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, rationCardType: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                >
                  <option value="AAY">AAY (Antyodaya)</option>
                  <option value="PHH">PHH (Patra Grihasthi)</option>
                  <option value="APL">APL</option>
                  <option value="None">No Ration Card</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['PM Awas', 'Old Age Pension', 'Widow Pension', 'Kisan Samman', 'Ayushman Card', 'Shauchalay'].map((sc) => {
                  const active = surveyForm.schemes.includes(sc);
                  return (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setSurveyForm((p) => ({
                        ...p,
                        schemes: active ? p.schemes.filter((x) => x !== sc) : [...p.schemes, sc],
                      }))}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                        active ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-background text-muted-foreground border-border'
                      }`}
                    >
                      {sc}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={surveyForm.eligibilityStatus}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, eligibilityStatus: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                >
                  <option value="Eligible">Eligible</option>
                  <option value="Enrolled">Enrolled</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Not Eligible">Not Eligible</option>
                </select>
                <input
                  type="text"
                  value={surveyForm.remarks}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, remarks: e.target.value }))}
                  placeholder={isHi ? 'टिप्पणी (जैसे कच्चा मकान / बीपीएल)' : 'Remarks (e.g. Kutcha house)'}
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSurveyOpen(false)} className="px-3 py-1 rounded-lg border border-border text-xs font-semibold cursor-pointer">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button type="submit" disabled={savingSurvey} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                  {savingSurvey ? (isHi ? 'सहेज रहे हैं...' : 'Saving...') : (isHi ? 'सर्वे सहेजें' : 'Save Survey')}
                </button>
              </div>
            </form>
          )}

          {surveys.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'अभी कोई परिवार सर्वे दर्ज नहीं है।' : 'No household surveys logged yet.'}
            </div>
          ) : (
            <div className="space-y-2">
              {surveys.map((sv) => (
                <div key={sv._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-foreground">{sv.headName}</span>
                      {sv.wardNumber && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-secondary text-foreground">{sv.wardNumber}</span>}
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300">
                        {sv.rationCardType} · {sv.familyMembers} {isHi ? 'सदस्य' : 'members'}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        sv.eligibilityStatus === 'Enrolled' ? 'bg-emerald-500/15 text-emerald-700' :
                        sv.eligibilityStatus === 'Eligible' ? 'bg-amber-500/15 text-amber-700' : 'bg-secondary text-muted-foreground'
                      }`}>
                        {sv.eligibilityStatus}
                      </span>
                    </div>
                    {sv.schemes?.length > 0 && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">{sv.schemes.join(' · ')}</p>
                    )}
                    {sv.remarks && <p className="text-[11px] text-muted-foreground">{sv.remarks}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={sv.eligibilityStatus}
                      onChange={async (e) => {
                        try {
                          await api.put(`/complaints/ward-surveys/${sv._id}`, { eligibilityStatus: e.target.value });
                          toast.success(isHi ? 'स्थिति अपडेट हुई' : 'Status updated');
                          loadWard();
                        } catch {
                          toast.error('Failed to update');
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-background border border-border text-[11px] font-semibold"
                    >
                      <option value="Eligible">Eligible</option>
                      <option value="Enrolled">Enrolled</option>
                      <option value="Pending Verification">Pending Verification</option>
                      <option value="Not Eligible">Not Eligible</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'notices' && (
        <div className="bg-card rounded-xl border border-border p-3 shadow-xs space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
            {isHi ? `पंचायत सूचनाएं (${notices.length})` : `Panchayat Notices (${notices.length})`}
          </h3>
          {notices.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'अभी कोई सक्रिय सूचना नहीं है।' : 'No active notices'}
            </div>
          ) : (
            notices.map((n) => (
              <div key={n._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-0.5">
                <h4 className="text-xs font-bold text-foreground">{n.title}</h4>
                <p className="text-[11px] text-muted-foreground">{n.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'dashboard' && (
        <RoleDashboardView
          title={isHi ? `वार्ड सदस्य डैशबोर्ड${officer?.wardNumber ? ` (${officer.wardNumber})` : ''}` : `Ward Member Dashboard${officer?.wardNumber ? ` (${officer.wardNumber})` : ''}`}
          subtitle={
            officer?.village
              ? `${officer.village}${officer?.wardNumber ? ` · ${officer.wardNumber}` : ''}${officer?.district ? `, ${officer.district}` : ''}`
              : (isHi ? 'वार्ड शिकायतों व सत्यापन का त्वरित अवलोकन' : 'Quick overview of ward complaints & field verification')
          }
          kpis={wardKpis}
          recentTitle={isHi ? 'ताज़ा वार्ड शिकायतें' : 'Recent Ward Complaints'}
          recentItems={complaints.slice(0, 5).map((c) => ({
            id: c._id,
            title: `${c.ticketId || ''} · ${c.category || (isHi ? 'शिकायत' : 'Complaint')}`,
            meta: `${c.village || ''}${c.description ? ` — ${c.description}` : ''}`,
            badge: statusLabel(c.status),
            onClick: () => setActiveTab('complaints'),
          }))}
          quickActions={[
            { label: isHi ? 'शिकायत सत्यापन' : 'Verify Complaints', onClick: () => setActiveTab('complaints') },
            { label: isHi ? 'विश्लेषण देखें' : 'View Analytics', onClick: () => setActiveTab('analytics') },
            { label: isHi ? 'रिपोर्ट डाउनलोड' : 'Download Reports', onClick: () => setActiveTab('reports') },
          ]}
          highlights={[
            {
              label: isHi ? 'साइट सत्यापित शिकायतें' : 'Site Verified Issues',
              value: complaints.filter((c) => c.wardVerification?.verified).length,
            },
            {
              label: isHi ? 'सत्यापन लंबित' : 'Pending Verification',
              value: complaints.filter((c) => !c.wardVerification?.verified).length,
            },
            {
              label: isHi ? 'सक्रिय पंचायत सूचनाएं' : 'Active Notices',
              value: notices.length,
            },
          ]}
          extraSections={(() => {
            const unverified = complaints.filter((c) => !c.wardVerification?.verified);
            return (
              <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    {isHi ? `साइट सत्यापन कतार (${unverified.length})` : `Field Site Verification Queue (${unverified.length})`}
                  </h4>
                  <button type="button" onClick={() => setActiveTab('complaints')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                    {isHi ? 'सत्यापन शुरू करें →' : 'Verify Now →'}
                  </button>
                </div>
                {unverified.length === 0 ? (
                  <p className="text-xs text-emerald-600 font-semibold py-3 text-center">
                    {isHi ? 'सभी वार्ड शिकायतें साइट-सत्यापित हो चुकी हैं!' : 'All ward complaints are site-verified!'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {unverified.slice(0, 4).map((c) => (
                      <div key={c._id} onClick={() => setActiveTab('complaints')} className="p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/20 hover:border-amber-500/50 cursor-pointer flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">{c.ticketId || c.category}</div>
                          <div className="text-[10px] text-muted-foreground truncate">{c.description || c.category}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-bold shrink-0">
                          {isHi ? 'लंबित' : 'Verify'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        />
      )}

      {activeTab === 'analytics' && (
        <RoleAnalyticsView
          title={isHi ? 'वार्ड सदस्य विश्लेषण' : 'Ward Member Analytics'}
          subtitle={
            officer?.village
              ? `${officer.village}${officer?.wardNumber ? ` · ${officer.wardNumber}` : ''}${officer?.district ? `, ${officer.district}` : ''}`
              : (isHi ? 'वार्ड शिकायतों व सत्यापन का विश्लेषण' : 'Ward complaints & verification analytics')
          }
          kpis={wardKpis}
          barTitle={isHi ? 'श्रेणीवार वार्ड शिकायतें' : 'Ward Issues by Category'}
          barData={barData}
          pieTitle={isHi ? 'स्थिति वितरण' : 'Status Distribution'}
          pieData={pieData}
        />
      )}

      {activeTab === 'reports' && (
        <RoleReportsView
          title={isHi ? 'वार्ड सदस्य रिपोर्ट' : 'Ward Member Reports'}
          subtitle={
            officer?.village
              ? `${officer.village}${officer?.wardNumber ? ` · ${officer.wardNumber}` : ''}${officer?.district ? `, ${officer.district}` : ''}`
              : (isHi ? 'सभी वार्ड शिकायतों की विस्तृत रिपोर्ट व निर्यात' : 'Detailed ward complaints report & export')
          }
          filename="ward-panel-report"
          kpis={wardKpis}
          columns={[
            { key: 'ticketId', label: isHi ? 'टिकट ID' : 'Ticket ID' },
            { key: 'category', label: isHi ? 'श्रेणी' : 'Category' },
            { key: 'village', label: isHi ? 'गाँव' : 'Village' },
            { key: 'status', label: isHi ? 'स्थिति' : 'Status', accessor: (r) => statusLabel(r.status) },
            {
              key: 'wardVerification',
              label: isHi ? 'वार्ड सत्यापन' : 'Ward Verification',
              accessor: (r) => (r.wardVerification?.verified ? (isHi ? 'सत्यापित' : 'Verified') : (isHi ? 'लंबित' : 'Pending')),
            },
            {
              key: 'createdAt',
              label: isHi ? 'तिथि' : 'Date',
              accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'),
            },
          ]}
          rows={complaints}
        />
      )}
    </div>
  );

  if (!standalone) return body;

  return (
    <ConsoleLayout
      consoleTitle={isHi ? `वार्ड सदस्य पैनल${officer?.wardNumber ? ` (${officer.wardNumber})` : ''}` : `Ward Panel${officer?.wardNumber ? ` (${officer.wardNumber})` : ''}`}
      sectionLabel={isHi ? 'वार्ड प्रबंधन' : 'Ward Console'}
      locationTitle={officer?.village || (isHi ? 'असाइन नहीं' : 'Unassigned')}
      locationSub={[officer?.wardNumber, officer?.district].filter(Boolean).join(' · ')}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={loadWard}
      loading={loading}
      extraFooterLink={{ to: '/panchayat', label: isHi ? 'पब्लिक पंचायत पोर्टल' : 'Public Portal' }}
      avatarLetter={officer?.name || 'W'}
    >
      {body}
    </ConsoleLayout>
  );
};

export default WardPanel;
