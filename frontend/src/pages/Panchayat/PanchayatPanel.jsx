import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PaginationBar from '../../components/common/PaginationBar';
import NotificationDropdown from '../../components/common/NotificationDropdown';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';
import { useTheme } from '../../components/ThemeProvider';
import { logout } from '../../redux/authSlice';
import {
  Building2, MessageSquareWarning, Megaphone, CheckCircle2, Clock,
  AlertCircle, Search, MapPin, Trash2, RefreshCw, ExternalLink, Send,
  Users, UserPlus, Hammer, FileSpreadsheet, Phone, ShieldCheck,
  TrendingUp, Plus, X, Download, Menu, Sun, Moon, LogOut, User, Home,
  LayoutDashboard, BarChart3, Camera, Calendar, Wallet, FileCheck2
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import { compressImageFile } from '../../utils/compressImage';

const STATUS_BADGE = {
  Submitted: 'bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300',
  'In Progress': 'bg-sky-500/10 text-sky-700 border-sky-500/30 dark:text-sky-300',
  Resolved: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
};

const PanchayatPanel = ({ standalone = false }) => {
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
    if (r === 'citizen' || r === 'user') return 'ग्रामवासी';
    if (r === 'provider') return 'सेवा प्रदाता';
    return r?.replace('_', ' ');
  };
  const { theme, setTheme } = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [officer, setOfficer] = useState(null);
  const [needsAssignment, setNeedsAssignment] = useState(false);
  const [stats, setStats] = useState({ total: 0, submitted: 0, inProgress: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);
  const [members, setMembers] = useState([]);
  const [works, setWorks] = useState([]);
  const [villagers, setVillagers] = useState([]);
  const [wardsList, setWardsList] = useState(['Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5']);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [wardFilter, setWardFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [villagerSearch, setVillagerSearch] = useState('');
  const [villagerRoleFilter, setVillagerRoleFilter] = useState('all');
  const [villagerWardFilter, setVillagerWardFilter] = useState('all');
  const [teamSearch, setTeamSearch] = useState('');
  const [teamRoleFilter, setTeamRoleFilter] = useState('all');

  // Inline complaint remarks & delete
  const [remarks, setRemarks] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteComplaintId, setDeleteComplaintId] = useState(null);

  // Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeVillage, setNoticeVillage] = useState('');
  const defaultNoticeExpiry = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  };
  const [noticeExpiry, setNoticeExpiry] = useState(defaultNoticeExpiry);
  const [publishing, setPublishing] = useState(false);

  // Team assign + Ward manager
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('ward_member');
  const [memberWard, setMemberWard] = useState('Ward 1');
  const [assigningMember, setAssigningMember] = useState(false);
  const [newWardName, setNewWardName] = useState('');
  const [savingWards, setSavingWards] = useState(false);

  // Vikas Karya form
  const [workTitle, setWorkTitle] = useState('');
  const [workCategory, setWorkCategory] = useState('Road / Kharanja');
  const [workBudget, setWorkBudget] = useState('');
  const [workProgress, setWorkProgress] = useState('25');
  const [workWard, setWorkWard] = useState('Ward 1');
  const [workDesc, setWorkDesc] = useState('');
  const [workGps, setWorkGps] = useState(null);
  const [workPhotos, setWorkPhotos] = useState([]);
  const [uploadingWorkPhotos, setUploadingWorkPhotos] = useState(false);
  const [savingWork, setSavingWork] = useState(false);
  const [updatingWorkId, setUpdatingWorkId] = useState(null);

  // Gram Sabha Meetings, Fund Ledger, Certificate/CSC Requests
  const [meetings, setMeetings] = useState([]);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [meetingVenue, setMeetingVenue] = useState('Panchayat Bhawan');
  const [meetingAgenda, setMeetingAgenda] = useState('');
  const [savingMeeting, setSavingMeeting] = useState(false);

  const [fundEntries, setFundEntries] = useState([]);
  const [fundSummary, setFundSummary] = useState({ totalGrants: 0, totalSpent: 0, balance: 0 });
  const [assets, setAssets] = useState([]);
  const [assetForm, setAssetForm] = useState({
    name: '',
    assetType: 'Handpump / Water',
    wardNumber: 'Ward 1',
    location: '',
    condition: 'Working',
  });
  const [savingAsset, setSavingAsset] = useState(false);
  const [fundType, setFundType] = useState('grant_received');
  const [fundTitle, setFundTitle] = useState('');
  const [fundSource, setFundSource] = useState('15th Finance Commission');
  const [fundAmount, setFundAmount] = useState('');
  const [fundFY, setFundFY] = useState('all');
  const [fundVoucherUrl, setFundVoucherUrl] = useState('');
  const [uploadingVoucher, setUploadingVoucher] = useState(false);
  const [savingFund, setSavingFund] = useState(false);

  const [certApps, setCertApps] = useState([]);
  const [certNotes, setCertNotes] = useState({});
  const [updatingCertId, setUpdatingCertId] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const loadPanel = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '25');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (wardFilter !== 'all') params.set('ward', wardFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const res = await api.get(`/complaints/my-panchayat?${params.toString()}`);
      const off = res.data?.officer || null;
      setOfficer(off);
      setNeedsAssignment(Boolean(res.data?.needsAssignment));
      setStats(res.data?.stats || { total: 0, submitted: 0, inProgress: 0, resolved: 0 });
      const list = res.data?.data || [];
      setComplaints(list);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: list.length });
      setNotices(res.data?.notices || []);
      setMembers(res.data?.members || []);

      const initialRemarks = {};
      list.forEach((c) => { initialRemarks[c._id] = c.officerRemark || ''; });
      setRemarks(initialRemarks);

      const wParams = new URLSearchParams();
      if (off?.village && ['panchayat_admin', 'sachiv'].includes(off.role)) wParams.set('village', off.village);

      const metaParams = new URLSearchParams();
      if (off?.state) metaParams.set('state', off.state);
      if (off?.district) metaParams.set('district', off.district);
      if (off?.village) metaParams.set('village', off.village);

      const [wRes, vRes, mRes, sabhaRes, fundsRes, cscRes, assetRes] = await Promise.all([
        api.get(`/complaints/works?${wParams.toString()}`).catch(() => ({ data: { data: [] } })),
        api.get('/complaints/villagers').catch(() => ({ data: { data: [] } })),
        api.get(`/complaints/meta?${metaParams.toString()}`).catch(() => ({ data: {} })),
        api.get(`/complaints/gram-sabha?${wParams.toString()}`).catch(() => ({ data: { data: [] } })),
        api.get(`/complaints/funds?${wParams.toString()}`).catch(() => ({ data: { data: [], summary: { totalGrants: 0, totalSpent: 0, balance: 0 } } })),
        api.get('/complaints/csc-applications').catch(() => ({ data: { data: [] } })),
        api.get(`/complaints/assets?${wParams.toString()}`).catch(() => ({ data: { data: [] } })),
      ]);

      setWorks(wRes.data?.data || []);
      setVillagers(vRes.data?.data || []);
      setMeetings(sabhaRes.data?.data || []);
      setFundEntries(fundsRes.data?.data || []);
      setFundSummary(fundsRes.data?.summary || { totalGrants: 0, totalSpent: 0, balance: 0 });
      setCertApps(cscRes.data?.data || []);
      setAssets(assetRes.data?.data || []);
      if (Array.isArray(mRes.data?.wards) && mRes.data.wards.length > 0) {
        setWardsList(mRes.data.wards);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'पंचायत पैनल लोड नहीं हो सका' : 'Failed to load Panchayat Panel'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, wardFilter, searchQuery, page]);

  useEffect(() => {
    document.title = isHi ? 'ग्राम प्रधान व पंचायत पैनल | ग्राम साथी' : 'Gram Pradhan Panel | GramSathi';
    const t = setTimeout(() => { loadPanel(); }, 0);
    return () => clearTimeout(t);
  }, [loadPanel, isHi]);

  const handleStatusUpdate = async (id, nextStatus) => {
    try {
      setUpdatingId(id);
      await api.put(`/complaints/${id}/status`, {
        status: nextStatus,
        officerRemark: remarks[id] || '',
      });
      toast.success(isHi ? `शिकायत स्थिति "${statusLabel(nextStatus)}" अपडेट हुई` : `Complaint marked as ${nextStatus}`);
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'अपडेट विफल रहा' : 'Update failed'));
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDeleteComplaint = async () => {
    if (!deleteComplaintId) return;
    try {
      await api.delete(`/complaints/${deleteComplaintId}`);
      toast.success(isHi ? 'शिकायत हटाई गई' : 'Complaint removed');
      setDeleteComplaintId(null);
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'हटाने में त्रुटि' : 'Delete failed'));
    }
  };

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      toast.error(isHi ? 'शीर्षक और विवरण आवश्यक है' : 'Title and notice details are required');
      return;
    }
    if (!noticeExpiry) {
      toast.error(isHi ? 'समाप्ति तिथि (Expiry Date) चुनना अनिवार्य है' : 'Expiry Date is required');
      return;
    }
    try {
      setPublishing(true);
      await api.post('/complaints/notices', {
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        village: officer?.role === 'panchayat_admin' ? officer.village : (noticeVillage.trim() || officer?.village || ''),
        district: officer?.district || '',
        state: officer?.state || '',
        expiryDate: noticeExpiry,
      });
      toast.success(isHi ? 'आधिकारिक पंचायत सूचना प्रकाशित हुई!' : 'Official Panchayat notice published!');
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeVillage('');
      setNoticeExpiry(defaultNoticeExpiry());
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'सूचना प्रकाशित नहीं हो सकी' : 'Failed to publish notice'));
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    try {
      await api.delete(`/complaints/notices/${id}`);
      toast.success(isHi ? 'सूचना हटाई गई' : 'Notice deleted');
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'हटाने में त्रुटि' : 'Delete failed'));
    }
  };

  const handleAssignMember = async (e) => {
    e.preventDefault();
    if (!memberEmail.trim()) {
      toast.error(isHi ? 'सदस्य का ईमेल या मोबाइल दर्ज करें' : 'Enter member email or mobile');
      return;
    }
    try {
      setAssigningMember(true);
      const res = await api.post('/complaints/assign-member', {
        emailOrMobile: memberEmail.trim(),
        role: memberRole,
        wardNumber: memberRole === 'ward_member' ? memberWard : '',
      });
      toast.success(res.data?.message || (isHi ? 'सदस्य नियुक्त किया गया!' : 'Member assigned!'));
      setMemberEmail('');
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'नियुक्ति विफल रही' : 'Failed to assign member'));
    } finally {
      setAssigningMember(false);
    }
  };

  const handleSaveWards = async (updatedWards) => {
    try {
      setSavingWards(true);
      await api.put('/complaints/meta', {
        wards: updatedWards,
        state: officer?.state || '',
        district: officer?.district || '',
        village: officer?.village || ''
      });
      setWardsList(updatedWards);
      toast.success(isHi ? 'वार्ड सूची अपडेट हो गई' : 'Wards updated');
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'वार्ड सेव नहीं हो सके' : 'Failed to save wards'));
    } finally {
      setSavingWards(false);
    }
  };

  const uploadImagesBatch = async (files) => {
    const formData = new FormData();
    const list = await Promise.all(Array.from(files).slice(0, 5).map((f) => compressImageFile(f)));
    list.forEach((f) => formData.append('images', f));
    const { data } = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data?.urls || [];
  };

  const handleWorkPhotoSelect = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setUploadingWorkPhotos(true);
      const urls = await uploadImagesBatch(files);
      setWorkPhotos((prev) => Array.from(new Set([...prev, ...urls])).slice(0, 6));
      toast.success(isHi ? 'फोटो अपलोड हो गई!' : 'Photos uploaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'फोटो अपलोड विफल' : 'Photo upload failed'));
    } finally {
      setUploadingWorkPhotos(false);
      e.target.value = '';
    }
  };

  const handleAppendPhotosToWork = async (workId, files) => {
    if (!files || files.length === 0) return;
    try {
      setUpdatingWorkId(workId);
      const urls = await uploadImagesBatch(files);
      if (urls.length === 0) return;
      await api.put(`/complaints/works/${workId}`, { appendPhotos: urls });
      toast.success(isHi ? 'कार्य की फोटो जुड़ गई!' : 'Work photos added!');
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'फोटो जोड़ने में त्रुटि' : 'Failed to add photos'));
    } finally {
      setUpdatingWorkId(null);
    }
  };

  const handleAddWork = async (e) => {
    e.preventDefault();
    if (!workTitle.trim()) {
      toast.error(isHi ? 'विकास कार्य का शीर्षक दर्ज करें' : 'Enter work title');
      return;
    }
    try {
      setSavingWork(true);
      await api.post('/complaints/works', {
        title: workTitle.trim(),
        category: workCategory,
        budget: Number(workBudget) || 0,
        progress: Number(workProgress) || 0,
        wardNumber: workWard,
        description: workDesc.trim(),
        photos: workPhotos,
        imageUrl: workPhotos[0] || '',
        ...(workGps ? { gps: workGps } : {}),
      });
      toast.success(isHi ? 'विकास कार्य जोड़ा गया!' : 'Vikas Karya added!');
      setWorkTitle('');
      setWorkBudget('');
      setWorkDesc('');
      setWorkGps(null);
      setWorkPhotos([]);
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'कार्य जोड़ने में त्रुटि' : 'Failed to create work'));
    } finally {
      setSavingWork(false);
    }
  };

  const handleUpdateWorkProgress = async (work, nextProgress) => {
    const pct = Math.max(0, Math.min(100, Number(nextProgress)));
    const nextStatus = pct >= 100 ? 'Completed' : pct > 0 ? 'Ongoing' : 'Planned';
    try {
      setUpdatingWorkId(work._id);
      await api.put(`/complaints/works/${work._id}`, { progress: pct, status: nextStatus });
      toast.success(isHi ? `प्रगति ${pct}% अपडेट हुई` : `Progress updated to ${pct}%`);
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'अपडेट विफल' : 'Update failed'));
    } finally {
      setUpdatingWorkId(null);
    }
  };

  const handleDeleteWork = async (id) => {
    try {
      await api.delete(`/complaints/works/${id}`);
      toast.success(isHi ? 'विकास कार्य हटाया गया' : 'Work deleted');
      loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'हटाने में त्रुटि' : 'Delete failed'));
    }
  };

  const totalBudget = works.reduce((acc, w) => acc + (Number(w.budget) || 0), 0);
  const completedWorks = works.filter((w) => w.status === 'Completed' || Number(w.progress) >= 100).length;
  const avgProgress = works.length > 0
    ? Math.round(works.reduce((acc, w) => acc + (Number(w.progress) || 0), 0) / works.length)
    : 0;
  const resolutionRate = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  const villagerWards = Array.from(new Set(villagers.map((v) => v.wardNumber).filter(Boolean))).sort();

  const filteredVillagers = villagers.filter((v) => {
    if (villagerRoleFilter === 'citizen' && !['user', 'citizen'].includes(v.role)) return false;
    if (villagerRoleFilter === 'ward_member' && v.role !== 'ward_member') return false;
    if (villagerRoleFilter === 'team' && !['panchayat_admin', 'sachiv', 'ward_member'].includes(v.role)) return false;
    if (villagerWardFilter !== 'all' && v.wardNumber !== villagerWardFilter) return false;
    const q = villagerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (v.name || '').toLowerCase().includes(q) ||
      (v.mobile || '').toLowerCase().includes(q) ||
      (v.email || '').toLowerCase().includes(q) ||
      (v.wardNumber || '').toLowerCase().includes(q)
    );
  });

  const exportVillagersCsv = () => {
    if (filteredVillagers.length === 0) return;
    const headers = ['Name,Mobile,Email,Ward,Role'];
    const rows = filteredVillagers.map((v) =>
      [v.name || '', v.mobile || '', v.email || '', v.wardNumber || '', roleLabel(v.role)]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob(['\uFEFF' + [...headers, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `villagers_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems = [
    { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'complaints', label: isHi ? 'शिकायतें' : 'Complaints', count: stats.total, icon: MessageSquareWarning },
    { id: 'notices', label: isHi ? 'सूचना व मुनादी' : 'Notices', count: notices.length, icon: Megaphone },
    { id: 'works', label: isHi ? 'विकास कार्य व बजट' : 'Vikas Karya', count: works.length, icon: Hammer },
    { id: 'gram-sabha', label: isHi ? 'ग्राम सभा' : 'Gram Sabha', count: meetings.length, icon: Calendar },
    { id: 'funds', label: isHi ? 'निधि / खाता बही' : 'Fund Ledger', count: fundEntries.length, icon: Wallet },
    { id: 'certificates', label: isHi ? 'प्रमाण-पत्र / CSC' : 'Certificates', count: certApps.length, icon: FileCheck2 },
    { id: 'assets', label: isHi ? 'संपत्ति रजिस्टर' : 'Public Assets', count: assets.length, icon: Building2 },
    { id: 'team', label: isHi ? 'पंचायत टीम व वार्ड' : 'Team & Wards', count: members.length, icon: Users },
    { id: 'villagers', label: isHi ? 'ग्रामवासी सूची' : 'Villagers', count: villagers.length, icon: ShieldCheck },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
  ];

  const roleBadgeLabel =
    officer?.role === 'panchayat_admin' ? (isHi ? 'ग्राम प्रधान पैनल' : 'Gram Pradhan Panel')
      : officer?.role === 'sachiv' ? (isHi ? 'ग्राम सचिव पैनल' : 'Gram Sachiv Panel')
      : officer?.role === 'ward_member' ? (isHi ? 'वार्ड सदस्य पैनल' : 'Ward Member Panel')
      : (isHi ? 'ग्राम पंचायत अधिकारी पैनल' : 'Gram Panchayat Officer Panel');

  const activeNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  const mainContent = (
    <div className={standalone ? 'p-2.5 sm:p-3.5 space-y-2.5' : 'w-full px-1 sm:px-2 py-0 space-y-2'}>
      {!standalone && (
        <div className="bg-card rounded-xl border border-border p-2.5 sm:p-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold text-foreground leading-tight">{roleBadgeLabel}</h1>
                {officer?.role && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 uppercase">
                    {roleLabel(officer.role)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                {officer?.village
                  ? `${officer.village}${officer.block ? `, ${officer.block}` : ''}${officer.district ? `, ${officer.district}` : ''}${officer.state ? `, ${officer.state}` : ''}`
                  : (isHi ? 'ग्राम पंचायत लोकेशन सेट नहीं है' : 'Village location not assigned')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setActiveTab('reports')} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 transition-colors cursor-pointer">
              <TrendingUp className="w-3.5 h-3.5" />
              {isHi ? 'रिपोर्ट (Excel/PDF)' : 'Reports (Excel/PDF)'}
            </button>
            <button type="button" onClick={loadPanel} className="p-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-emerald-600 transition-colors cursor-pointer">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      )}

      {/* Warning if officer has no village assigned */}
      {needsAssignment && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
          <span>
            {isHi
              ? 'आपकी प्रोफ़ाइल में अभी गाँव व ब्लॉक सेव नहीं है। पहले प्रोफ़ाइल में अपना गाँव सेव करें।'
              : 'Your account has no village assigned yet. Update your Village in Profile first.'}
          </span>
          <button type="button" onClick={() => navigate('/profile')} className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] shrink-0 cursor-pointer">
            {isHi ? 'प्रोफ़ाइल खोलें' : 'Open Profile'}
          </button>
        </div>
      )}

      {/* Compact 4-Card KPI Strip (shown on operational tabs; Dashboard/Analytics render their own rich KPIs) */}
      {activeTab !== 'dashboard' && activeTab !== 'analytics' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', val: stats.total, icon: MessageSquareWarning, tone: 'text-slate-700 dark:text-slate-200 bg-secondary', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
          { label: isHi ? 'लंबित (नई)' : 'Pending (New)', val: stats.submitted, icon: AlertCircle, tone: 'text-amber-600 bg-amber-500/10', onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
          { label: isHi ? 'कार्य प्रगति पर' : 'In Progress', val: stats.inProgress, icon: Clock, tone: 'text-sky-600 bg-sky-500/10', onClick: () => { setActiveTab('complaints'); setStatusFilter('In Progress'); } },
          { label: isHi ? 'निस्तारित (हल)' : 'Resolved', val: stats.resolved, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-500/10', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } }
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button key={kpi.label} type="button" onClick={kpi.onClick} className="bg-card rounded-xl border border-border p-2.5 shadow-xs flex items-center gap-2.5 cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${kpi.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{kpi.label}</div>
                <div className="text-lg font-black text-foreground leading-tight">{kpi.val}</div>
              </div>
            </button>
          );
        })}
        </div>
      )}

      {/* Inline Tabs only when embedded inside AdminLayout */}
      {!standalone && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar bg-card rounded-xl border border-border p-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  active ? 'bg-emerald-600 text-white' : 'text-muted-foreground hover:bg-secondary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.count !== null && <span className="text-[10px] opacity-80">({item.count})</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Active Workspace */}
      <div className="w-full space-y-2.5">
          {/* TAB 1: COMPLAINTS */}
          {activeTab === 'complaints' && (
            <div className="bg-card rounded-xl border border-border p-3 shadow-xs space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isHi ? 'टिकट ID, वार्ड, समस्या या विवरण खोजें...' : 'Search by Ticket ID, ward, or issue...'}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <select
                  value={wardFilter}
                  onChange={(e) => setWardFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground font-semibold cursor-pointer"
                >
                  <option value="all">{isHi ? 'सभी वार्ड' : 'All Wards'}</option>
                  {wardsList.map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground font-semibold cursor-pointer"
                >
                  <option value="all">{isHi ? 'सभी स्थिति' : 'All Statuses'}</option>
                  <option value="Submitted">{isHi ? 'लंबित (Submitted)' : 'Submitted'}</option>
                  <option value="In Progress">{isHi ? 'प्रगति पर (In Progress)' : 'In Progress'}</option>
                  <option value="Resolved">{isHi ? 'निस्तारित (Resolved)' : 'Resolved'}</option>
                </select>
              </div>

              {complaints.length === 0 ? (
                <div className="py-6 text-center rounded-xl border border-dashed border-border bg-secondary/20 text-muted-foreground">
                  <MessageSquareWarning className="w-7 h-7 mx-auto opacity-40 mb-1.5" />
                  <p className="text-xs font-semibold text-foreground">{isHi ? 'इस पंचायत में कोई शिकायत नहीं मिली।' : 'No complaints found for this Panchayat.'}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/panchayat')}
                    className="mt-2 text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    {isHi ? 'पब्लिक पंचायत पोर्टल देखें →' : 'Open Public Panchayat Portal →'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {complaints.map((c) => (
                    <div key={c._id} className="rounded-xl border border-border bg-secondary/15 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                            {c.ticketId || `#${c._id.slice(-6).toUpperCase()}`}
                          </span>
                          <span className="text-xs font-bold text-foreground">{c.category}</span>
                          {c.wardNumber && (
                            <span className="text-[10px] font-bold bg-secondary px-2 py-0.5 rounded text-muted-foreground">{c.wardNumber}</span>
                          )}
                          {c.wardVerification?.status && c.wardVerification.status !== 'pending' && (
                            <span className="text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded">
                              {isHi ? `वार्ड सत्यापित: ${c.wardVerification.status}` : `Ward: ${c.wardVerification.status}`}
                            </span>
                          )}
                        </div>
                          {c.escalationLevel > 0 && (
                            <span className="text-[10px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                              {c.escalationLevel >= 2 ? (isHi ? 'SLA: ज़िला (DM)' : 'SLA: District') : (isHi ? 'SLA: ब्लॉक (BDO)' : 'SLA: Block')}
                            </span>
                          )}
                          {c.reopenCount > 0 && (
                            <span className="text-[10px] font-extrabold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
                              {isHi ? `पुनः खोली गई ×${c.reopenCount}` : `Reopened ×${c.reopenCount}`}
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${STATUS_BADGE[c.status] || ''}`}>
                            {statusLabel(c.status)}
                          </span>
                        </div>

                      <p className="text-xs text-foreground leading-relaxed">{c.description}</p>
                      {(c.citizenRating || c.citizenFeedback) && (
                        <div className="text-[11px] bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5 text-amber-800 dark:text-amber-300">
                          {c.citizenRating && <span className="font-bold mr-2">★ {c.citizenRating}/5</span>}
                          {c.citizenFeedback && <span>{c.citizenFeedback}</span>}
                        </div>
                      )}

                      {['panchayat_admin', 'sachiv', 'district_admin', 'admin', 'super_admin'].includes(officer?.role) && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border/60">
                          <input
                            type="text"
                            value={remarks[c._id] || ''}
                            onChange={(e) => setRemarks((prev) => ({ ...prev, [c._id]: e.target.value }))}
                            placeholder={isHi ? 'अधिकारी टिप्पणी लिखें...' : 'Add officer remark...'}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                          />
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {c.status !== 'In Progress' && (
                              <button
                                type="button"
                                disabled={updatingId === c._id}
                                onClick={() => handleStatusUpdate(c._id, 'In Progress')}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                              >
                                {isHi ? 'प्रगति पर' : 'In Progress'}
                              </button>
                            )}
                            {c.status !== 'Resolved' && (
                              <button
                                type="button"
                                disabled={updatingId === c._id}
                                onClick={() => handleStatusUpdate(c._id, 'Resolved')}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                              >
                                {isHi ? 'निस्तारित करें' : 'Resolve'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteComplaintId(c._id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                              title={isHi ? 'हटाएं' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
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

          {/* TAB 2: NOTICES */}
          {activeTab === 'notices' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
              <form onSubmit={handlePublishNotice} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/60 pb-2">
                  <Megaphone className="w-3.5 h-3.5 text-emerald-600" />
                  {isHi ? 'नई पंचायत सूचना / मुनादी जारी करें' : 'Publish Official Panchayat Notice'}
                </h3>
                <input
                  type="text"
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder={isHi ? 'सूचना का शीर्षक (जैसे: ग्राम सभा बैठक)' : 'Notice title (e.g. Gram Sabha Meeting)'}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                  required
                />
                <textarea
                  rows={3}
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  placeholder={isHi ? 'पूरी जानकारी, समय और स्थान लिखें...' : 'Write full details, date, time and venue...'}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'समाप्ति तिथि *' : 'Expiry Date *'}</label>
                    <input
                      type="date"
                      value={noticeExpiry}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setNoticeExpiry(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                      required
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={publishing}
                      className="w-full py-1.5 px-3 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {publishing ? (isHi ? 'जारी हो रहा...' : 'Publishing...') : (isHi ? 'सूचना जारी करें' : 'Publish')}
                    </button>
                  </div>
                </div>
              </form>

              <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
                  {isHi ? `सक्रिय पंचायत सूचनाएं (${notices.length})` : `Active Notices (${notices.length})`}
                </h3>
                {notices.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                    {isHi ? 'अभी कोई सूचना प्रकाशित नहीं है।' : 'No notices published yet.'}
                  </div>
                ) : (
                  notices.map((n) => (
                    <div key={n._id} className={`p-2.5 rounded-xl border flex items-start justify-between gap-2 ${n.type === 'show_cause' ? 'border-rose-500/40 bg-rose-500/5' : 'border-border bg-secondary/15'}`}>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {n.type === 'show_cause' && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white uppercase">
                              {isHi ? 'कारण बताओ नोटिस' : 'Show-Cause'}
                            </span>
                          )}
                          {n.type === 'circular' && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-600 text-white uppercase">
                              {n.goNumber ? `GO ${n.goNumber}` : 'Circular'}
                            </span>
                          )}
                          <h4 className="text-xs font-bold text-foreground">{n.title}</h4>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{n.content}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(n.createdAt).toLocaleDateString('en-IN')}
                          </span>
                          {n.attachmentUrl && (
                            <a href={n.attachmentUrl} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-emerald-600 hover:underline">
                              📄 {n.attachmentName || 'Download PDF'}
                            </a>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNotice(n._id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: VIKAS KARYA & BUDGET */}
          {activeTab === 'works' && (
            <div className="space-y-2.5">
              {/* Budget & Progress Summary */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-card rounded-xl border border-border p-2.5 shadow-xs">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल स्वीकृत बजट' : 'Sanctioned Budget'}</div>
                  <div className="text-base font-black text-emerald-600">₹{totalBudget.toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-2.5 shadow-xs">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'पूर्ण कार्य' : 'Completed Works'}</div>
                  <div className="text-base font-black text-foreground">{completedWorks} / {works.length}</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-2.5 shadow-xs">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'औसत प्रगति' : 'Avg Progress'}</div>
                  <div className="text-base font-black text-sky-600">{avgProgress}%</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
                <form onSubmit={handleAddWork} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2 flex items-center gap-1.5">
                    <Hammer className="w-3.5 h-3.5 text-emerald-600" />
                    {isHi ? 'नया विकास कार्य जोड़ें' : 'Add Vikas Karya'}
                  </h3>
                  <input
                    type="text"
                    value={workTitle}
                    onChange={(e) => setWorkTitle(e.target.value)}
                    placeholder={isHi ? 'कार्य का नाम (जैसे: खड़ंजा निर्माण)' : 'Work title (e.g. Kharanja Road)'}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={workCategory} onChange={(e) => setWorkCategory(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground">
                      <option value="Road / Kharanja">{isHi ? 'सड़क / खड़ंजा' : 'Road / Kharanja'}</option>
                      <option value="Naali / Drainage">{isHi ? 'नाली / जल निकासी' : 'Naali / Drainage'}</option>
                      <option value="Handpump / Jal">{isHi ? 'हैंडपंप / जल' : 'Handpump / Jal'}</option>
                      <option value="Solar Light">{isHi ? 'सोलर लाइट' : 'Solar Light'}</option>
                      <option value="School / Aanganwadi">{isHi ? 'स्कूल / आंगनवाड़ी' : 'School / Aanganwadi'}</option>
                    </select>
                    <select value={workWard} onChange={(e) => setWorkWard(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground">
                      {wardsList.map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={workBudget}
                      onChange={(e) => setWorkBudget(e.target.value)}
                      placeholder={isHi ? 'बजट (₹)' : 'Budget (₹)'}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={workProgress}
                      onChange={(e) => setWorkProgress(e.target.value)}
                      placeholder={isHi ? 'प्रगति %' : 'Progress %'}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={workDesc}
                    onChange={(e) => setWorkDesc(e.target.value)}
                    placeholder={isHi ? 'संक्षिप्त विवरण...' : 'Short description...'}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                  />
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-emerald-500/50 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold cursor-pointer hover:bg-emerald-500/10">
                      <Camera className="w-3.5 h-3.5" />
                      {uploadingWorkPhotos
                        ? (isHi ? 'फोटो अपलोड हो रही...' : 'Uploading photos...')
                        : (isHi ? 'कार्य स्थल की फोटो जोड़ें (अधिकतम 6)' : 'Upload Site Photos (up to 6)')}
                      <input type="file" accept="image/*" multiple onChange={handleWorkPhotoSelect} disabled={uploadingWorkPhotos} className="hidden" />
                    </label>
                    {workPhotos.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {workPhotos.map((url, idx) => (
                          <div key={url + idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-border">
                            <img src={url} alt={`Work ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setWorkPhotos((prev) => prev.filter((_, i) => i !== idx))}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center text-[10px] cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!navigator.geolocation) return toast.error('GPS not supported');
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            setWorkGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                            toast.success(isHi ? 'कार्य स्थल GPS टैग हुआ!' : 'Site GPS tagged!');
                          },
                          () => toast.error('Location permission denied')
                        );
                      }}
                      className={`w-full py-1 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        workGps ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700' : 'border-border bg-background text-muted-foreground'
                      }`}
                    >
                      <MapPin className="w-3 h-3" /> {workGps ? `✓ GPS (${workGps.lat.toFixed(4)}, ${workGps.lng.toFixed(4)})` : (isHi ? 'कार्य स्थल GPS टैग करें' : 'Geo-Tag Work GPS')}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={savingWork || uploadingWorkPhotos}
                    className="w-full py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    {savingWork ? (isHi ? 'सेव हो रहा...' : 'Saving...') : (isHi ? '+ विकास कार्य जोड़ें' : '+ Add Work')}
                  </button>
                </form>

                <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
                    {isHi ? `पंचायत विकास कार्य सूची (${works.length})` : `Works Tracker (${works.length})`}
                  </h3>
                  {works.length === 0 ? (
                    <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                      {isHi ? 'अभी कोई विकास कार्य दर्ज नहीं है।' : 'No development works recorded yet.'}
                    </div>
                  ) : (
                    works.map((w) => (
                      <div key={w._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-foreground">{w.title}</h4>
                            <p className="text-[11px] text-muted-foreground">
                              {w.category} · {w.wardNumber} · <strong className="text-emerald-600">₹{Number(w.budget || 0).toLocaleString('en-IN')}</strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                              {w.progress || 0}% ({statusLabel(w.status)})
                            </span>
                            <button type="button" onClick={() => handleDeleteWork(w._id)} className="p-1 text-rose-600 hover:bg-rose-500/10 rounded cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${w.progress || 0}%` }} />
                        </div>
                        {(() => {
                          const gallery = Array.from(new Set([...(Array.isArray(w.photos) ? w.photos : []), ...(w.imageUrl ? [w.imageUrl] : [])].filter(Boolean)));
                          return gallery.length > 0 ? (
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                              {gallery.map((imgUrl, idx) => (
                                <a key={imgUrl + idx} href={imgUrl} target="_blank" rel="noreferrer" className="shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-border hover:opacity-90">
                                  <img src={imgUrl} alt={`${w.title} ${idx + 1}`} className="w-full h-full object-cover" />
                                </a>
                              ))}
                            </div>
                          ) : null;
                        })()}
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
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
                          <label className="px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 cursor-pointer inline-flex items-center gap-1 hover:bg-emerald-500/20">
                            <Camera className="w-3 h-3" />
                            {isHi ? '+ फोटो जोड़ें' : '+ Add Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={updatingWorkId === w._id}
                              onChange={(e) => {
                                handleAppendPhotosToWork(w._id, e.target.files);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TEAM & WARDS */}
          {activeTab === 'team' && (
            <div className="space-y-3">
              {/* Team Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: isHi ? 'कुल टीम सदस्य' : 'Team Members', val: members.length, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20' },
                  { label: isHi ? 'प्रधान व सचिव' : 'Pradhan & Sachiv', val: members.filter((m) => ['panchayat_admin', 'sachiv'].includes(m.role)).length, cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20' },
                  { label: isHi ? 'वार्ड सदस्य' : 'Ward Members', val: members.filter((m) => m.role === 'ward_member').length, cls: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20' },
                  { label: isHi ? 'कुल वार्ड' : 'Active Wards', val: wardsList.length, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20' },
                ].map((s) => (
                  <div key={s.label} className={`rounded-xl border px-3 py-2.5 ${s.cls}`}>
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">{s.label}</div>
                    <div className="text-lg font-black mt-0.5 leading-tight">{s.val}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                {/* Left: Assign Member + Ward Manager */}
                <div className="lg:col-span-5 space-y-3">
                  <form onSubmit={handleAssignMember} className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                        <UserPlus className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                          {isHi ? 'सचिव / वार्ड सदस्य नियुक्त करें' : 'Assign Sachiv / Ward Member'}
                        </h3>
                        <p className="text-[10px] text-muted-foreground">
                          {isHi ? 'पंजीकृत मोबाइल या ईमेल से पंचायत टीम में जोड़ें' : 'Add a registered user to your Panchayat team'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                        {isHi ? 'पंजीकृत मोबाइल या ईमेल' : 'Registered Email / Mobile'}
                      </label>
                      <input
                        type="text"
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder={isHi ? 'उदा. 9876543210 या email@example.com' : 'e.g. 9876543210 or email@example.com'}
                        className="w-full px-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
                        required
                      />
                    </div>

                    <div className={`grid gap-2 ${memberRole === 'ward_member' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                          {isHi ? 'पद चुनें' : 'Role'}
                        </label>
                        <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground">
                          <option value="ward_member">{isHi ? 'वार्ड सदस्य' : 'Ward Member'}</option>
                          <option value="sachiv">{isHi ? 'ग्राम सचिव' : 'Gram Sachiv'}</option>
                        </select>
                      </div>
                      {memberRole === 'ward_member' && (
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                            {isHi ? 'वार्ड चुनें' : 'Select Ward'}
                          </label>
                          <select value={memberWard} onChange={(e) => setMemberWard(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground">
                            {wardsList.map((w) => <option key={w} value={w}>{w}</option>)}
                          </select>
                        </div>
                      )}
                    </div>

                    <button type="submit" disabled={assigningMember} className="w-full py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition-colors">
                      {assigningMember ? (isHi ? 'नियुक्त हो रहा...' : 'Assigning...') : (isHi ? 'सदस्य नियुक्त करें' : 'Assign Member')}
                    </button>
                  </form>

                  {/* Dynamic Ward Manager */}
                  <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        {isHi ? 'पंचायत वार्ड प्रबंधन' : 'Manage Village Wards'}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        {wardsList.length} {isHi ? 'वार्ड' : 'Wards'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {wardsList.map((w) => {
                        const hasMember = members.some((m) => m.wardNumber === w);
                        return (
                          <span
                            key={w}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                              hasMember
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                                : 'bg-secondary/60 border-border text-foreground'
                            }`}
                          >
                            {hasMember && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                            {w}
                            {wardsList.length > 1 && (
                              <button
                                type="button"
                                disabled={savingWards}
                                onClick={() => handleSaveWards(wardsList.filter((x) => x !== w))}
                                className="text-rose-500 hover:text-rose-700 cursor-pointer ml-0.5"
                                title={isHi ? 'वार्ड हटाएं' : 'Remove ward'}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={newWardName}
                        onChange={(e) => setNewWardName(e.target.value)}
                        placeholder={isHi ? 'नया वार्ड (जैसे: Ward 11)' : 'New ward (e.g. Ward 11)'}
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                      />
                      <button
                        type="button"
                        disabled={savingWards || !newWardName.trim()}
                        onClick={() => {
                          const clean = newWardName.trim();
                          if (clean && !wardsList.includes(clean)) {
                            handleSaveWards([...wardsList, clean]);
                            setNewWardName('');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {isHi ? 'जोड़ें' : 'Add'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Panchayat Team Directory */}
                <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        {isHi ? `पंचायत टीम सदस्य (${members.length})` : `Panchayat Team (${members.length})`}
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        {isHi ? 'सक्रिय प्रधान, सचिव और वार्ड प्रतिनिधियों से संपर्क करें' : 'Contact active Pradhan, Sachiv, and Ward representatives'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={teamSearch}
                          onChange={(e) => setTeamSearch(e.target.value)}
                          placeholder={isHi ? 'सदस्य खोजें...' : 'Search team...'}
                          className="pl-8 pr-2.5 py-1 text-xs rounded-lg bg-background border border-border text-foreground w-36 sm:w-44"
                        />
                      </div>
                      <select
                        value={teamRoleFilter}
                        onChange={(e) => setTeamRoleFilter(e.target.value)}
                        className="px-2 py-1 text-xs rounded-lg bg-background border border-border text-foreground"
                      >
                        <option value="all">{isHi ? 'सभी पद' : 'All Roles'}</option>
                        <option value="panchayat_admin">{isHi ? 'ग्राम प्रधान' : 'Gram Pradhan'}</option>
                        <option value="sachiv">{isHi ? 'ग्राम सचिव' : 'Gram Sachiv'}</option>
                        <option value="ward_member">{isHi ? 'वार्ड सदस्य' : 'Ward Member'}</option>
                      </select>
                    </div>
                  </div>

                  {(() => {
                    const filteredTeam = members.filter((m) => {
                      if (teamRoleFilter !== 'all' && m.role !== teamRoleFilter) return false;
                      if (teamSearch.trim()) {
                        const q = teamSearch.toLowerCase();
                        const hay = `${m.name || ''} ${m.mobile || ''} ${m.email || ''} ${m.wardNumber || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                      }
                      return true;
                    });
                    if (filteredTeam.length === 0) {
                      return (
                        <div className="py-10 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                          {isHi ? 'कोई पंचायत टीम सदस्य नहीं मिला।' : 'No Panchayat team members found.'}
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {filteredTeam.map((m) => {
                          const initial = (m.name || m.email || 'T').trim().charAt(0).toUpperCase();
                          const cleanPhone = (m.mobile || '').replace(/\D/g, '');
                          return (
                            <div
                              key={m._id}
                              className="p-3 rounded-xl border border-border bg-background/70 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors flex flex-col justify-between gap-2.5 shadow-2xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {m.profileImage ? (
                                    <img
                                      src={m.profileImage}
                                      alt={m.name || 'Member'}
                                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                      className="w-9 h-9 rounded-full object-cover border border-emerald-500/30 shrink-0 bg-muted"
                                    />
                                  ) : (
                                    <div className="w-9 h-9 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-black shrink-0">
                                      {initial}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-foreground truncate">{m.name || m.email}</div>
                                    <div className="text-[11px] text-muted-foreground truncate">{m.mobile || m.email}</div>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 uppercase shrink-0">
                                  {roleLabel(m.role)}
                                </span>
                              </div>

                              <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">
                                  {m.wardNumber ? (
                                    <span className="px-2 py-0.5 rounded bg-muted font-semibold text-foreground">
                                      {isHi ? `वार्ड ${m.wardNumber}` : `Ward ${m.wardNumber}`}
                                    </span>
                                  ) : (
                                    <span>{isHi ? 'पंचायत स्तर' : 'Panchayat Level'}</span>
                                  )}
                                </span>

                                {cleanPhone && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <a
                                      href={`tel:${cleanPhone}`}
                                      className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Phone className="w-3 h-3" />
                                      {isHi ? 'कॉल' : 'Call'}
                                    </a>
                                    <a
                                      href={`https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[10px] font-bold"
                                    >
                                      WhatsApp
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: VILLAGERS DIRECTORY */}
          {activeTab === 'villagers' && (
            <div className="space-y-3">
              {/* Villagers Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  {
                    label: isHi ? 'कुल पंजीकृत' : 'Total Registered',
                    val: villagers.length,
                    cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                  },
                  {
                    label: isHi ? 'ग्रामवासी' : 'Citizens',
                    val: villagers.filter((v) => ['user', 'citizen'].includes(v.role)).length,
                    cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20'
                  },
                  {
                    label: isHi ? 'पंचायत टीम व वार्ड' : 'Panchayat Team',
                    val: villagers.filter((v) => ['panchayat_admin', 'sachiv', 'ward_member'].includes(v.role)).length,
                    cls: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20'
                  },
                  {
                    label: isHi ? 'सक्रिय वार्ड' : 'Active Wards',
                    val: villagerWards.length,
                    cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                  }
                ].map((s) => (
                  <div key={s.label} className={`rounded-xl border px-3 py-2.5 ${s.cls}`}>
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">{s.label}</div>
                    <div className="text-lg font-black mt-0.5 leading-tight">{s.val}</div>
                  </div>
                ))}
              </div>

              <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-3">
                {/* Header + Filter Controls */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-border/60 pb-2.5">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                      {isHi ? `पंजीकृत ग्रामवासी (${filteredVillagers.length})` : `Registered Villagers (${filteredVillagers.length})`}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {isHi ? 'ग्रामवासियों व वार्ड प्रतिनिधियों से तुरंत कॉल या व्हाट्सएप से जुड़ें' : 'Search and contact registered villagers and ward representatives'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 sm:w-52">
                      <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={villagerSearch}
                        onChange={(e) => setVillagerSearch(e.target.value)}
                        placeholder={isHi ? 'नाम, मोबाइल या वार्ड...' : 'Search name, phone, ward...'}
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
                      />
                    </div>

                    <select
                      value={villagerWardFilter}
                      onChange={(e) => setVillagerWardFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground"
                    >
                      <option value="all">{isHi ? 'सभी वार्ड' : 'All Wards'}</option>
                      {villagerWards.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={exportVillagersCsv}
                      disabled={filteredVillagers.length === 0}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-border bg-background hover:bg-muted text-foreground disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      CSV
                    </button>
                  </div>
                </div>

                {/* Role Filter Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: isHi ? 'सभी' : 'All' },
                    { id: 'citizen', label: isHi ? 'ग्रामवासी' : 'Citizens' },
                    { id: 'ward_member', label: isHi ? 'वार्ड सदस्य' : 'Ward Members' },
                    { id: 'team', label: isHi ? 'पंचायत टीम' : 'Panchayat Team' }
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setVillagerRoleFilter(chip.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                        villagerRoleFilter === chip.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-background text-muted-foreground border-border hover:text-foreground'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {filteredVillagers.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                    {isHi ? 'इस फ़िल्टर के अनुसार कोई पंजीकृत ग्रामवासी नहीं मिला।' : 'No registered villagers match the current filter.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredVillagers.map((v) => {
                      const initial = (v.name || v.email || 'U').trim().charAt(0).toUpperCase();
                      const cleanPhone = (v.mobile || '').replace(/\D/g, '');
                      return (
                        <div
                          key={v._id}
                          className="p-3 rounded-xl border border-border bg-background/70 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors flex flex-col justify-between gap-2.5 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {v.profileImage ? (
                                <img
                                  src={v.profileImage}
                                  alt={v.name || 'User'}
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                  className="w-9 h-9 rounded-full object-cover border border-emerald-500/30 shrink-0 bg-muted"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-black shrink-0">
                                  {initial}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-foreground truncate">{v.name || v.email}</div>
                                <div className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                                  <Phone className="w-3 h-3 shrink-0 text-emerald-600" />
                                  <span>{v.mobile || v.email || '—'}</span>
                                </div>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 uppercase shrink-0">
                              {roleLabel(v.role)}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground truncate">
                              {v.wardNumber ? (
                                <span className="px-2 py-0.5 rounded bg-muted font-semibold text-foreground">
                                  {isHi ? `वार्ड ${v.wardNumber}` : `Ward ${v.wardNumber}`}
                                </span>
                              ) : (
                                <span>{isHi ? 'वार्ड तय नहीं' : 'Ward N/A'}</span>
                              )}
                            </div>
                            {cleanPhone && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={`tel:${cleanPhone}`}
                                  className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3" />
                                  {isHi ? 'कॉल' : 'Call'}
                                </a>
                                <a
                                  href={`https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[10px] font-bold"
                                >
                                  WhatsApp
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6B: GRAM SABHA MEETINGS & RESOLUTIONS */}
          {activeTab === 'gram-sabha' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!meetingTitle.trim() || !meetingDate) return;
                  try {
                    setSavingMeeting(true);
                    await api.post('/complaints/gram-sabha', {
                      title: meetingTitle.trim(),
                      meetingDate,
                      venue: meetingVenue.trim() || 'Panchayat Bhawan',
                      agenda: meetingAgenda.trim(),
                    });
                    toast.success(isHi ? 'ग्राम सभा बैठक तय की गई!' : 'Gram Sabha meeting scheduled!');
                    setMeetingTitle('');
                    setMeetingAgenda('');
                    loadPanel();
                  } catch (err) {
                    toast.error(err.response?.data?.message || (isHi ? 'बैठक सहेजने में त्रुटि' : 'Failed to schedule'));
                  } finally {
                    setSavingMeeting(false);
                  }
                }}
                className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2"
              >
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  {isHi ? 'नई ग्राम सभा बैठक तय करें' : 'Schedule Gram Sabha Meeting'}
                </h3>
                <input type="text" value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} placeholder={isHi ? 'बैठक का शीर्षक (जैसे: खरीफ ग्राम सभा)' : 'Meeting title'} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border" required />
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border" required />
                  <input type="text" value={meetingVenue} onChange={(e) => setMeetingVenue(e.target.value)} placeholder={isHi ? 'स्थान' : 'Venue'} className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border" />
                </div>
                <textarea rows={2} value={meetingAgenda} onChange={(e) => setMeetingAgenda(e.target.value)} placeholder={isHi ? 'एजेंडा व चर्चा के बिंदु...' : 'Agenda & key topics...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border" />
                <button type="submit" disabled={savingMeeting} className="w-full py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">
                  {savingMeeting ? (isHi ? 'सेव हो रहा...' : 'Saving...') : (isHi ? '+ ग्राम सभा तय करें' : '+ Schedule Meeting')}
                </button>
              </form>

              <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
                  {isHi ? `ग्राम सभा रजिस्टर (${meetings.length})` : `Gram Sabha Register (${meetings.length})`}
                </h3>
                {meetings.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई बैठक दर्ज नहीं।' : 'No meetings scheduled yet.'}</div>
                ) : meetings.map((m) => (
                  <div key={m._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-foreground">{m.title}</h4>
                        <p className="text-[10px] text-muted-foreground">{new Date(m.meetingDate).toLocaleDateString('en-IN')} · {m.venue}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">{m.status}</span>
                    </div>
                    {m.agenda && <p className="text-[11px] text-muted-foreground">{m.agenda}</p>}
                    {m.resolutions && <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">{isHi ? 'प्रस्ताव:' : 'Resolutions:'} {m.resolutions}</p>}
                    {m.status === 'Scheduled' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const resText = window.prompt(isHi ? 'पारित प्रस्ताव (Resolutions) लिखें:' : 'Enter passed resolutions:');
                          if (resText === null) return;
                          await api.put(`/complaints/gram-sabha/${m._id}`, { status: 'Completed', resolutions: resText });
                          toast.success(isHi ? 'ग्राम सभा पूर्ण दर्ज हुई!' : 'Meeting marked completed!');
                          loadPanel();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        {isHi ? 'पूर्ण करें व प्रस्ताव लिखें' : 'Complete & Record Resolutions'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6C: PANCHAYAT FUND LEDGER (e-GramSwaraj) */}
          {activeTab === 'funds' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-card rounded-xl border border-border p-3">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'प्राप्त अनुदान' : 'Total Grants'}</div>
                  <div className="text-base font-black text-emerald-600">₹{Number(fundSummary.totalGrants || 0).toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-3">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल खर्च' : 'Total Spent'}</div>
                  <div className="text-base font-black text-amber-600">₹{Number(fundSummary.totalSpent || 0).toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-card rounded-xl border border-border p-3">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'उपलब्ध शेष' : 'Balance'}</div>
                  <div className="text-base font-black text-sky-600">₹{Number(fundSummary.balance || 0).toLocaleString('en-IN')}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!fundTitle.trim() || !fundAmount) return;
                    try {
                      setSavingFund(true);
                      await api.post('/complaints/funds', {
                        entryType: fundType,
                        title: fundTitle.trim(),
                        schemeSource: fundSource,
                        amount: Number(fundAmount),
                        voucherUrl: fundVoucherUrl,
                      });
                      toast.success(isHi ? 'निधि प्रविष्टि दर्ज हुई!' : 'Ledger entry added!');
                      setFundTitle('');
                      setFundAmount('');
                      setFundVoucherUrl('');
                      loadPanel();
                    } catch (err) {
                      toast.error(err.response?.data?.message || (isHi ? 'दर्ज नहीं हो सकी' : 'Failed to add entry'));
                    } finally {
                      setSavingFund(false);
                    }
                  }}
                  className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2"
                >
                  <h3 className="text-xs font-extrabold uppercase text-foreground border-b border-border/60 pb-2">
                    {isHi ? 'निधि / खर्च प्रविष्टि जोड़ें' : 'Record Grant or Expenditure'}
                  </h3>
                  <select value={fundType} onChange={(e) => setFundType(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border">
                    <option value="grant_received">{isHi ? 'प्राप्त अनुदान (+ Grant)' : 'Grant Received (+)'}</option>
                    <option value="expenditure">{isHi ? 'कार्य खर्च (- Expenditure)' : 'Expenditure (-)'}</option>
                  </select>
                  <input type="text" value={fundTitle} onChange={(e) => setFundTitle(e.target.value)} placeholder={isHi ? 'विवरण (जैसे: 15th FC किश्त / खड़ंजा भुगतान)' : 'Description (e.g. 15th FC Grant)'} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border" required />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={fundSource} onChange={(e) => setFundSource(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg bg-background border border-border">
                      <option value="15th Finance Commission">15th Finance Commission</option>
                      <option value="State Finance">State Finance</option>
                      <option value="MGNREGA">MGNREGA</option>
                      <option value="Swachh Bharat">Swachh Bharat</option>
                      <option value="Other">Other</option>
                    </select>
                    <input type="number" min="0" value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} placeholder={isHi ? 'राशि (₹)' : 'Amount (₹)'} className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border" required />
                  </div>
                  <div className="p-2 rounded-lg border border-dashed border-border bg-secondary/20">
                    <label className="block text-[10px] font-bold text-muted-foreground mb-1">
                      {isHi ? 'बिल / वाउचर फोटो संलग्न करें (वैकल्पिक)' : 'Attach Bill / Voucher Photo (Optional)'}
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          setUploadingVoucher(true);
                          const fd = new FormData();
                          fd.append('images', file);
                          const up = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                          setFundVoucherUrl(up.data?.urls?.[0] || '');
                          toast.success(isHi ? 'बिल फोटो अपलोड हुई' : 'Voucher attached');
                        } catch {
                          toast.error('Upload failed');
                        } finally {
                          setUploadingVoucher(false);
                        }
                      }}
                      className="w-full text-[11px]"
                    />
                    {uploadingVoucher && <span className="text-[10px] text-amber-600 font-semibold">Uploading...</span>}
                    {fundVoucherUrl && <span className="text-[10px] text-emerald-600 font-bold">✓ Bill Photo Attached</span>}
                  </div>
                  <button type="submit" disabled={savingFund || uploadingVoucher} className="w-full py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white cursor-pointer disabled:opacity-50">
                    {savingFund ? '...' : (isHi ? '+ प्रविष्टि जोड़ें' : '+ Add Entry')}
                  </button>
                </form>

                <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                    <h3 className="text-xs font-extrabold uppercase text-foreground">
                      {isHi ? `लेजर बही (${fundEntries.length})` : `Cashbook Entries (${fundEntries.length})`}
                    </h3>
                    <select value={fundFY} onChange={(e) => setFundFY(e.target.value)} className="px-2 py-1 text-[11px] font-bold rounded-lg bg-background border border-border">
                      <option value="all">{isHi ? 'सभी वित्तीय वर्ष' : 'All FY'}</option>
                      <option value="2026-27">FY 2026-27</option>
                      <option value="2025-26">FY 2025-26</option>
                    </select>
                  </div>
                  {fundEntries.filter((f) => fundFY === 'all' || f.financialYear === fundFY).length === 0 ? (
                    <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई निधि प्रविष्टि नहीं।' : 'No ledger entries recorded yet.'}</div>
                  ) : fundEntries.filter((f) => fundFY === 'all' || f.financialYear === fundFY).map((f) => (
                    <div key={f._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-foreground">{f.title}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {[f.schemeSource, f.financialYear ? `FY ${f.financialYear}` : '', new Date(f.entryDate).toLocaleDateString('en-IN')].filter(Boolean).join(' · ')}
                        </div>
                        {f.voucherUrl && (
                          <a href={f.voucherUrl} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline inline-block mt-0.5">
                            🧾 {isHi ? 'बिल/वाउचर देखें' : 'View Bill / Voucher'}
                          </a>
                        )}
                      </div>
                      <span className={`font-black shrink-0 ${f.entryType === 'grant_received' ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {f.entryType === 'grant_received' ? '+' : '-'}₹{Number(f.amount || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6D: CERTIFICATE & SCHEME REQUESTS */}
          {activeTab === 'certificates' && (
            <div className="bg-card rounded-xl border border-border p-3 shadow-xs space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
                {isHi ? `ग्रामीण प्रमाण-पत्र व योजना आवेदन (${certApps.length})` : `Villager Certificate & Scheme Requests (${certApps.length})`}
              </h3>
              {certApps.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई आवेदन लंबित नहीं।' : 'No applications pending review.'}</div>
              ) : certApps.map((app) => (
                <div key={app._id} className="p-3 rounded-xl border border-border bg-secondary/15 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-foreground">{app.schemeOrCrop} — {app.citizenName} {app.citizenMobile ? `(${app.citizenMobile})` : ''}</div>
                      <div className="text-[11px] text-muted-foreground">{app.details}</div>
                      {Array.isArray(app.documents) && app.documents.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                          {app.documents.map((d, di) => (
                            <a key={d.url + di} href={d.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline">
                              📎 {d.name || 'Document'}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">{app.status}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/60">
                    <input
                      type="text"
                      value={certNotes[app._id] ?? app.expertReply ?? ''}
                      onChange={(e) => setCertNotes((prev) => ({ ...prev, [app._id]: e.target.value }))}
                      placeholder={isHi ? 'सत्यापन टिप्पणी...' : 'Verification note...'}
                      className="flex-1 min-w-[160px] px-2.5 py-1 text-xs rounded-lg border border-border bg-background"
                    />
                    {['In Review', 'Approved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingCertId === app._id || app.status === st}
                        onClick={async () => {
                          try {
                            setUpdatingCertId(app._id);
                            await api.put(`/complaints/csc-applications/${app._id}`, { status: st, expertReply: certNotes[app._id] ?? app.expertReply ?? '' });
                            toast.success(`Marked as ${st}`);
                            loadPanel();
                          } catch {
                            toast.error(isHi ? 'अपडेट विफल' : 'Update failed');
                          } finally {
                            setUpdatingCertId(null);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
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

          {/* TAB 6E: PUBLIC ASSET REGISTER */}
          {activeTab === 'assets' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!assetForm.name.trim()) return toast.error(isHi ? 'संपत्ति का नाम लिखें' : 'Asset name is required');
                  try {
                    setSavingAsset(true);
                    await api.post('/complaints/assets', { ...assetForm, village: officer?.village || '' });
                    toast.success(isHi ? 'संपत्ति दर्ज की गई' : 'Public asset registered');
                    setAssetForm({ name: '', assetType: 'Handpump / Water', wardNumber: 'Ward 1', location: '', condition: 'Working' });
                    loadPanel();
                  } catch (err) {
                    toast.error(err.response?.data?.message || 'Failed to add asset');
                  } finally {
                    setSavingAsset(false);
                  }
                }}
                className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2 h-fit"
              >
                <h3 className="text-xs font-extrabold uppercase text-foreground">
                  {isHi ? '+ पंचायत संपत्ति / हैंडपंप / लाइट जोड़ें' : '+ Register Panchayat Asset'}
                </h3>
                <input type="text" required value={assetForm.name} onChange={(e) => setAssetForm((p) => ({ ...p, name: e.target.value }))} placeholder={isHi ? 'जैसे: मुख्य चौराहा हैंडपंप #4' : 'e.g. Main Chauraha Handpump #4'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={assetForm.assetType} onChange={(e) => setAssetForm((p) => ({ ...p, assetType: e.target.value }))} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background">
                    <option value="Handpump / Water">Handpump / Water</option>
                    <option value="Solar / Streetlight">Solar / Streetlight</option>
                    <option value="School / Anganwadi">School / Anganwadi</option>
                    <option value="Panchayat Bhawan">Panchayat Bhawan</option>
                    <option value="Drainage / Culvert">Drainage / Culvert</option>
                    <option value="Health Sub-Center">Health Sub-Center</option>
                  </select>
                  <input type="text" value={assetForm.wardNumber} onChange={(e) => setAssetForm((p) => ({ ...p, wardNumber: e.target.value }))} placeholder="Ward 1" className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={assetForm.location} onChange={(e) => setAssetForm((p) => ({ ...p, location: e.target.value }))} placeholder={isHi ? 'स्थान / मोहल्ला' : 'Location / Landmark'} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
                  <select value={assetForm.condition} onChange={(e) => setAssetForm((p) => ({ ...p, condition: e.target.value }))} className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background">
                    <option value="Working">Working</option>
                    <option value="Needs Repair">Needs Repair</option>
                    <option value="Non-Functional">Non-Functional</option>
                  </select>
                </div>
                <button type="submit" disabled={savingAsset} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  {savingAsset ? (isHi ? 'सहेज रहे हैं...' : 'Saving...') : (isHi ? 'संपत्ति दर्ज करें' : 'Save Asset')}
                </button>
              </form>

              <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs space-y-2">
                <h3 className="text-xs font-extrabold uppercase text-foreground border-b border-border/60 pb-2">
                  {isHi ? `पंचायत संपत्ति रजिस्टर (${assets.length})` : `Public Assets Inventory (${assets.length})`}
                </h3>
                {assets.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई संपत्ति दर्ज नहीं है।' : 'No public assets registered yet.'}</div>
                ) : (
                  <div className="space-y-2">
                    {assets.map((a) => (
                      <div key={a._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-foreground">{a.name}</div>
                          <div className="text-[11px] text-muted-foreground">{[a.assetType, a.wardNumber, a.location].filter(Boolean).join(' · ')}</div>
                        </div>
                        <select
                          value={a.condition}
                          onChange={async (e) => {
                            try {
                              await api.put(`/complaints/assets/${a._id}`, { condition: e.target.value });
                              toast.success(isHi ? 'स्थिति अपडेट हुई' : 'Asset condition updated');
                              loadPanel();
                            } catch {
                              toast.error('Failed to update');
                            }
                          }}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${
                            a.condition === 'Working' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30' :
                            a.condition === 'Needs Repair' ? 'bg-amber-500/10 text-amber-700 border-amber-500/30' :
                            'bg-rose-500/10 text-rose-700 border-rose-500/30'
                          }`}
                        >
                          <option value="Working">Working</option>
                          <option value="Needs Repair">Needs Repair</option>
                          <option value="Non-Functional">Non-Functional</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <RoleDashboardView
              title={isHi ? 'ग्राम पंचायत डैशबोर्ड' : 'Gram Panchayat Dashboard'}
              subtitle={`${officer?.village || (isHi ? 'ग्राम पंचायत' : 'Gram Panchayat')} — ${isHi ? 'दैनिक संचालन सारांश' : 'Daily operations overview'}`}
              completionPct={resolutionRate}
              kpis={[
                { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: stats.total || 0, tone: 'text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
                { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
                { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resolutionRate}%`, tone: 'text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
                { label: isHi ? 'विकास कार्य' : 'Vikas Karya', value: works.length, tone: 'text-sky-600', hint: `${completedWorks} ${isHi ? 'पूर्ण' : 'completed'}`, onClick: () => setActiveTab('works') },
              ]}
              recentTitle={isHi ? 'ताज़ा पंचायत शिकायतें' : 'Recent Panchayat Complaints'}
              recentItems={complaints.slice(0, 5).map((c) => ({
                id: c._id,
                title: `${c.ticketId || c._id} — ${c.category || (isHi ? 'शिकायत' : 'Complaint')}`,
                meta: `${c.wardNumber || '—'} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}`,
                badge: statusLabel(c.status),
                onClick: () => setActiveTab('complaints'),
              }))}
              highlights={[
                { label: isHi ? 'शिकायत निस्तारण दर' : 'Complaint Resolution Rate', value: `${resolutionRate}%` },
                { label: isHi ? 'सक्रिय सूचनाएं व मुनादी' : 'Active Notices', value: notices.length },
                { label: isHi ? 'विकास कार्य औसत प्रगति' : 'Works Avg Progress', value: `${avgProgress}%` },
                { label: isHi ? 'पंचायत टीम सदस्य' : 'Panchayat Team Members', value: members.length },
              ]}
              quickActions={[
                { label: isHi ? 'शिकायतें देखें' : 'Complaints', onClick: () => setActiveTab('complaints') },
                { label: isHi ? 'विश्लेषण' : 'Analytics', onClick: () => setActiveTab('analytics') },
                { label: isHi ? 'रिपोर्ट डाउनलोड' : 'Reports', onClick: () => setActiveTab('reports') },
              ]}
              extraSections={(() => {
                const wardCounts = complaints.reduce((acc, c) => {
                  const w = c.wardNumber || (isHi ? 'वार्ड अज्ञात' : 'Unassigned Ward');
                  if (!acc[w]) acc[w] = { total: 0, pending: 0 };
                  acc[w].total += 1;
                  if (c.status !== 'Resolved') acc[w].pending += 1;
                  return acc;
                }, {});
                const wardRows = Object.entries(wardCounts).sort((a, b) => b[1].pending - a[1].pending);
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                          {isHi ? 'गाँव के विकास कार्य व बजट प्रगति' : 'Active Vikas Karya & Budget Progress'}
                        </h4>
                        <button type="button" onClick={() => setActiveTab('works')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                          {isHi ? 'प्रबंधित करें →' : 'Manage Works →'}
                        </button>
                      </div>
                      {works.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'अभी कोई विकास कार्य दर्ज नहीं है' : 'No development works logged yet'}</p>
                      ) : (
                        <div className="space-y-2">
                          {works.slice(0, 4).map((w) => {
                            const thumb = w.photos?.[0] || w.imageUrl;
                            return (
                              <div key={w._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 flex items-center gap-2.5">
                                {thumb && (
                                  <img src={thumb} alt={w.title} className="w-10 h-10 rounded-lg object-cover border border-border shrink-0" />
                                )}
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between text-xs font-bold gap-2">
                                    <span className="text-foreground truncate">{w.title}</span>
                                    <span className="text-emerald-600 shrink-0">{w.progress || 0}%</span>
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">₹{Number(w.budget || 0).toLocaleString('en-IN')} · {w.wardNumber || w.category}</div>
                                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.min(100, w.progress || 0)}%` }} />
                                  </div>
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
                          {isHi ? 'वार्ड-वार लंबित शिकायतें' : 'Ward-Wise Issue Breakdown'}
                        </h4>
                        <button type="button" onClick={() => setActiveTab('team')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                          {isHi ? 'टीम व वार्ड →' : 'Team & Wards →'}
                        </button>
                      </div>
                      {wardRows.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई वार्ड शिकायत नहीं' : 'No ward complaints yet'}</p>
                      ) : (
                        <div className="space-y-2">
                          {wardRows.slice(0, 5).map(([wardName, info]) => (
                            <div key={wardName} className="p-2.5 rounded-lg bg-background/60 border border-border/70 flex items-center justify-between text-xs">
                              <span className="font-bold text-foreground truncate">{wardName}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-bold">
                                  {info.pending} {isHi ? 'लंबित' : 'pending'}
                                </span>
                                <span className="text-[10px] text-muted-foreground">/ {info.total}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            />
          )}

          {/* TAB 6: ANALYTICS */}
          {activeTab === 'analytics' && (() => {
            const categoryCounts = complaints.reduce((acc, c) => {
              const key = c.category || (isHi ? 'अन्य' : 'Other');
              acc[key] = (acc[key] || 0) + 1;
              return acc;
            }, {});
            const barData = Object.entries(categoryCounts)
              .map(([name, value]) => ({ name, value }))
              .sort((a, b) => b.value - a.value);
            const pieData = [
              { name: isHi ? 'लंबित' : 'Submitted', value: stats.submitted || 0 },
              { name: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress || 0 },
              { name: isHi ? 'निस्तारित' : 'Resolved', value: stats.resolved || 0 },
            ];
            return (
              <RoleAnalyticsView
                title={isHi ? 'ग्राम पंचायत विश्लेषण' : 'Panchayat Analytics'}
                subtitle={`${officer?.village || (isHi ? 'ग्राम पंचायत' : 'Gram Panchayat')} — ${isHi ? 'श्रेणी व स्थिति चार्ट' : 'Category & status charts'}`}
                kpis={[
                  { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: stats.total || 0, tone: 'text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
                  { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resolutionRate}%`, tone: 'text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
                  { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
                  { label: isHi ? 'कार्य औसत प्रगति' : 'Works Avg Progress', value: `${avgProgress}%`, tone: 'text-sky-600', hint: `${completedWorks}/${works.length} ${isHi ? 'पूर्ण' : 'completed'}`, onClick: () => setActiveTab('works') },
                ]}
                barData={barData}
                barTitle={isHi ? 'श्रेणीवार शिकायतें' : 'Complaints by Category'}
                pieData={pieData}
                pieTitle={isHi ? 'शिकायत स्थिति वितरण' : 'Complaint Status Distribution'}
              />
            );
          })()}

          {/* TAB 7: REPORTS & EXPORT */}
          {activeTab === 'reports' && (() => {
            const reportRows = [
              ...complaints.map((c) => ({
                _id: `c-${c._id}`,
                type: isHi ? 'शिकायत' : 'Complaint',
                title: c.ticketId || c._id,
                ward: c.wardNumber || '—',
                category: c.category || '—',
                status: statusLabel(c.status),
                detail: c.officerRemark || c.description || '—',
                date: c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—',
              })),
              ...works.map((w) => ({
                _id: `w-${w._id}`,
                type: isHi ? 'विकास कार्य' : 'Vikas Karya',
                title: w.title || '—',
                ward: w.wardNumber || '—',
                category: w.category || '—',
                status: `${w.progress || 0}% (${statusLabel(w.status)})`,
                detail: `₹${Number(w.budget || 0).toLocaleString('en-IN')}`,
                date: w.createdAt ? new Date(w.createdAt).toLocaleDateString('en-IN') : '—',
              })),
            ];
            const reportColumns = [
              { key: 'type', label: isHi ? 'प्रकार' : 'Type' },
              { key: 'title', label: isHi ? 'शीर्षक / टिकट' : 'Title / Ticket' },
              { key: 'ward', label: isHi ? 'वार्ड' : 'Ward' },
              { key: 'category', label: isHi ? 'श्रेणी' : 'Category' },
              { key: 'status', label: isHi ? 'स्थिति' : 'Status' },
              { key: 'detail', label: isHi ? 'विवरण / बजट' : 'Detail / Budget' },
              { key: 'date', label: isHi ? 'तिथि' : 'Date' },
            ];
            return (
              <RoleReportsView
                title={isHi ? 'ग्राम पंचायत रिपोर्ट' : 'Panchayat Reports'}
                subtitle={`${officer?.village || (isHi ? 'ग्राम पंचायत' : 'Gram Panchayat')} — ${isHi ? 'सभी शिकायतें व विकास कार्य निर्यात करें' : 'Export all complaints & development works'}`}
                filename={`panchayat-report-${(officer?.village || 'village').toLowerCase().replace(/\s+/g, '-')}`}
                kpis={[
                  { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: stats.total || 0, tone: 'text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
                  { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resolutionRate}%`, tone: 'text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
                  { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
                  { label: isHi ? 'कार्य औसत प्रगति' : 'Works Avg Progress', value: `${avgProgress}%`, tone: 'text-sky-600', hint: `${completedWorks}/${works.length} ${isHi ? 'पूर्ण' : 'completed'}`, onClick: () => setActiveTab('works') },
                ]}
                columns={reportColumns}
                rows={reportRows}
              />
            );
          })()}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteComplaintId)}
        onClose={() => setDeleteComplaintId(null)}
        onConfirm={confirmDeleteComplaint}
        title={isHi ? 'शिकायत हटाएं?' : 'Delete Complaint?'}
        message={isHi ? 'क्या आप वाकई इस शिकायत को स्थायी रूप से हटाना चाहते हैं?' : 'Are you sure you want to permanently remove this complaint?'}
        confirmText={isHi ? 'हाँ, हटाएं' : 'Delete'}
        variant="danger"
      />
    </div>
  );

  if (!standalone) return mainContent;

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Full-Height Dedicated Officer Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-60 bg-card border-r border-border flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          <div className="h-12 px-3.5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs">G</div>
              <div>
                <div className="text-xs font-extrabold text-foreground leading-tight">GramSathi</div>
                <div className="text-[10px] font-semibold text-emerald-600">{roleBadgeLabel}</div>
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          {officer?.village && (
            <div className="mx-2.5 mt-2.5 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px]">
              <div className="font-extrabold text-emerald-800 dark:text-emerald-300 truncate">{officer.village}</div>
              <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400 truncate">
                {officer.block ? `${officer.block}, ` : ''}{officer.district || ''}
              </div>
            </div>
          )}

          <div className="p-2 space-y-0.5 mt-1">
            <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              {isHi ? 'पंचायत प्रबंधन' : 'Panchayat Console'}
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active ? 'bg-emerald-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== null && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${active ? 'bg-white/20 text-white' : 'bg-secondary text-foreground'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-2 border-t border-border space-y-0.5">
          <button type="button" onClick={() => navigate('/panchayat')} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer">
            <ExternalLink className="w-3.5 h-3.5" /> {isHi ? 'पब्लिक पंचायत पोर्टल' : 'Public Portal'}
          </button>
          <button type="button" onClick={() => navigate('/')} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer">
            <Home className="w-3.5 h-3.5" /> {isHi ? 'मुख्य वेबसाइट' : 'View Live Site'}
          </button>
          <button type="button" onClick={() => navigate('/profile')} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer">
            <User className="w-3.5 h-3.5" /> {isHi ? 'मेरी प्रोफ़ाइल' : 'My Profile'}
          </button>
          <button
            type="button"
            onClick={() => { dispatch(logout()); navigate('/login'); }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> {isHi ? 'लॉग आउट' : 'Logout'}
          </button>
        </div>
      </aside>

      {/* Right Workspace Column (Compact Topbar + Scrollable Body) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-12 bg-card border-b border-border px-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg bg-secondary text-foreground">
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-muted-foreground truncate">
              {isHi ? 'ग्राम प्रधान' : 'Panchayat'} <span className="mx-1">/</span>
              <span className="text-foreground font-extrabold">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5" /> {isHi ? 'रिपोर्ट (Excel/PDF)' : 'Reports (Excel/PDF)'}
            </button>
            <button
              type="button"
              onClick={loadPanel}
              title={isHi ? 'रीफ्रेश करें' : 'Refresh'}
              className="p-1.5 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-emerald-600 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => i18n.changeLanguage(isHi ? 'en' : 'hi')}
              className="px-2 py-1 rounded-lg border border-border text-[11px] font-extrabold text-foreground hover:bg-secondary cursor-pointer"
            >
              {isHi ? 'EN' : 'हिन्दी'}
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <NotificationDropdown />
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center cursor-pointer"
              title={officer?.name || 'Profile'}
            >
              {(officer?.name || 'P').charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-18 lg:pb-3">
          {mainContent}
        </main>

        {/* Native App Bottom Tab Bar on Mobile (< lg) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border pb-safe shadow-[0_-4px_18px_rgba(0,0,0,0.06)]">
          <div className="flex justify-around items-center h-14 px-1">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="relative flex flex-col items-center justify-center flex-1 h-full gap-0.5 active:scale-95 transition-transform cursor-pointer"
                >
                  <div className={`px-2.5 py-1 rounded-full transition-colors ${active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                    <Icon className="w-4 h-4" strokeWidth={active ? 2.4 : 1.9} />
                  </div>
                  <span className={`text-[9.5px] leading-none truncate max-w-[64px] ${active ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : 'text-muted-foreground font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default PanchayatPanel;
