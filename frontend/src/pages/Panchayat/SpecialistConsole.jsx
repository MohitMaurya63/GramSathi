import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FileText, ShieldCheck, Sprout, HeartPulse, Megaphone, Send,
  Bookmark, ExternalLink, AlertTriangle, CheckCircle2, ClipboardList,
  LayoutDashboard, BarChart3, FileSpreadsheet, RefreshCw, Printer
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const ROLE_CONFIG = {
  lekhpal: {
    hiTitle: 'लेखपाल / राजस्व पैनल',
    enTitle: 'Lekhpal / Revenue Console',
    hiSection: 'राजस्व कार्य',
    enSection: 'Revenue Desk',
  },
  csc_operator: {
    hiTitle: 'CSC / जन सेवा केंद्र',
    enTitle: 'CSC / VLE Console',
    hiSection: 'नागरिक सेवाएं',
    enSection: 'CSC Services',
  },
  krishi_expert: {
    hiTitle: 'कृषि मित्र / सलाहकार',
    enTitle: 'Krishi Expert Console',
    hiSection: 'कृषि सलाह',
    enSection: 'Agri Advisory',
  },
  health_worker: {
    hiTitle: 'आशा / स्वास्थ्य कार्यकर्ता',
    enTitle: 'ASHA / Health Console',
    hiSection: 'स्वास्थ्य व SOS',
    enSection: 'Health & SOS',
  },
};

const SpecialistConsole = ({ roleKey = 'lekhpal', standalone = true }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const cfg = ROLE_CONFIG[roleKey] || ROLE_CONFIG.lekhpal;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [cscApps, setCscApps] = useState([]);
  const [cropQueries, setCropQueries] = useState([]);
  const [notices, setNotices] = useState([]);
  const [sosList, setSosList] = useState([]);

  // Forms & replies
  const [verifyNotes, setVerifyNotes] = useState({});
  const [cropReplies, setCropReplies] = useState({});
  const [citizenName, setCitizenName] = useState('');
  const [citizenMobile, setCitizenMobile] = useState('');
  const [schemeName, setSchemeName] = useState('');
  const [appDetails, setAppDetails] = useState('');
  const [savingApp, setSavingApp] = useState(false);

  const defaultExpiry = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  };
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeExpiry, setNoticeExpiry] = useState(defaultExpiry);
  const [publishing, setPublishing] = useState(false);
  const [certNotes, setCertNotes] = useState({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      if (roleKey === 'lekhpal') {
        const [res, aRes] = await Promise.all([
          api.get('/complaints/my-panchayat').catch(() => ({ data: {} })),
          api.get('/complaints/csc-applications').catch(() => ({ data: { data: [] } })),
        ]);
        setComplaints(res.data?.data || []);
        setNotices(res.data?.notices || []);
        setCscApps(aRes.data?.data || []);
      } else if (roleKey === 'csc_operator') {
        const [aRes, sRes, nRes] = await Promise.all([
          api.get('/complaints/csc-applications').catch(() => ({ data: { data: [] } })),
          api.get('/schemes?limit=20').catch(() => ({ data: { data: [] } })),
          api.get('/complaints/notices').catch(() => ({ data: { data: [] } })),
        ]);
        setCscApps(aRes.data?.data || []);
        const list = Array.isArray(sRes.data?.data) ? sRes.data.data : (Array.isArray(sRes.data) ? sRes.data : []);
        setSchemes(list);
        setNotices(nRes.data?.data || []);
      } else if (roleKey === 'krishi_expert') {
        const [qRes, nRes] = await Promise.all([
          api.get('/complaints/crop-queries').catch(() => ({ data: { data: [] } })),
          api.get('/complaints/notices').catch(() => ({ data: { data: [] } })),
        ]);
        setCropQueries(qRes.data?.data || []);
        setNotices(nRes.data?.data || []);
      } else if (roleKey === 'health_worker') {
        const [sosRes, nRes] = await Promise.all([
          api.get('/emergency/sos/logs').catch(() => ({ data: { logs: [] } })),
          api.get('/complaints/notices').catch(() => ({ data: { data: [] } })),
        ]);
        setSosList(Array.isArray(sosRes.data?.logs) ? sosRes.data.logs : []);
        setNotices(nRes.data?.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [roleKey]);

  useEffect(() => {
    document.title = `${isHi ? cfg.hiTitle : cfg.enTitle} | GramSathi`;
    loadData();
  }, [loadData, isHi, cfg]);

  const handleLekhpalVerify = async (id) => {
    try {
      await api.put(`/complaints/${id}/ward-verify`, {
        remark: verifyNotes[id] || (isHi ? 'लेखपाल द्वारा राजस्व जांच पूर्ण' : 'Field verification completed by Lekhpal'),
      });
      toast.success(isHi ? 'राजस्व रिपोर्ट दर्ज हुई!' : 'Revenue report submitted!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleCreateCscApp = async (e) => {
    e.preventDefault();
    if (!citizenName.trim() || !schemeName.trim()) return;
    try {
      setSavingApp(true);
      await api.post('/complaints/csc-applications', {
        citizenName: citizenName.trim(),
        citizenMobile: citizenMobile.trim(),
        schemeOrCrop: schemeName.trim(),
        details: appDetails.trim(),
      });
      toast.success(isHi ? 'आवेदन दर्ज हो गया!' : 'Application logged!');
      setCitizenName('');
      setCitizenMobile('');
      setSchemeName('');
      setAppDetails('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSavingApp(false);
    }
  };

  const handleUpdateCscStatus = async (id, status, expertReply) => {
    try {
      await api.put(`/complaints/csc-applications/${id}`, {
        status,
        ...(expertReply !== undefined ? { expertReply } : {}),
      });
      toast.success(isHi ? `स्थिति "${status}" अपडेट हुई` : `Status updated to ${status}`);
      loadData();
    } catch {
      toast.error('Failed');
    }
  };

  const handleReplyCropQuery = async (id) => {
    const reply = (cropReplies[id] || '').trim();
    if (!reply) {
      toast.error(isHi ? 'कृपया सलाह लिखें' : 'Please enter advice');
      return;
    }
    try {
      await api.put(`/complaints/crop-queries/${id}`, { expertReply: reply, status: 'Completed' });
      toast.success(isHi ? 'फसल सलाह भेजी गई!' : 'Expert advice saved!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handlePublishAdvisory = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim() || !noticeExpiry) return;
    try {
      setPublishing(true);
      await api.post('/complaints/notices', {
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        village: user?.village || '',
        district: user?.district || '',
        state: user?.state || '',
        expiryDate: noticeExpiry,
      });
      toast.success(isHi ? 'सूचना / सलाह प्रकाशित हुई!' : 'Advisory published!');
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeExpiry(defaultExpiry());
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const dashboardTab = { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard };
  const analyticsTab = { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 };
  const reportsTab = { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet };

  const navItems =
    roleKey === 'lekhpal'
      ? [
          dashboardTab,
          { id: 'primary', label: isHi ? 'राजस्व व भूमि जांच' : 'Revenue Verification', count: complaints.length, icon: FileText },
          { id: 'certificates', label: isHi ? 'प्रमाण-पत्र जांच' : 'Certificate Verification', count: cscApps.length, icon: ClipboardList },
          { id: 'notices', label: isHi ? 'पंचायत सूचनाएं' : 'Notices', count: notices.length, icon: Megaphone },
          analyticsTab,
          reportsTab,
        ]
      : roleKey === 'csc_operator'
      ? [
          dashboardTab,
          { id: 'primary', label: isHi ? 'आवेदन ट्रैकर' : 'Application Tracker', count: cscApps.length, icon: ClipboardList },
          { id: 'schemes', label: isHi ? 'सरकारी योजनाएं' : 'Govt Schemes', count: schemes.length, icon: Bookmark },
          { id: 'notices', label: isHi ? 'गाँव की सूचनाएं' : 'Village Notices', count: notices.length, icon: Megaphone },
          analyticsTab,
          reportsTab,
        ]
      : roleKey === 'krishi_expert'
      ? [
          dashboardTab,
          { id: 'primary', label: isHi ? 'किसान फसल प्रश्न' : 'Crop Queries', count: cropQueries.length, icon: Sprout },
          { id: 'notices', label: isHi ? 'फसल सलाह जारी करें' : 'Publish Advisory', count: notices.length, icon: Megaphone },
          analyticsTab,
          reportsTab,
        ]
      : [
          dashboardTab,
          { id: 'primary', label: isHi ? 'SOS व स्वास्थ्य अलर्ट' : 'SOS & Health Alerts', count: sosList.length, icon: HeartPulse },
          { id: 'notices', label: isHi ? 'स्वास्थ्य शिविर सूचना' : 'Health Camp Notice', count: notices.length, icon: Megaphone },
          analyticsTab,
          reportsTab,
        ];

  const groupCount = (items, getKey) => {
    const counts = items.reduce((acc, item) => {
      const k = getKey(item) || (isHi ? 'अन्य' : 'Other');
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const buildRoleViewProps = () => {
    const locationSub = [user?.village, user?.block, user?.district].filter(Boolean).join(', ');
    const commonActions = [
      { label: isHi ? 'मुख्य कार्य खोलें' : 'Open Desk', onClick: () => setActiveTab('primary') },
      { label: isHi ? 'विश्लेषण देखें' : 'View Analytics', onClick: () => setActiveTab('analytics') },
      { label: isHi ? 'रिपोर्ट डाउनलोड' : 'Download Reports', onClick: () => setActiveTab('reports') },
    ];
    if (roleKey === 'lekhpal') {
      const submitted = complaints.filter((c) => c.status === 'Submitted').length;
      const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
      const resolved = complaints.filter((c) => c.status === 'Resolved').length;
      return {
        title: isHi ? 'लेखपाल / राजस्व विश्लेषण रिपोर्ट' : 'Lekhpal / Revenue Analytics & Reports',
        subtitle: locationSub || (isHi ? 'राजस्व व भूमि सत्यापन सारांश' : 'Revenue & field verification summary'),
        filename: 'lekhpal-revenue-report',
        completionPct: complaints.length > 0 ? Math.round((resolved / complaints.length) * 100) : 0,
        kpis: [
          { label: isHi ? 'कुल मामले' : 'Total Cases', value: complaints.length, tone: 'text-violet-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'लंबित' : 'Submitted', value: submitted, tone: 'text-amber-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'प्रगति पर' : 'In Progress', value: inProgress, tone: 'text-sky-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'निस्तारित' : 'Resolved', value: resolved, tone: 'text-emerald-600', onClick: () => setActiveTab('primary') },
        ],
        recentTitle: isHi ? 'ताज़ा राजस्व मामले' : 'Recent Revenue Cases',
        recentItems: complaints.slice(0, 5).map((c) => ({
          id: c._id,
          title: `${c.ticketId || ''} · ${c.category || (isHi ? 'राजस्व' : 'Revenue')}`,
          meta: c.village || c.description || '',
          badge: c.status,
          onClick: () => setActiveTab('primary'),
        })),
        quickActions: commonActions,
        highlights: [
          { label: isHi ? 'कुल लंबित मामले' : 'Pending Cases', value: submitted },
          { label: isHi ? 'सक्रिय पंचायत सूचनाएं' : 'Active Notices', value: notices.length },
          { label: isHi ? 'निस्तारित मामले' : 'Resolved Cases', value: resolved },
        ],
        barTitle: isHi ? 'श्रेणीवार राजस्व मामले' : 'Cases by Category',
        barData: groupCount(complaints, (c) => c.serviceType || c.category),
        pieTitle: isHi ? 'मामलों की स्थिति' : 'Case Status Distribution',
        pieData: [
          { name: isHi ? 'लंबित' : 'Submitted', value: submitted },
          { name: isHi ? 'प्रगति पर' : 'In Progress', value: inProgress },
          { name: isHi ? 'निस्तारित' : 'Resolved', value: resolved },
        ],
        columns: [
          { key: 'ticketId', label: isHi ? 'टिकट ID' : 'Ticket ID' },
          { key: 'category', label: isHi ? 'श्रेणी' : 'Category' },
          { key: 'village', label: isHi ? 'गाँव' : 'Village' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status' },
          {
            key: 'createdAt',
            label: isHi ? 'तिथि' : 'Date',
            accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'),
          },
        ],
        rows: complaints,
      };
    }

    if (roleKey === 'csc_operator') {
      const submitted = cscApps.filter((a) => a.status === 'Submitted').length;
      const inReview = cscApps.filter((a) => a.status === 'In Review').length;
      const approved = cscApps.filter((a) => a.status === 'Approved').length;
      const rejected = cscApps.filter((a) => a.status === 'Rejected').length;
      return {
        title: isHi ? 'CSC / जन सेवा केंद्र रिपोर्ट' : 'CSC / VLE Service Analytics & Reports',
        subtitle: locationSub || (isHi ? 'नागरिक आवेदन व योजना सारांश' : 'Citizen applications & schemes summary'),
        filename: 'csc-applications-report',
        completionPct: cscApps.length > 0 ? Math.round((approved / cscApps.length) * 100) : 0,
        kpis: [
          { label: isHi ? 'कुल आवेदन' : 'Total Applications', value: cscApps.length, tone: 'text-violet-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'लंबित' : 'Submitted', value: submitted, tone: 'text-amber-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'समीक्षाधीन' : 'In Review', value: inReview, tone: 'text-sky-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'स्वीकृत' : 'Approved', value: approved, tone: 'text-emerald-600', onClick: () => setActiveTab('primary') },
        ],
        recentTitle: isHi ? 'ताज़ा नागरिक आवेदन' : 'Recent Citizen Applications',
        recentItems: cscApps.slice(0, 5).map((a) => ({
          id: a._id,
          title: `${a.citizenName || ''} · ${a.schemeOrCrop || ''}`,
          meta: a.citizenMobile || a.details || '',
          badge: a.status,
          onClick: () => setActiveTab('primary'),
        })),
        quickActions: commonActions,
        highlights: [
          { label: isHi ? 'उपलब्ध सरकारी योजनाएं' : 'Available Govt Schemes', value: schemes.length },
          { label: isHi ? 'स्वीकृत आवेदन' : 'Approved Applications', value: approved },
          { label: isHi ? 'गाँव की सूचनाएं' : 'Village Notices', value: notices.length },
        ],
        barTitle: isHi ? 'योजनावार आवेदन' : 'Applications by Service / Scheme',
        barData: groupCount(cscApps, (a) => a.serviceType || a.category || a.schemeOrCrop),
        pieTitle: isHi ? 'आवेदन स्थिति वितरण' : 'Application Status Distribution',
        pieData: [
          { name: isHi ? 'लंबित' : 'Submitted', value: submitted },
          { name: isHi ? 'समीक्षाधीन' : 'In Review', value: inReview },
          { name: isHi ? 'स्वीकृत' : 'Approved', value: approved },
          { name: isHi ? 'अस्वीकृत' : 'Rejected', value: rejected },
        ],
        columns: [
          { key: 'citizenName', label: isHi ? 'नागरिक नाम' : 'Citizen Name' },
          { key: 'citizenMobile', label: isHi ? 'मोबाइल' : 'Mobile' },
          { key: 'schemeOrCrop', label: isHi ? 'योजना / सेवा' : 'Scheme / Service' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status' },
          {
            key: 'createdAt',
            label: isHi ? 'तिथि' : 'Date',
            accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'),
          },
        ],
        rows: cscApps,
      };
    }

    if (roleKey === 'krishi_expert') {
      const completed = cropQueries.filter((q) => q.status === 'Completed').length;
      const pending = cropQueries.length - completed;
      return {
        title: isHi ? 'कृषि मित्र विश्लेषण एवं रिपोर्ट' : 'Krishi Expert Analytics & Reports',
        subtitle: locationSub || (isHi ? 'किसान फसल प्रश्न व सलाह सारांश' : 'Farmer crop queries & advisory summary'),
        filename: 'krishi-advisory-report',
        completionPct: cropQueries.length > 0 ? Math.round((completed / cropQueries.length) * 100) : 0,
        kpis: [
          { label: isHi ? 'कुल प्रश्न' : 'Total Queries', value: cropQueries.length, tone: 'text-violet-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'लंबित प्रश्न' : 'Pending Queries', value: pending, tone: 'text-amber-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'सलाह दी गई' : 'Completed', value: completed, tone: 'text-emerald-600', onClick: () => setActiveTab('primary') },
          { label: isHi ? 'जारी सलाह' : 'Advisories', value: notices.length, tone: 'text-sky-600', onClick: () => setActiveTab('notices') },
        ],
        recentTitle: isHi ? 'ताज़ा किसान प्रश्न' : 'Recent Farmer Queries',
        recentItems: cropQueries.slice(0, 5).map((q) => ({
          id: q._id,
          title: `${q.citizenName || ''} · ${q.schemeOrCrop || ''}`,
          meta: q.details || q.expertReply || '',
          badge: q.status,
          onClick: () => setActiveTab('primary'),
        })),
        quickActions: commonActions,
        highlights: [
          { label: isHi ? 'लंबित फसल प्रश्न' : 'Pending Crop Queries', value: pending },
          { label: isHi ? 'सलाह पूर्ण' : 'Advisories Completed', value: completed },
          { label: isHi ? 'प्रकाशन सूचनाएं' : 'Published Advisories', value: notices.length },
        ],
        barTitle: isHi ? 'फसल / विषयवार प्रश्न' : 'Queries by Crop / Category',
        barData: groupCount(cropQueries, (q) => q.serviceType || q.category || q.schemeOrCrop),
        pieTitle: isHi ? 'प्रश्न स्थिति वितरण' : 'Query Status Distribution',
        pieData: [
          { name: isHi ? 'लंबित' : 'Pending', value: pending },
          { name: isHi ? 'पूर्ण' : 'Completed', value: completed },
        ],
        columns: [
          { key: 'citizenName', label: isHi ? 'किसान का नाम' : 'Farmer Name' },
          { key: 'schemeOrCrop', label: isHi ? 'फसल / विषय' : 'Crop / Topic' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status' },
          { key: 'expertReply', label: isHi ? 'विशेषज्ञ सलाह' : 'Expert Advice' },
          {
            key: 'createdAt',
            label: isHi ? 'तिथि' : 'Date',
            accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'),
          },
        ],
        rows: cropQueries,
      };
    }

    // health_worker
    const resolved = sosList.filter((s) => ['resolved', 'completed', 'closed'].includes((s.status || '').toLowerCase())).length;
    const active = sosList.length - resolved;
    return {
      title: isHi ? 'आशा / स्वास्थ्य कार्यकर्ता रिपोर्ट' : 'ASHA / Health Worker Analytics & Reports',
      subtitle: locationSub || (isHi ? 'SOS अलर्ट व स्वास्थ्य सेवा सारांश' : 'SOS alerts & health camp summary'),
      filename: 'health-worker-sos-report',
      completionPct: sosList.length > 0 ? Math.round((resolved / sosList.length) * 100) : 0,
      kpis: [
        { label: isHi ? 'कुल SOS अलर्ट' : 'Total SOS Alerts', value: sosList.length, tone: 'text-rose-600', onClick: () => setActiveTab('primary') },
        { label: isHi ? 'सक्रिय / लंबित' : 'Active / Pending', value: active, tone: 'text-amber-600', onClick: () => setActiveTab('primary') },
        { label: isHi ? 'निस्तारित' : 'Resolved', value: resolved, tone: 'text-emerald-600', onClick: () => setActiveTab('primary') },
        { label: isHi ? 'स्वास्थ्य सूचनाएं' : 'Health Notices', value: notices.length, tone: 'text-sky-600', onClick: () => setActiveTab('notices') },
      ],
      recentTitle: isHi ? 'ताज़ा SOS अलर्ट' : 'Recent SOS Alerts',
      recentItems: sosList.slice(0, 5).map((s) => ({
        id: s._id,
        title: s.emergencyType || 'Medical SOS',
        meta: s.address || s.village || '',
        badge: s.status || 'Active',
        onClick: () => setActiveTab('primary'),
      })),
      quickActions: commonActions,
      highlights: [
        { label: isHi ? 'सक्रिय SOS अलर्ट' : 'Active SOS Alerts', value: active },
        { label: isHi ? 'निस्तारित SOS' : 'Resolved SOS', value: resolved },
        { label: isHi ? 'स्वास्थ्य शिविर सूचनाएं' : 'Health Camp Notices', value: notices.length },
      ],
      barTitle: isHi ? 'आपातकाल प्रकार के अनुसार SOS' : 'SOS Logs by Emergency Type',
      barData: groupCount(sosList, (s) => s.serviceType || s.category || s.emergencyType || 'Medical SOS'),
      pieTitle: isHi ? 'SOS स्थिति वितरण' : 'SOS Status Distribution',
      pieData: groupCount(sosList, (s) => s.status || 'Active'),
      columns: [
        { key: 'emergencyType', label: isHi ? 'आपातकाल प्रकार' : 'Emergency Type', accessor: (r) => r.emergencyType || 'Medical SOS' },
        { key: 'status', label: isHi ? 'स्थिति' : 'Status' },
        { key: 'address', label: isHi ? 'स्थान / गाँव' : 'Location / Village', accessor: (r) => r.address || r.village || '—' },
        {
          key: 'createdAt',
          label: isHi ? 'तिथि' : 'Date',
          accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'),
        },
      ],
      rows: sosList,
    };
  };

  const embeddedHeader = (
    <div className="bg-card rounded-xl border border-border px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-foreground leading-tight">
            {isHi ? cfg.hiTitle : cfg.enTitle}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {isHi ? cfg.hiSection : cfg.enSection}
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
              {tab.label}
              {tab.count !== null && tab.count !== undefined ? ` (${tab.count})` : ''}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={loadData}
          className="p-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground cursor-pointer"
          title={isHi ? 'ताज़ा करें' : 'Refresh'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );

  const body = (
    <div className="space-y-3">
      {!standalone && embeddedHeader}
      {/* LEKHPAL */}
      {roleKey === 'lekhpal' && activeTab === 'primary' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            {isHi ? 'गाँव की शिकायतें व राजस्व स्थलीय रिपोर्ट' : 'Village Revenue & Field Verification Queue'}
          </h3>
          {complaints.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई मामला लंबित नहीं है।' : 'No pending cases.'}</div>
          ) : complaints.map((c) => (
            <div key={c._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span>{c.ticketId} · {c.category} ({c.village})</span>
                <span className="px-2 py-0.5 rounded bg-secondary text-[10px]">{c.status}</span>
              </div>
              <p className="text-xs text-muted-foreground">{c.description}</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={verifyNotes[c._id] || ''}
                  onChange={(e) => setVerifyNotes((p) => ({ ...p, [c._id]: e.target.value }))}
                  placeholder={isHi ? 'राजस्व / फसल नुकसान जांच टिप्पणी...' : 'Enter revenue / crop inspection report...'}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background"
                />
                <button type="button" onClick={() => handleLekhpalVerify(c._id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  {isHi ? 'रिपोर्ट भेजें' : 'Submit Report'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LEKHPAL: CERTIFICATE / NIWAS / INCOME FIELD VERIFICATION */}
      {roleKey === 'lekhpal' && activeTab === 'certificates' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-emerald-600" />
            {isHi ? `निवास / आय / जाति / परिवार नकल सत्यापन (${cscApps.length})` : `Citizen Certificate Field Verification (${cscApps.length})`}
          </h3>
          {cscApps.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई आवेदन लंबित नहीं है।' : 'No applications pending verification.'}</div>
          ) : cscApps.map((a) => (
            <div key={a._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold gap-2">
                <span>{a.schemeOrCrop} — {a.citizenName} {a.citizenMobile ? `(${a.citizenMobile})` : ''}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 text-[10px] shrink-0">{a.status}</span>
              </div>
              {a.details && <p className="text-[11px] text-muted-foreground">{a.details}</p>}
              {Array.isArray(a.documents) && a.documents.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {a.documents.map((d, di) => (
                    <a key={d.url + di} href={d.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline">
                      📎 {d.name || 'Document'}
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={certNotes[a._id] ?? a.expertReply ?? ''}
                  onChange={(e) => setCertNotes((p) => ({ ...p, [a._id]: e.target.value }))}
                  placeholder={isHi ? 'लेखपाल जांच रिपोर्ट / टिप्पणी...' : 'Lekhpal field verification report...'}
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background"
                />
                {['In Review', 'Approved', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateCscStatus(a._id, st, certNotes[a._id] ?? a.expertReply ?? '')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      a.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-background text-foreground border-border'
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

      {/* CSC OPERATOR: APPLICATION TRACKER */}
      {roleKey === 'csc_operator' && activeTab === 'primary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <form onSubmit={handleCreateCscApp} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase text-foreground">{isHi ? 'नया नागरिक आवेदन दर्ज करें' : 'Log Citizen Scheme Application'}</h3>
            <input type="text" value={citizenName} onChange={(e) => setCitizenName(e.target.value)} placeholder={isHi ? 'ग्रामीण का पूरा नाम' : 'Citizen Full Name'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <input type="text" value={citizenMobile} onChange={(e) => setCitizenMobile(e.target.value)} placeholder={isHi ? 'मोबाइल नंबर' : 'Mobile Number'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
            <input type="text" value={schemeName} onChange={(e) => setSchemeName(e.target.value)} placeholder={isHi ? 'योजना / प्रमाणपत्र का नाम (जैसे: PM-KISAN)' : 'Scheme / Certificate Name'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <textarea rows={2} value={appDetails} onChange={(e) => setAppDetails(e.target.value)} placeholder={isHi ? 'दस्तावेज़ व विवरण...' : 'Document notes...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" />
            <button type="submit" disabled={savingApp} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
              {savingApp ? (isHi ? 'सेव हो रहा...' : 'Saving...') : (isHi ? '+ आवेदन दर्ज करें' : '+ Log Application')}
            </button>
          </form>

          <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 space-y-2 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase text-foreground">{isHi ? `दर्ज आवेदन (${cscApps.length})` : `Logged Applications (${cscApps.length})`}</h3>
            {cscApps.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई आवेदन दर्ज नहीं है।' : 'No applications logged yet.'}</div>
            ) : cscApps.map((a) => (
              <div key={a._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-foreground">{a.citizenName} · <span className="text-emerald-600">{a.schemeOrCrop}</span></div>
                  <div className="text-[11px] text-muted-foreground">{a.citizenMobile || '—'} {a.details ? `· ${a.details}` : ''}</div>
                  {a.expertReply && (
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                      {isHi ? 'अधिकारी रिपोर्ट:' : 'Officer Note:'} {a.expertReply}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const w = window.open('', '_blank', 'width=720,height=640');
                      if (!w) return;
                      w.document.write(`
                        <html><head><title>CSC Receipt - ${a.schemeOrCrop}</title>
                        <style>body{font-family:Arial,sans-serif;padding:32px;color:#111}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px;border:1px solid #ddd;font-size:13px}</style></head>
                        <body>
                          <h1 style="font-size:18px;margin:0">GramSathi CSC — Application Acknowledgement</h1>
                          <p style="font-size:12px;color:#555">Ref ID: ${(a._id || '').slice(-8).toUpperCase()} | Date: ${new Date(a.createdAt || Date.now()).toLocaleDateString('en-IN')}</p>
                          <table>
                            <tr><td><strong>Applicant</strong></td><td>${a.citizenName} (${a.citizenMobile || '—'})</td></tr>
                            <tr><td><strong>Service / Scheme</strong></td><td>${a.schemeOrCrop}</td></tr>
                            <tr><td><strong>Status</strong></td><td>${a.status}</td></tr>
                            <tr><td><strong>Details</strong></td><td>${a.details || '—'}</td></tr>
                            ${a.expertReply ? `<tr><td><strong>Officer Note</strong></td><td>${a.expertReply}</td></tr>` : ''}
                          </table>
                          <script>window.print();</script>
                        </body></html>
                      `);
                      w.document.close();
                    }}
                    className="px-2 py-1 rounded-lg border border-border bg-background text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3 h-3" /> {isHi ? 'रसीद' : 'Receipt'}
                  </button>
                  <select
                    value={a.status}
                    onChange={(e) => handleUpdateCscStatus(a._id, e.target.value)}
                    className="px-2 py-1 text-[11px] font-bold rounded-lg border border-border bg-background cursor-pointer"
                  >
                    <option value="Submitted">Submitted</option>
                    <option value="In Review">In Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CSC OPERATOR: SCHEMES LIST */}
      {roleKey === 'csc_operator' && activeTab === 'schemes' && (
        <div className="space-y-2.5">
          <div className="flex justify-between items-center bg-card p-3 rounded-xl border border-border">
            <div>
              <h3 className="text-sm font-extrabold text-foreground">{isHi ? 'नागरिक योजना सहायता केंद्र' : 'Citizen Scheme Assistance Desk'}</h3>
              <p className="text-[11px] text-muted-foreground">{isHi ? 'ग्रामीणों की पात्रता जांचें और सरकारी योजनाओं में आवेदन कराएं।' : 'Check eligibility and assist villagers with applications.'}</p>
            </div>
            <button type="button" onClick={() => navigate('/scheme-checker')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
              {isHi ? 'पात्रता जांचें' : 'Eligibility Checker'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {schemes.map((s) => (
              <div key={s._id} className="bg-card p-3 rounded-xl border border-border flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-foreground">{s.title}</div>
                  <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{s.description}</div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded">{s.department || 'Govt'}</span>
                  <button type="button" onClick={() => navigate(`/schemes/${s._id}`)} className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1 cursor-pointer">
                    {isHi ? 'विवरण / आवेदन' : 'Open'} <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KRISHI EXPERT: CROP QUERIES */}
      {roleKey === 'krishi_expert' && activeTab === 'primary' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
            <Sprout className="w-4 h-4 text-emerald-600" />
            {isHi ? 'किसानों के फसल प्रश्न' : 'Farmer Crop Advisory Queue'}
          </h3>
          {cropQueries.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'अभी कोई किसान प्रश्न लंबित नहीं है।' : 'No pending farmer crop queries.'}</div>
          ) : cropQueries.map((q) => (
            <div key={q._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span>{q.citizenName} · <span className="text-emerald-600">{q.schemeOrCrop}</span></span>
                <span className="px-2 py-0.5 rounded bg-secondary text-[10px]">{q.status}</span>
              </div>
              <p className="text-xs text-muted-foreground">{q.details}</p>
              {q.expertReply && (
                <div className="p-2 rounded-lg bg-emerald-500/10 text-[11px] text-emerald-800 dark:text-emerald-300">
                  <strong>{isHi ? 'सलाह:' : 'Advice:'}</strong> {q.expertReply}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cropReplies[q._id] || ''}
                  onChange={(e) => setCropReplies((p) => ({ ...p, [q._id]: e.target.value }))}
                  placeholder={isHi ? 'दवाई / खाद की सही सलाह लिखें...' : 'Write expert treatment / fertilizer advice...'}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background"
                />
                <button type="button" onClick={() => handleReplyCropQuery(q._id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  {isHi ? 'सलाह भेजें' : 'Send Advice'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LEKHPAL: CERTIFICATE / NIWAS / INCOME FIELD VERIFICATION */}
      {roleKey === 'lekhpal' && activeTab === 'certificates' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-emerald-600" />
            {isHi ? `निवास / आय / जाति / परिवार नकल सत्यापन (${cscApps.length})` : `Citizen Certificate Field Verification (${cscApps.length})`}
          </h3>
          {cscApps.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई आवेदन लंबित नहीं है।' : 'No applications pending verification.'}</div>
          ) : cscApps.map((a) => (
            <div key={a._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold gap-2">
                <span>{a.schemeOrCrop} — {a.citizenName} {a.citizenMobile ? `(${a.citizenMobile})` : ''}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 text-[10px] shrink-0">{a.status}</span>
              </div>
              {a.details && <p className="text-[11px] text-muted-foreground">{a.details}</p>}
              {Array.isArray(a.documents) && a.documents.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {a.documents.map((d, di) => (
                    <a key={d.url + di} href={d.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline">
                      📎 {d.name || 'Document'}
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={certNotes[a._id] ?? a.expertReply ?? ''}
                  onChange={(e) => setCertNotes((p) => ({ ...p, [a._id]: e.target.value }))}
                  placeholder={isHi ? 'लेखपाल जांच रिपोर्ट / टिप्पणी...' : 'Lekhpal field verification report...'}
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background"
                />
                {['In Review', 'Approved', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateCscStatus(a._id, st, certNotes[a._id] ?? a.expertReply ?? '')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      a.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-background text-foreground border-border'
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

      {/* ADVISORIES / NOTICES */}
      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          {(roleKey === 'krishi_expert' || roleKey === 'health_worker') && (
            <form onSubmit={handlePublishAdvisory} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2">
              <h3 className="text-xs font-extrabold uppercase text-foreground">
                {roleKey === 'krishi_expert'
                  ? (isHi ? 'नई कृषि / फसल सलाह जारी करें' : 'Publish Crop & Weather Advisory')
                  : (isHi ? 'स्वास्थ्य / टीकाकरण शिविर सूचना' : 'Publish Health / Vaccination Notice')}
              </h3>
              <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder={isHi ? 'शीर्षक लिखें' : 'Title'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
              <textarea rows={3} value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} placeholder={isHi ? 'पूरी जानकारी लिखें...' : 'Details...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'समाप्ति तिथि *' : 'Expiry Date *'}</label>
                <input type="date" value={noticeExpiry} min={new Date().toISOString().split('T')[0]} onChange={(e) => setNoticeExpiry(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
              </div>
              <button type="submit" disabled={publishing} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                <Send className="w-3.5 h-3.5" /> {publishing ? (isHi ? 'जारी हो रहा...' : 'Publishing...') : (isHi ? 'प्रकाशित करें' : 'Publish')}
              </button>
            </form>
          )}
          <div className={`${(roleKey === 'krishi_expert' || roleKey === 'health_worker') ? 'lg:col-span-7' : 'lg:col-span-12'} bg-card rounded-xl border border-border p-3 space-y-2`}>
            <h3 className="text-xs font-extrabold uppercase text-foreground">{isHi ? 'सक्रिय सूचनाएं व सलाह' : 'Active Advisories & Notices'}</h3>
            {notices.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई सूचना नहीं है।' : 'No notices yet.'}</div>
            ) : notices.map((n) => (
              <div key={n._id} className="p-2.5 rounded-xl border border-border bg-secondary/15">
                <div className="text-xs font-bold text-foreground">{n.title}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{n.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HEALTH WORKER SOS */}
      {roleKey === 'health_worker' && activeTab === 'primary' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              {isHi ? 'गाँव के SOS आपातकालीन अलर्ट' : 'Emergency SOS Alerts'}
            </h3>
            <button type="button" onClick={() => navigate('/emergency')} className="text-xs font-bold text-emerald-600 cursor-pointer">
              {isHi ? 'आपातकालीन नंबर →' : 'Emergency Contacts →'}
            </button>
          </div>
          {sosList.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-600 mb-1" />
              {isHi ? 'अभी कोई सक्रिय SOS आपातकाल नहीं है।' : 'No active SOS alerts right now.'}
            </div>
          ) : sosList.map((s) => (
            <div key={s._id} className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/5 text-xs">
              <div className="font-bold text-rose-700 dark:text-rose-300">{s.emergencyType || 'Medical SOS'} · {s.status}</div>
              <div className="text-[11px] text-muted-foreground">{s.address || s.village}</div>
            </div>
          ))}
        </div>
      )}

      {/* LEKHPAL: CERTIFICATE / NIWAS / INCOME FIELD VERIFICATION */}
      {roleKey === 'lekhpal' && activeTab === 'certificates' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2.5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase text-foreground flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-emerald-600" />
            {isHi ? `निवास / आय / जाति / परिवार नकल सत्यापन (${cscApps.length})` : `Citizen Certificate Field Verification (${cscApps.length})`}
          </h3>
          {cscApps.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई आवेदन लंबित नहीं है।' : 'No applications pending verification.'}</div>
          ) : cscApps.map((a) => (
            <div key={a._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold gap-2">
                <span>{a.schemeOrCrop} — {a.citizenName} {a.citizenMobile ? `(${a.citizenMobile})` : ''}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 text-[10px] shrink-0">{a.status}</span>
              </div>
              {a.details && <p className="text-[11px] text-muted-foreground">{a.details}</p>}
              {Array.isArray(a.documents) && a.documents.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {a.documents.map((d, di) => (
                    <a key={d.url + di} href={d.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline">
                      📎 {d.name || 'Document'}
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={certNotes[a._id] ?? a.expertReply ?? ''}
                  onChange={(e) => setCertNotes((p) => ({ ...p, [a._id]: e.target.value }))}
                  placeholder={isHi ? 'लेखपाल जांच रिपोर्ट / टिप्पणी...' : 'Lekhpal field verification report...'}
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background"
                />
                {['In Review', 'Approved', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateCscStatus(a._id, st, certNotes[a._id] ?? a.expertReply ?? '')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      a.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-background text-foreground border-border'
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
      {/* DASHBOARD, ANALYTICS & REPORTS */}
      {activeTab === 'dashboard' && (
        <RoleDashboardView {...buildRoleViewProps()} />
      )}
      {activeTab === 'analytics' && (
        <RoleAnalyticsView {...buildRoleViewProps()} />
      )}
      {activeTab === 'reports' && (
        <RoleReportsView {...buildRoleViewProps()} />
      )}
    </div>
  );

  if (!standalone) return body;

  return (
    <ConsoleLayout
      consoleTitle={isHi ? cfg.hiTitle : cfg.enTitle}
      sectionLabel={isHi ? cfg.hiSection : cfg.enSection}
      locationTitle={user?.village || user?.district || 'GramSathi'}
      locationSub={[user?.block, user?.district, user?.state].filter(Boolean).join(', ')}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={loadData}
      loading={loading}
      avatarLetter={user?.name || 'O'}
    >
      {body}
    </ConsoleLayout>
  );
};

export default SpecialistConsole;
