import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2, MessageSquareWarning, Camera, MapPin, Navigation,
  CheckCircle2, Clock, AlertCircle, Search, ExternalLink, Megaphone, ShieldCheck,
  Mic, MicOff, Hammer, Users, Phone, X, Share2, Crosshair, Plus, Printer, Calendar, Image as ImageIcon,
  Star, RotateCcw, FileCheck2
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import { compressImageFile } from '../../utils/compressImage';
import { useLocationContext } from '../../context/LocationContext';
import LocationSelector from '../../components/common/LocationSelector';

const COMPLAINT_KEY = 'gramsathi_panchayat_complaints_v1';
const NOTICE_CACHE_KEY = 'gramsathi_panchayat_notices_v1';

const STATUS_BADGE = {
  Submitted: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
  'In Progress': 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20',
  Resolved: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
};

const PanchayatHub = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector((s) => s.auth);
  const {
    state: ctxState,
    district: ctxDistrict,
    block: ctxBlock,
    village: ctxVillage,
    setFullLocation,
    detectGps
  } = useLocationContext();

  const activeState = user?.state || ctxState || '';
  const activeDistrict = user?.district || ctxDistrict || '';
  const activeBlock = user?.block || ctxBlock || '';
  const userVillage = ctxVillage || user?.village || '';
  const isOfficer = ['panchayat_admin', 'sachiv', 'admin', 'super_admin'].includes(user?.role);

  const [searchParams, setSearchParams] = useSearchParams();
  const VALID_TABS = ['complaints', 'notices', 'works', 'gram-sabha', 'certificates', 'officials'];
  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(VALID_TABS.includes(urlTab) ? urlTab : 'complaints');
  const [selectedWork, setSelectedWork] = useState(null);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [lightboxImg, setLightboxImg] = useState(null);

  useEffect(() => {
    if (urlTab && VALID_TABS.includes(urlTab) && urlTab !== activeTab) {
      const t = setTimeout(() => setActiveTab(urlTab), 0);
      return () => clearTimeout(t);
    }
  }, [urlTab]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    next.delete('workId');
    next.delete('noticeId');
    setSearchParams(next, { replace: true });
  };
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [works, setWorks] = useState([]);
  const [officials, setOfficials] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [fundSummary, setFundSummary] = useState({ totalGrants: 0, totalSpent: 0, balance: 0 });
  const [fundEntries, setFundEntries] = useState([]);
  const [fundFY, setFundFY] = useState('all');
  const [certApps, setCertApps] = useState([]);
  const [certType, setCertType] = useState('Pariwar Register Nakal');
  const [certDetails, setCertDetails] = useState('');
  const [certDocs, setCertDocs] = useState([]);
  const [uploadingCertDoc, setUploadingCertDoc] = useState(false);
  const [submittingCert, setSubmittingCert] = useState(false);
  const [listening, setListening] = useState(false);

  const [locModalOpen, setLocModalOpen] = useState(false);
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [tempLoc, setTempLoc] = useState({ state: '', district: '', block: '', village: '' });

  const [complaints, setComplaints] = useState(() => {
    try {
      const saved = localStorage.getItem(COMPLAINT_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [issueCategories, setIssueCategories] = useState([]);
  const [wardsList, setWardsList] = useState([]);

  const [category, setCategory] = useState('');
  const [village, setVillage] = useState(userVillage);
  const [wardNumber, setWardNumber] = useState(user?.wardNumber || 'Ward 1');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState('');
  const [gps, setGps] = useState(null);
  const [detectingGps, setDetectingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [trackQuery, setTrackQuery] = useState('');
  const [trackedTicket, setTrackedTicket] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (userVillage) {
      const t = setTimeout(() => setVillage(userVillage), 0);
      return () => clearTimeout(t);
    }
  }, [userVillage]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (activeState) params.set('state', activeState);
    if (activeDistrict) params.set('district', activeDistrict);
    if (village || userVillage) params.set('village', village || userVillage);

    api.get(`/complaints/meta?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        const cats = Array.isArray(res.data?.issueCategories) ? res.data.issueCategories : [];
        const wards = Array.isArray(res.data?.wards) ? res.data.wards : [];
        setIssueCategories(cats);
        setWardsList(wards);
        if (cats.length > 0 && !category) setCategory(cats[0].label);
        if (wards.length > 0 && !wards.includes(wardNumber)) setWardNumber(wards[0]);
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, [activeState, activeDistrict, village, userVillage]);

  useEffect(() => {
    document.title = isHi ? 'ग्राम पंचायत सूचना व शिकायत पोर्टल | ग्राम साथी' : 'Panchayat Notice Board & Complaint Tracker | GramSathi';
    const scopeParams = new URLSearchParams();
    if (activeState) scopeParams.set('state', activeState);
    if (activeDistrict) scopeParams.set('district', activeDistrict);
    if (userVillage) scopeParams.set('village', userVillage);

    const villageOnlyParams = new URLSearchParams();
    if (userVillage) villageOnlyParams.set('village', userVillage);

    const districtOnlyParams = new URLSearchParams();
    if (activeDistrict) districtOnlyParams.set('district', activeDistrict);

    const fetchWithFallback = async (endpoint) => {
      let res = await api.get(`${endpoint}?${scopeParams.toString()}`);
      let list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      if (list.length === 0 && userVillage) {
        res = await api.get(`${endpoint}?${villageOnlyParams.toString()}`);
        list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      }
      if (list.length === 0 && activeDistrict) {
        res = await api.get(`${endpoint}?${districtOnlyParams.toString()}`);
        list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      }
      return list;
    };

    const fetchNotices = async () => {
      try {
        setLoadingNotices(true);
        const list = await fetchWithFallback('/complaints/notices');
        setNotices(list);
        const targetNoticeId = searchParams.get('noticeId');
        if (targetNoticeId) {
          const found = list.find((n) => String(n._id) === String(targetNoticeId));
          if (found) setSelectedNotice(found);
        }
        if (list.length > 0) localStorage.setItem(NOTICE_CACHE_KEY, JSON.stringify(list));
      } catch {
        try {
          const cached = localStorage.getItem(NOTICE_CACHE_KEY);
          setNotices(cached ? JSON.parse(cached) : []);
        } catch {
          setNotices([]);
        }
      } finally {
        setLoadingNotices(false);
      }
    };

    const fetchComplaints = async () => {
      try {
        const list = await fetchWithFallback('/complaints');
        const normalized = list.map((c) => ({
          id: c._id,
          ticketId: c.ticketId,
          category: c.category,
          village: c.village,
          wardNumber: c.wardNumber,
          district: c.district,
          description: c.description,
          photo: c.photo,
          gps: c.gps,
          status: c.status,
          officerRemark: c.officerRemark || '',
          createdAt: new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
          synced: true,
        }));
        setComplaints(normalized);
      } catch { /* ignore */ }
    };

    const fetchWorksAndOfficials = async () => {
      try {
        const [worksList, dirList, sabhaRes, fundsRes] = await Promise.all([
          fetchWithFallback('/complaints/works'),
          fetchWithFallback('/complaints/directory'),
          fetchWithFallback('/complaints/gram-sabha').catch(() => []),
          api.get(`/complaints/funds?${scopeParams.toString()}`).catch(() => ({ data: { summary: { totalGrants: 0, totalSpent: 0, balance: 0 } } })),
        ]);
        setWorks(worksList);
        setOfficials(dirList);
        setMeetings(Array.isArray(sabhaRes) ? sabhaRes : []);
        if (fundsRes.data?.summary) setFundSummary(fundsRes.data.summary);
        if (Array.isArray(fundsRes.data?.data)) setFundEntries(fundsRes.data.data);
        const targetWorkId = searchParams.get('workId');
        if (targetWorkId) {
          const found = worksList.find((w) => String(w._id) === String(targetWorkId));
          if (found) setSelectedWork(found);
        }
      } catch { /* ignore */ }
    };

    const fetchCertApps = async () => {
      if (!user) return;
      try {
        const res = await api.get('/complaints/csc-applications');
        setCertApps(res.data?.data || []);
      } catch {
        setCertApps([]);
      }
    };

    fetchNotices();
    fetchComplaints();
    fetchWorksAndOfficials();
    fetchCertApps();
  }, [activeState, activeDistrict, userVillage, isHi]);

  const startHindiVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error(isHi ? 'वॉइस टाइपिंग Chrome / Edge में काम करती है' : 'Voice typing is supported in Chrome / Edge browsers');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        setDescription((prev) => (prev ? `${prev} ${spoken}` : spoken));
        toast.success(isHi ? 'आवाज़ दर्ज हो गई!' : 'Voice captured!');
      }
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error(isHi ? 'आवाज़ नहीं समझी जा सकी' : 'Could not capture voice');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  useEffect(() => {
    try {
      localStorage.setItem(COMPLAINT_KEY, JSON.stringify(complaints));
    } catch { /* ignore */ }
  }, [complaints]);

  useEffect(() => {
    const syncOfflineComplaints = async () => {
      if (!navigator.onLine) return;
      const unsynced = complaints.filter((c) => c.synced === false);
      if (unsynced.length === 0) return;

      let syncedCount = 0;
      const syncedMap = new Map();
      for (const item of unsynced) {
        try {
          const res = await api.post('/complaints', {
            category: item.category,
            state: activeState,
            district: activeDistrict,
            block: activeBlock,
            village: item.village,
            wardNumber: item.wardNumber || wardNumber,
            description: item.description,
            photo: item.photo || '',
            gps: item.gps || undefined,
          });
          if (res.data?.data?._id) {
            syncedMap.set(item.id, res.data.data);
            syncedCount++;
          }
        } catch { /* ignore */ }
      }
      if (syncedCount > 0) {
        setComplaints((prev) =>
          prev.map((c) => {
            const s = syncedMap.get(c.id);
            return s ? { ...c, id: s._id, ticketId: s.ticketId, synced: true } : c;
          })
        );
        toast.success(isHi ? `${syncedCount} ऑफ़लाइन शिकायत सिंक हो गई!` : `${syncedCount} offline complaint(s) synced!`);
      }
    };

    syncOfflineComplaints();
    window.addEventListener('online', syncOfflineComplaints);
    return () => window.removeEventListener('online', syncOfflineComplaints);
  }, [complaints.length, activeState, activeDistrict, activeBlock, isHi]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error(isHi ? 'कृपया 3MB से छोटी फोटो चुनें' : 'Please choose an image under 3MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhoto(reader.result);
      toast.success(isHi ? 'फोटो संलग्न हो गई' : 'Photo attached');
    };
    reader.readAsDataURL(file);
  };

  const captureGPS = () => {
    if (!('geolocation' in navigator)) {
      toast.error(isHi ? 'इस डिवाइस पर GPS उपलब्ध नहीं है' : 'GPS not supported');
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          lat: +pos.coords.latitude.toFixed(5),
          lng: +pos.coords.longitude.toFixed(5),
        });
        setDetectingGps(false);
        toast.success(isHi ? 'GPS लोकेशन जुड़ गई!' : 'GPS location tagged!');
      },
      () => {
        setDetectingGps(false);
        toast.error(isHi ? 'GPS अनुमति नहीं मिली' : 'Unable to fetch GPS');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!village.trim() || !description.trim()) {
      toast.error(isHi ? 'कृपया गाँव और समस्या का विवरण भरें' : 'Please enter village and problem details');
      return;
    }

    const payload = {
      category,
      state: activeState,
      district: activeDistrict,
      block: activeBlock,
      village: village.trim(),
      wardNumber,
      description: description.trim(),
      photo,
      gps,
    };

    try {
      setSubmitting(true);
      const res = await api.post('/complaints', payload);
      const saved = res.data?.data;
      const entry = {
        id: saved._id,
        ticketId: saved.ticketId,
        category: saved.category,
        village: saved.village,
        wardNumber: saved.wardNumber,
        description: saved.description,
        photo: saved.photo,
        gps: saved.gps,
        status: saved.status,
        createdAt: new Date(saved.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        synced: true,
      };
      setComplaints((prev) => [entry, ...prev]);
      toast.success(isHi ? `शिकायत दर्ज! टिकट ID: ${entry.ticketId}` : `Complaint Registered! Ticket ID: ${entry.ticketId}`);
    } catch {
      const ticketId = `GS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const offlineEntry = {
        id: Date.now(),
        ticketId,
        ...payload,
        status: 'Submitted',
        createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        synced: false,
      };
      setComplaints((prev) => [offlineEntry, ...prev]);
      toast.success(isHi ? `ऑफ़लाइन सेव! टिकट ID: ${ticketId}` : `Saved offline! Ticket ID: ${ticketId}`);
    } finally {
      setSubmitting(false);
    }

    setDescription('');
    setPhoto('');
    setGps(null);
    setComplaintModalOpen(false);
  };

  const handlePrintComplaint = (c) => {
    const win = window.open('', '_blank', 'width=680,height=520');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Complaint Ticket ${c.ticketId} — GramSathi</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; }
            .box { border: 2px solid #059669; border-radius: 12px; padding: 20px; }
            h1 { margin: 0 0 6px; font-size: 18px; color: #059669; }
            .row { margin: 8px 0; font-size: 13px; }
            .label { font-weight: bold; color: #475569; }
          </style>
        </head>
        <body>
          <div class="box">
            <h1>GramSathi — Gram Panchayat Complaint Receipt</h1>
            <div class="row"><span class="label">Ticket ID:</span> ${c.ticketId}</div>
            <div class="row"><span class="label">Status:</span> ${c.status}</div>
            <div class="row"><span class="label">Category:</span> ${c.category}</div>
            <div class="row"><span class="label">Village / Ward:</span> ${c.village}${c.wardNumber ? ` (${c.wardNumber})` : ''}</div>
            <div class="row"><span class="label">Date:</span> ${c.createdAt}</div>
            <div class="row"><span class="label">Details:</span> ${c.description}</div>
            ${c.officerRemark ? `<div class="row"><span class="label">Officer Remark:</span> ${c.officerRemark}</div>` : ''}
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleShareComplaint = (c) => {
    const msg = `GramSathi Complaint ${c.ticketId}\nVillage: ${c.village}${c.wardNumber ? ` (${c.wardNumber})` : ''}\nIssue: ${c.category}\nDetails: ${c.description}\nStatus: ${c.status}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const filteredComplaints = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (c.ticketId || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.village || '').toLowerCase().includes(q) ||
        (c.wardNumber || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
      );
    });
  }, [complaints, trackQuery, statusFilter]);

  const pendingCount = complaints.filter((c) => c.status === 'Submitted').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const totalBudget = works.reduce((acc, w) => acc + (Number(w.budget) || 0), 0);

  return (
    <div className="w-full px-1 sm:px-2 py-0 space-y-2.5">
      {/* Compact Header & Tabs + Village Switcher */}
      <div className="bg-card rounded-2xl border border-border p-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'ग्राम पंचायत व शिकायत पोर्टल' : 'Gram Panchayat & Complaint Tracker'}
            </h1>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 flex-wrap mt-0.5">
              <button
                type="button"
                onClick={() => {
                  setTempLoc({ state: activeState, district: activeDistrict, block: activeBlock, village: userVillage });
                  setLocModalOpen(true);
                }}
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                <MapPin className="w-3 h-3" />
                {[userVillage, activeBlock, activeDistrict, activeState].filter(Boolean).join(', ') || (isHi ? 'अपना गाँव चुनें' : 'Select Village')}
                <span className="text-[10px] opacity-80">({isHi ? 'बदलें' : 'Change'})</span>
              </button>
              {isOfficer && (
                <Link
                  to={user?.role === 'panchayat_admin' || user?.role === 'sachiv' ? '/panchayat-panel' : '/admin/panchayat'}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700"
                >
                  <ShieldCheck className="w-3 h-3" /> {isHi ? 'अधिकारी पैनल' : 'Officer Panel'}
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border overflow-x-auto no-scrollbar">
          {[
            { id: 'complaints', label: isHi ? `शिकायतें (${complaints.length})` : `Complaints (${complaints.length})`, icon: MessageSquareWarning },
            { id: 'notices', label: isHi ? `सूचना पट्ट (${notices.length})` : `Notices (${notices.length})`, icon: Megaphone },
            { id: 'works', label: isHi ? `विकास कार्य (${works.length})` : `Vikas Karya (${works.length})`, icon: Hammer },
            { id: 'gram-sabha', label: isHi ? `ग्राम सभा (${meetings.length})` : `Gram Sabha (${meetings.length})`, icon: Calendar },
            { id: 'certificates', label: isHi ? `प्रमाण-पत्र (${certApps.length})` : `Certificates (${certApps.length})`, icon: FileCheck2 },
            { id: 'officials', label: isHi ? `अधिकारी (${officials.length})` : `Officials (${officials.length})`, icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  active ? 'bg-card text-emerald-600 shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live 4-Card Panchayat Summary Strip (Interactive) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', val: complaints.length, icon: MessageSquareWarning, tone: 'bg-secondary text-foreground', onClick: () => { setActiveTab('complaints'); setStatusFilter('all'); } },
          { label: isHi ? 'लंबित' : 'Pending', val: pendingCount, icon: AlertCircle, tone: 'bg-amber-500/10 text-amber-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Submitted'); } },
          { label: isHi ? 'निस्तारित' : 'Resolved', val: resolvedCount, icon: CheckCircle2, tone: 'bg-emerald-500/10 text-emerald-600', onClick: () => { setActiveTab('complaints'); setStatusFilter('Resolved'); } },
          { label: isHi ? 'विकास कार्य / बजट' : 'Works Budget', val: `₹${totalBudget.toLocaleString('en-IN')}`, icon: Hammer, tone: 'bg-sky-500/10 text-sky-600', onClick: () => setActiveTab('works') },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={k.onClick}
              className="bg-card rounded-xl border border-border hover:border-emerald-500/40 p-2.5 shadow-xs flex items-center gap-2.5 text-left transition-all cursor-pointer"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${k.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{k.label}</div>
                <div className="text-base font-black text-foreground leading-tight">{k.val}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMPLAINT TRACKER */}
      {activeTab === 'complaints' && (
        <div className="space-y-2.5">
          {/* Track Complaints List */}
          <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground mr-1">
                  {isHi ? `दर्ज शिकायतें (${filteredComplaints.length})` : `Tracked Complaints (${filteredComplaints.length})`}
                </h2>
                {['all', 'Submitted', 'In Progress', 'Resolved'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      statusFilter === st ? 'bg-emerald-600 text-white' : 'bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {st === 'all' ? (isHi ? 'सभी' : 'All') : st}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={isHi ? 'टिकट ID या वार्ड खोजें...' : 'Search ticket ID or ward...'}
                    value={trackQuery}
                    onChange={(e) => { setTrackQuery(e.target.value); if (!e.target.value.trim()) setTrackedTicket(null); }}
                    className="w-full pl-8 pr-2.5 py-1 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none"
                  />
                </div>
                {trackQuery.trim() && (
                  <button
                    type="button"
                    disabled={trackingLoading}
                    onClick={async () => {
                      try {
                        setTrackingLoading(true);
                        const { data } = await api.get(`/complaints/track?ticketId=${encodeURIComponent(trackQuery.trim())}`);
                        setTrackedTicket(data?.data || null);
                      } catch (err) {
                        setTrackedTicket(null);
                        toast.error(err.response?.data?.message || (isHi ? 'टिकट नहीं मिला' : 'Ticket not found'));
                      } finally {
                        setTrackingLoading(false);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {trackingLoading ? '...' : (isHi ? 'ट्रैक' : 'Track')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setComplaintModalOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isHi ? 'नई शिकायत' : 'Add New'}
                </button>
              </div>
            </div>

            {trackedTicket && (
              <div className="p-3 rounded-xl border border-sky-500/40 bg-sky-500/5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-foreground">
                    <span className="font-mono text-sky-700 dark:text-sky-300 mr-2">{trackedTicket.ticketId}</span>
                    {trackedTicket.category} · {[trackedTicket.village, trackedTicket.district].filter(Boolean).join(', ')}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-600 text-white">{trackedTicket.status}</span>
                    <button type="button" onClick={() => setTrackedTicket(null)} className="text-xs text-muted-foreground hover:text-foreground cursor-pointer">×</button>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">{trackedTicket.description}</p>
                {trackedTicket.officerRemark && (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    {isHi ? 'अधिकारी टिप्पणी:' : 'Officer Remark:'} {trackedTicket.officerRemark}
                  </p>
                )}
              </div>
            )}

            {filteredComplaints.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border space-y-2">
                <MessageSquareWarning className="w-7 h-7 opacity-40" />
                <div>
                  <p className="text-xs font-semibold text-foreground">{isHi ? 'अभी कोई शिकायत दर्ज नहीं है' : 'No complaints filed yet'}</p>
                  <p className="text-[11px]">{isHi ? 'नई शिकायत दर्ज करने के लिए "Add New" पर क्लिक करें।' : 'Click "Add New" to file a village issue and get a tracking ticket.'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setComplaintModalOpen(true)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isHi ? 'नई शिकायत दर्ज करें' : 'Add New Complaint'}
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto thin-scrollbar pr-1">
                {filteredComplaints.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl bg-secondary/20 border border-border space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                            {c.ticketId}
                          </span>
                          <span className="text-xs font-bold text-foreground truncate">{c.category}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" /> {c.village}{c.wardNumber ? ` (${c.wardNumber})` : ''} · {c.createdAt}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${STATUS_BADGE[c.status] || STATUS_BADGE.Submitted}`}>
                        {c.status === 'Resolved' ? <CheckCircle2 className="w-3 h-3 inline mr-0.5" /> : c.status === 'In Progress' ? <Clock className="w-3 h-3 inline mr-0.5" /> : <AlertCircle className="w-3 h-3 inline mr-0.5" />}
                        {c.status}
                      </span>
                    </div>

                    <p className="text-xs text-foreground/90 leading-relaxed">{c.description}</p>

                    {/* 3-Step Ticket Progress Bar */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {[
                        { key: 'Submitted', label: isHi ? '1. दर्ज' : '1. Submitted' },
                        { key: 'In Progress', label: isHi ? '2. जांच जारी' : '2. In Progress' },
                        { key: 'Resolved', label: isHi ? '3. निस्तारित' : '3. Resolved' },
                      ].map((step, sIdx) => {
                        const activeIdx = c.status === 'Resolved' ? 2 : c.status === 'In Progress' ? 1 : 0;
                        const done = sIdx <= activeIdx;
                        return (
                          <div key={step.key} className="space-y-1">
                            <div className={`h-1 rounded-full ${done ? 'bg-emerald-500' : 'bg-border'}`} />
                            <div className={`text-[9px] font-bold ${done ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                              {step.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {c.officerRemark && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300">
                        <span className="font-bold">{isHi ? 'अधिकारी जवाब: ' : 'Officer Reply: '}</span>
                        {c.officerRemark}
                      </div>
                    )}

                    {c.photo && (
                      <img src={c.photo} alt="Issue evidence" className="w-full max-h-36 object-cover rounded-lg border border-border" />
                    )}

                    {c.status === 'Resolved' && c._id && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-secondary/40 border border-border/60 text-[11px]">
                        <div className="flex items-center gap-1">
                          <span className="font-semibold text-muted-foreground mr-1">{isHi ? 'संतुष्टि रेटिंग:' : 'Rate Resolution:'}</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={async () => {
                                try {
                                  const { data } = await api.put(`/complaints/${c._id}/feedback`, { rating: star });
                                  setComplaints((prev) => prev.map((it) => (it._id === c._id ? { ...it, citizenRating: data.data?.citizenRating ?? star } : it)));
                                  toast.success(isHi ? 'रेटिंग के लिए धन्यवाद!' : 'Rating saved!');
                                } catch {
                                  toast.error(isHi ? 'रेटिंग सेव नहीं हुई' : 'Failed to save rating');
                                }
                              }}
                              className="cursor-pointer p-0.5"
                              title={`${star} Star`}
                            >
                              <Star className={`w-3.5 h-3.5 ${(c.citizenRating || 0) >= star ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground'}`} />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const { data } = await api.put(`/complaints/${c._id}/feedback`, { action: 'reopen', feedback: 'Reopened by citizen for re-inspection' });
                              setComplaints((prev) => prev.map((it) => (it._id === c._id ? { ...it, status: data.data?.status || 'Submitted', reopenCount: (it.reopenCount || 0) + 1 } : it)));
                              toast.success(isHi ? 'शिकायत पुनः खोली गई!' : 'Complaint reopened for re-inspection!');
                            } catch {
                              toast.error(isHi ? 'पुनः खोलने में त्रुटि' : 'Failed to reopen');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 font-bold text-[10px] hover:bg-rose-500/20 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> {isHi ? 'काम नहीं हुआ? Reopen करें' : 'Not fixed? Reopen'}
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1.5 border-t border-border/50 text-[10px]">
                      {c.gps ? (
                        <a href={`https://maps.google.com/?q=${c.gps.lat},${c.gps.lng}`} target="_blank" rel="noreferrer" className="text-sky-600 font-bold hover:underline inline-flex items-center gap-1">
                          {isHi ? 'मैप देखें' : 'View GPS'} <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">{isHi ? `${c.village} ग्राम पंचायत` : `${c.village} Gram Panchayat`}</span>
                      )}
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => handlePrintComplaint(c)} className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-bold hover:underline cursor-pointer">
                          <Printer className="w-3 h-3" /> {isHi ? 'रसीद / PDF' : 'Receipt'}
                        </button>
                        <button type="button" onClick={() => handleShareComplaint(c)} className="inline-flex items-center gap-1 text-emerald-600 font-bold hover:underline cursor-pointer">
                          <Share2 className="w-3 h-3" /> {isHi ? 'WhatsApp' : 'Share'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PANCHAYAT NOTICE BOARD */}
      {activeTab === 'notices' && (
        <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
            {isHi ? 'आधिकारिक ग्राम पंचायत सूचनाएं व मुनादी' : 'Official Village Notices & Gram Sabha Updates'}
          </h2>
          {loadingNotices ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'लोड हो रहा है...' : 'Loading...'}</div>
          ) : notices.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'इस पंचायत के लिए अभी कोई सक्रिय सूचना नहीं है।' : 'No active notices for this Panchayat yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {notices.map((n, idx) => (
                <article
                  key={n._id || idx}
                  onClick={() => setSelectedNotice(n)}
                  className="p-3 rounded-xl bg-secondary/20 border border-border hover:border-amber-500/40 transition-all cursor-pointer space-y-2"
                >
                  {n.imageUrl && (
                    <div className="w-full h-36 rounded-lg overflow-hidden border border-border bg-secondary">
                      <img src={n.imageUrl} alt={n.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {n.type === 'circular' && (
                        <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-indigo-600 text-white shrink-0">
                          {n.goNumber ? `GO ${n.goNumber}` : 'GO Circular'}
                        </span>
                      )}
                      {n.type === 'show_cause' && (
                        <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-rose-600 text-white shrink-0">
                          {isHi ? 'चेतावनी' : 'Notice'}
                        </span>
                      )}
                      <h3 className="text-xs font-extrabold text-foreground">{n.title}</h3>
                    </div>
                    {n.priority === 'High' && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-rose-500/10 text-rose-600 shrink-0">
                        {isHi ? 'जरूरी' : 'Important'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-3">{n.content}</p>
                  <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                    <span>{n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN') : (isHi ? 'ग्राम पंचायत कार्यालय' : 'Gram Panchayat Office')}</span>
                    <div className="flex items-center gap-2">
                      {n.attachmentUrl && (
                        <a
                          href={n.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-indigo-600 font-bold hover:underline"
                        >
                          📄 PDF
                        </a>
                      )}
                      <span className="text-emerald-600 font-bold">
                        {isHi ? 'पूरा पढ़ें →' : 'View Details →'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VIKAS KARYA */}
      {activeTab === 'works' && (
        <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
            {isHi ? 'ग्राम पंचायत विकास कार्य व बजट पारदर्शिता' : 'Gram Panchayat Vikas Karya & Budget'}
          </h2>
          {works.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'इस ग्राम पंचायत में अभी कोई विकास कार्य दर्ज नहीं है।' : 'No development works published for this Gram Panchayat yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {works.map((w) => {
                const gallery = Array.from(new Set([...(Array.isArray(w.photos) ? w.photos : []), ...(w.imageUrl ? [w.imageUrl] : [])].filter(Boolean)));
                return (
                  <div
                    key={w._id}
                    onClick={() => setSelectedWork(w)}
                    className="p-3 rounded-xl bg-secondary/20 border border-border hover:border-emerald-500/50 transition-all cursor-pointer space-y-2.5"
                  >
                    {gallery.length > 0 && (
                      <div className="relative w-full h-40 rounded-lg overflow-hidden border border-border bg-secondary">
                        <img src={gallery[0]} alt={w.title} className="w-full h-full object-cover" />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold inline-flex items-center gap-1">
                          <Camera className="w-3 h-3" /> {gallery.length} {isHi ? 'फोटो' : gallery.length === 1 ? 'Photo' : 'Photos'}
                        </span>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold text-foreground">{w.title}</h3>
                        <p className="text-[10px] text-muted-foreground">{w.category} · {w.village}{w.wardNumber ? ` (${w.wardNumber})` : ''}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                        {w.status}
                      </span>
                    </div>
                    {w.description && <p className="text-[11px] text-muted-foreground line-clamp-2">{w.description}</p>}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="text-emerald-700 dark:text-emerald-400">{isHi ? 'बजट:' : 'Budget:'} ₹{Number(w.budget || 0).toLocaleString('en-IN')}</span>
                        <span className="text-foreground">{w.progress || 0}% {isHi ? 'पूर्ण' : 'Complete'}</span>
                      </div>
                      <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${w.progress || 0}%` }} />
                      </div>
                      {(w.socialAudit?.verifiedCount > 0 || w.socialAudit?.flaggedCount > 0) && (
                        <div className="flex items-center gap-2 text-[10px] font-bold pt-0.5">
                          <span className="text-emerald-600">✓ {w.socialAudit.verifiedCount || 0} {isHi ? 'सत्यापित' : 'Verified'}</span>
                          {w.socialAudit.flaggedCount > 0 && (
                            <span className="text-rose-600">⚠ {w.socialAudit.flaggedCount} {isHi ? 'शिकायत' : 'Flagged'}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px]">
                      <span className="text-muted-foreground inline-flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-sky-600" />
                        {gallery.length > 0
                          ? (isHi ? `${gallery.length} फोटो उपलब्ध` : `${gallery.length} photo(s) available`)
                          : (isHi ? 'फोटो अभी अपलोड नहीं' : 'No photos uploaded yet')}
                      </span>
                      <span className="text-emerald-600 font-bold hover:underline">
                        {isHi ? 'पूरा विवरण देखें →' : 'View Details & Photos →'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3B: GRAM SABHA MEETINGS & FUND TRANSPARENCY */}
      {activeTab === 'gram-sabha' && (
        <div className="space-y-3">
          <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
                {isHi ? 'ग्राम पंचायत निधि व खर्च पारदर्शिता (Fund Ledger)' : 'Gram Panchayat Fund & Expenditure Transparency'}
              </h2>
              <select value={fundFY} onChange={(e) => setFundFY(e.target.value)} className="px-2 py-1 text-[11px] font-bold rounded-lg bg-background border border-border">
                <option value="all">{isHi ? 'सभी वित्तीय वर्ष' : 'All FY'}</option>
                <option value="2026-27">FY 2026-27</option>
                <option value="2025-26">FY 2025-26</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल प्राप्त अनुदान' : 'Total Grants'}</div>
                <div className="text-sm font-black text-emerald-700 dark:text-emerald-400">₹{Number(fundSummary.totalGrants || 0).toLocaleString('en-IN')}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कुल खर्च' : 'Total Spent'}</div>
                <div className="text-sm font-black text-amber-700 dark:text-amber-400">₹{Number(fundSummary.totalSpent || 0).toLocaleString('en-IN')}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20">
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'शेष राशि' : 'Balance'}</div>
                <div className="text-sm font-black text-sky-700 dark:text-sky-400">₹{Number(fundSummary.balance || 0).toLocaleString('en-IN')}</div>
              </div>
            </div>
            {fundEntries.filter((f) => fundFY === 'all' || f.financialYear === fundFY).length > 0 && (
              <div className="space-y-1.5 pt-1">
                {fundEntries.filter((f) => fundFY === 'all' || f.financialYear === fundFY).slice(0, 10).map((f) => (
                  <div key={f._id} className="p-2 rounded-xl bg-secondary/20 border border-border flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-foreground">{f.title}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {[f.schemeSource, f.financialYear ? `FY ${f.financialYear}` : '', new Date(f.entryDate).toLocaleDateString('en-IN')].filter(Boolean).join(' · ')}
                        {f.voucherUrl && (
                          <a href={f.voucherUrl} target="_blank" rel="noreferrer" className="ml-2 text-indigo-600 font-bold hover:underline">
                            🧾 {isHi ? 'बिल देखें' : 'View Bill'}
                          </a>
                        )}
                      </div>
                    </div>
                    <span className={`font-black shrink-0 ${f.entryType === 'grant_received' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {f.entryType === 'grant_received' ? '+' : '-'}₹{Number(f.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
              {isHi ? 'ग्राम सभा बैठक व पारित प्रस्ताव (Resolutions)' : 'Gram Sabha Meetings & Passed Resolutions'}
            </h2>
            {meetings.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                {isHi ? 'इस ग्राम पंचायत की कोई ग्राम सभा बैठक अभी दर्ज नहीं है।' : 'No Gram Sabha meetings scheduled or recorded yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {meetings.map((m) => (
                  <div key={m._id} className="p-3 rounded-xl bg-secondary/20 border border-border space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-extrabold text-foreground">{m.title}</h3>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(m.meetingDate).toLocaleDateString('en-IN')} · {m.venue || 'Panchayat Bhawan'}
                          {m.attendanceCount > 0 ? ` · ${m.attendanceCount} ${isHi ? 'उपस्थित' : 'attended'}` : ''}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        {m.status}
                      </span>
                    </div>
                    {m.agenda && <p className="text-[11px] text-muted-foreground"><strong className="text-foreground">{isHi ? 'एजेंडा:' : 'Agenda:'}</strong> {m.agenda}</p>}
                    {m.resolutions && (
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300">
                        <strong>{isHi ? 'पारित प्रस्ताव: ' : 'Passed Resolutions: '}</strong>{m.resolutions}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3C: CITIZEN CERTIFICATE & SCHEME APPLICATIONS */}
      {activeTab === 'certificates' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user) {
                toast.error(isHi ? 'आवेदन करने के लिए कृपया लॉगिन करें' : 'Please login to apply');
                return;
              }
              try {
                setSubmittingCert(true);
                const { data } = await api.post('/complaints/csc-applications', {
                  schemeOrCrop: certType,
                  details: certDetails.trim(),
                  documents: certDocs,
                  village: userVillage || user.village || '',
                  block: activeBlock || user.block || '',
                  district: activeDistrict || user.district || '',
                  state: activeState || user.state || '',
                });
                if (data?.data) setCertApps((prev) => [data.data, ...prev]);
                setCertDetails('');
                setCertDocs([]);
                toast.success(isHi ? 'आवेदन सफलतापूर्वक जमा हुआ!' : 'Application submitted!');
              } catch (err) {
                toast.error(err.response?.data?.message || (isHi ? 'आवेदन जमा नहीं हो सका' : 'Failed to submit application'));
              } finally {
                setSubmittingCert(false);
              }
            }}
            className="lg:col-span-5 bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5 h-fit"
          >
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
              {isHi ? 'प्रमाण-पत्र / योजना आवेदन करें' : 'Apply for Panchayat Certificate / Scheme'}
            </h2>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">{isHi ? 'सेवा चुनें' : 'Select Service'}</label>
              <select
                value={certType}
                onChange={(e) => setCertType(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-xl bg-background border border-border text-foreground"
              >
                <option value="Pariwar Register Nakal">{isHi ? 'परिवार रजिस्टर नकल (Pariwar Nakal)' : 'Pariwar Register Nakal'}</option>
                <option value="Niwas / Residence Verification">{isHi ? 'निवास प्रमाण-पत्र सत्यापन (Residence)' : 'Niwas / Residence Verification'}</option>
                <option value="Birth / Death Registration">{isHi ? 'जन्म / मृत्यु पंजीकरण (Birth / Death)' : 'Birth / Death Registration'}</option>
                <option value="PM Awas / Pension Support">{isHi ? 'पीएम आवास / पेंशन सहायता' : 'PM Awas / Pension Support'}</option>
                <option value="Ration Card Modification">{isHi ? 'राशन कार्ड संशोधन' : 'Ration Card Modification'}</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={certDetails}
              onChange={(e) => setCertDetails(e.target.value)}
              placeholder={isHi ? 'परिवार के मुखिया का नाम, वार्ड नंबर या विवरण लिखें...' : 'Enter applicant details, ward no. or remarks...'}
              className="w-full px-2.5 py-2 text-xs rounded-xl bg-background border border-border text-foreground"
              required
            />
            <div className="p-2 rounded-xl border border-dashed border-border bg-secondary/20 space-y-1.5">
              <label className="block text-[10px] font-bold text-muted-foreground">
                {isHi ? 'दस्तावेज़ संलग्न करें (आधार / राशन / फोटो / PDF)' : 'Attach Supporting Doc (Aadhaar / Photo / PDF)'}
              </label>
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    setUploadingCertDoc(true);
                    const fd = new FormData();
                    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
                      fd.append('document', file);
                      const up = await api.post('/upload/document', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                      if (up.data?.url) setCertDocs((p) => [...p, { url: up.data.url, name: up.data.name || file.name }]);
                    } else {
                      fd.append('images', await compressImageFile(file));
                      const up = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                      if (up.data?.urls?.[0]) setCertDocs((p) => [...p, { url: up.data.urls[0], name: file.name }]);
                    }
                    toast.success(isHi ? 'दस्तावेज़ अपलोड हुआ' : 'Document attached');
                  } catch {
                    toast.error('Upload failed');
                  } finally {
                    setUploadingCertDoc(false);
                    e.target.value = '';
                  }
                }}
                className="w-full text-[11px]"
              />
              {uploadingCertDoc && <p className="text-[10px] text-amber-600 font-semibold">{isHi ? 'अपलोड हो रहा...' : 'Uploading...'}</p>}
              {certDocs.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {certDocs.map((d, i) => (
                    <span key={d.url + i} className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700">✓ {d.name}</span>
                  ))}
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={submittingCert || uploadingCertDoc}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              {submittingCert ? (isHi ? 'जमा हो रहा...' : 'Submitting...') : (isHi ? '+ आवेदन जमा करें' : '+ Submit Application')}
            </button>
          </form>

          <div className="lg:col-span-7 bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
              {isHi ? `मेरे आवेदन (${certApps.length})` : `My Applications (${certApps.length})`}
            </h2>
            {!user ? (
              <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                {isHi ? 'अपने आवेदन देखने और नया आवेदन करने के लिए लॉगिन करें।' : 'Please log in to submit and track your applications.'}
              </div>
            ) : certApps.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                {isHi ? 'अभी कोई आवेदन जमा नहीं है।' : 'No applications submitted yet.'}
              </div>
            ) : (
              <div className="space-y-2">
                {certApps.map((app) => (
                  <div key={app._id} className="p-3 rounded-xl bg-secondary/20 border border-border flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-foreground">{app.schemeOrCrop}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{app.details || '—'}</div>
                      {Array.isArray(app.documents) && app.documents.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                          {app.documents.map((d, di) => (
                            <a key={d.url + di} href={d.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline">
                              📎 {d.name || 'Document'}
                            </a>
                          ))}
                        </div>
                      )}
                      {app.expertReply && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1">
                          {isHi ? 'अधिकारी टिप्पणी:' : 'Officer Note:'} {app.expertReply}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        {app.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const verifyUrl = `${window.location.origin}/verify-certificate/${app._id}`;
                          const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(verifyUrl)}`;
                          const w = window.open('', '_blank', 'width=720,height=680');
                          if (!w) return;
                          w.document.write(`
                            <html><head><title>GramSathi Receipt - ${app.schemeOrCrop}</title>
                            <style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h1{font-size:18px;margin:0}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px;border:1px solid #ddd;font-size:13px}.badge{display:inline-block;padding:4px 10px;border-radius:4px;background:#e6f4ea;color:#137333;font-weight:bold;font-size:12px}.top{display:flex;justify-content:space-between;align-items:center;gap:16px}</style></head>
                            <body>
                              <div class="top">
                                <div>
                                  <h1>GramSathi Digital Gram Panchayat — Certificate / Receipt</h1>
                                  <p style="font-size:12px;color:#555">Reference ID: ${(app._id || '').slice(-8).toUpperCase()} | Date: ${new Date(app.createdAt || Date.now()).toLocaleDateString('en-IN')}</p>
                                </div>
                                <img src="${qrUrl}" alt="QR Verify" style="width:96px;height:96px;border:1px solid #ddd;padding:4px" />
                              </div>
                              <table>
                                <tr><td><strong>Applicant</strong></td><td>${app.citizenName || user?.name || 'Citizen'}</td></tr>
                                <tr><td><strong>Village / District</strong></td><td>${[app.village || village, app.district || activeDistrict].filter(Boolean).join(', ')}</td></tr>
                                <tr><td><strong>Certificate / Scheme</strong></td><td>${app.schemeOrCrop}</td></tr>
                                <tr><td><strong>Status</strong></td><td><span class="badge">${app.status}</span></td></tr>
                                <tr><td><strong>Details</strong></td><td>${app.details || '—'}</td></tr>
                                ${app.expertReply ? `<tr><td><strong>Officer Remark</strong></td><td>${app.expertReply}</td></tr>` : ''}
                              </table>
                              <p style="margin-top:20px;font-size:11px;color:#666">Scan QR or visit <strong>${verifyUrl}</strong> to verify authenticity online.</p>
                              <script>window.print();</script>
                            </body></html>
                          `);
                          w.document.close();
                        }}
                        className="px-2 py-0.5 rounded border border-border bg-card hover:bg-secondary text-[10px] font-bold text-foreground cursor-pointer"
                      >
                        🖨 {isHi ? 'QR रसीद' : 'QR Receipt'}
                      </button>
                      <Link
                        to={`/verify-certificate/${app._id}`}
                        className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 text-[10px] font-bold hover:underline"
                      >
                        ✓ {isHi ? 'सत्यापित लिंक' : 'Verify'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: OFFICIALS DIRECTORY */}
      {activeTab === 'officials' && (
        <div className="bg-card rounded-2xl border border-border p-3.5 shadow-xs space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
            {isHi ? 'सत्यापित ग्राम पंचायत अधिकारी (प्रधान, सचिव व वार्ड सदस्य)' : 'Verified Gram Panchayat Officials'}
          </h2>
          {officials.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
              {isHi ? 'इस गाँव के लिए कोई सत्यापित अधिकारी सूचीबद्ध नहीं है।' : 'No verified Panchayat officials listed for this village yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {officials.map((o) => {
                const roleLabel =
                  o.role === 'panchayat_admin' ? (isHi ? 'ग्राम प्रधान' : 'Gram Pradhan') :
                  o.role === 'sachiv' ? (isHi ? 'ग्राम सचिव' : 'Gram Sachiv') :
                  o.role === 'district_admin' ? (isHi ? 'ज़िला अधिकारी' : 'District Officer') : (isHi ? 'वार्ड सदस्य' : 'Ward Member');
                return (
                  <div key={o._id} className="p-3 rounded-xl bg-secondary/20 border border-border flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {o.profileImage ? (
                        <img src={o.profileImage} alt={o.name} className="w-9 h-9 rounded-full object-cover border border-border shrink-0" />
                      ) : (
                        <span className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-black flex items-center justify-center shrink-0">
                          {(o.name || 'A').charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">{o.name || o.email}</p>
                        <p className="text-[10px] font-bold text-emerald-600">
                          {roleLabel}{o.wardNumber ? ` · ${o.wardNumber}` : ''}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">{o.village || o.district}</p>
                      </div>
                    </div>
                    {o.mobile && (
                      <div className="flex items-center gap-1 shrink-0">
                        <a href={`tel:${o.mobile}`} className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white" title={isHi ? 'कॉल करें' : 'Call'}>
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={`https://wa.me/91${o.mobile.replace(/\D/g, '').slice(-10)}`}
                          target="_blank"
                          rel="noreferrer"
                          title="WhatsApp"
                          aria-label="WhatsApp"
                          className="p-1.5 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] dark:text-[#25D366] border border-[#25D366]/30 inline-flex items-center justify-center"
                        >
                          <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
                            <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.57 0 11.9-5.33 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.88-9.88 9.88Zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.08 4.5.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
                          </svg>
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add New Complaint Modal */}
      {complaintModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setComplaintModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitComplaint}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl border border-border w-full max-w-md p-4 shadow-xl space-y-2.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground flex items-center gap-1.5">
                <MessageSquareWarning className="w-4 h-4 text-emerald-600" />
                {isHi ? 'नई ग्राम शिकायत दर्ज करें' : 'File New Gram Complaint'}
              </h2>
              <button
                type="button"
                onClick={() => setComplaintModalOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground cursor-pointer rounded-lg hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'समस्या की श्रेणी' : 'Issue Category'}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none"
              >
                {issueCategories.length === 0 ? (
                  <option value="">{isHi ? 'लोड हो रहा है...' : 'Loading categories...'}</option>
                ) : (
                  issueCategories.map((c) => (
                    <option key={c.id || c.label} value={c.label}>{c.label}</option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'ग्राम पंचायत / गाँव' : 'Gram Panchayat / Village'}</label>
                <input
                  type="text"
                  placeholder={isHi ? 'जैसे: Andupur' : 'e.g. Andupur'}
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground mb-1">{isHi ? 'वार्ड' : 'Ward'}</label>
                <select
                  value={wardNumber}
                  onChange={(e) => setWardNumber(e.target.value)}
                  className="w-full px-2 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                >
                  {wardsList.length === 0 ? (
                    <option value={wardNumber}>{wardNumber || 'Ward 1'}</option>
                  ) : (
                    wardsList.map((w) => <option key={w} value={w}>{w}</option>)
                  )}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] font-bold text-muted-foreground">{isHi ? 'समस्या का पूरा विवरण' : 'Problem Details'}</label>
                <button
                  type="button"
                  onClick={startHindiVoice}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                    listening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                  }`}
                >
                  {listening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                  {listening ? (isHi ? 'सुन रहे हैं...' : 'Listening...') : (isHi ? 'हिन्दी में बोलें' : 'Speak Hindi')}
                </button>
              </div>
              <textarea
                rows={3}
                placeholder={isHi ? 'समस्या स्पष्ट लिखें (जैसे: 5 दिन से हैंडपंप खराब है)...' : 'Describe the issue clearly...'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:ring-2 focus:ring-emerald-500/30 focus:outline-none resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-secondary hover:bg-accent border border-border text-xs font-bold text-foreground cursor-pointer transition-colors">
                <Camera className="w-3.5 h-3.5 text-emerald-600" />
                <span>{photo ? (isHi ? 'फोटो बदलें' : 'Change Photo') : (isHi ? 'फोटो जोड़ें' : 'Add Photo')}</span>
                <input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
              </label>

              <button
                type="button"
                onClick={captureGPS}
                disabled={detectingGps}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-secondary hover:bg-accent border border-border text-xs font-bold text-foreground cursor-pointer transition-colors"
              >
                <Navigation className={`w-3.5 h-3.5 text-sky-600 ${detectingGps ? 'animate-spin' : ''}`} />
                <span>{gps ? (isHi ? 'GPS जुड़ा ✓' : 'GPS Tagged ✓') : (isHi ? 'GPS जोड़ें' : 'Tag GPS')}</span>
              </button>
            </div>

            {photo && (
              <div className="relative rounded-xl overflow-hidden border border-border h-24">
                <img src={photo} alt="Complaint preview" className="w-full h-full object-cover" />
                <button type="button" onClick={() => setPhoto('')} className="absolute top-1.5 right-1.5 bg-rose-600 text-white rounded-full p-1 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {gps && (
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold">
                <MapPin className="w-3 h-3 shrink-0" />
                GPS: {gps.lat}, {gps.lng}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? (isHi ? 'दर्ज हो रहा है...' : 'Submitting...') : (isHi ? 'शिकायत दर्ज करें व टिकट ID पाएं' : 'Submit Complaint & Get Ticket ID')}
            </button>
          </form>
        </div>
      )}

      {/* Quick Village Switcher Modal */}
      {locModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-card rounded-2xl border border-border w-full max-w-lg p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                {isHi ? 'ग्राम पंचायत चुनें' : 'Select Gram Panchayat'}
              </h3>
              <button type="button" onClick={() => setLocModalOpen(false)} className="p-1 text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <LocationSelector
              state={tempLoc.state}
              district={tempLoc.district}
              block={tempLoc.block}
              village={tempLoc.village}
              onChange={(updated) => setTempLoc(updated)}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => { detectGps(); setLocModalOpen(false); }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-secondary text-foreground cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5 text-emerald-600" />
                {isHi ? 'GPS से चुनें' : 'Auto GPS'}
              </button>
              <button
                type="button"
                onClick={() => { setFullLocation(tempLoc); setLocModalOpen(false); }}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {isHi ? 'पंचायत सेट करें' : 'Apply Panchayat'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vikas Karya Detail & Photo Gallery Modal */}
      {selectedWork && (() => {
        const gallery = Array.from(new Set([...(Array.isArray(selectedWork.photos) ? selectedWork.photos : []), ...(selectedWork.imageUrl ? [selectedWork.imageUrl] : [])].filter(Boolean)));
        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3" onClick={() => setSelectedWork(null)}>
            <div className="bg-card w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border p-4 shadow-xl space-y-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 mb-1">
                    {selectedWork.category} · {selectedWork.status}
                  </span>
                  <h3 className="text-sm font-black text-foreground">{selectedWork.title}</h3>
                  <p className="text-[11px] text-muted-foreground">
                    {selectedWork.village}{selectedWork.wardNumber ? ` · ${selectedWork.wardNumber}` : ''}{selectedWork.district ? `, ${selectedWork.district}` : ''}
                    {selectedWork.gps?.lat && selectedWork.gps?.lng && (
                      <a
                        href={`https://maps.google.com/?q=${selectedWork.gps.lat},${selectedWork.gps.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-2 text-emerald-600 font-bold hover:underline"
                      >
                        📍 {isHi ? 'मैप पर देखें' : 'View on Map'}
                      </a>
                    )}
                  </p>
                </div>
                <button type="button" onClick={() => setSelectedWork(null)} className="p-1 rounded-lg hover:bg-secondary cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-secondary/40 border border-border/60">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'स्वीकृत बजट' : 'Sanctioned Budget'}</p>
                  <p className="text-sm font-black text-emerald-600">₹{Number(selectedWork.budget || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-secondary/40 border border-border/60">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'कार्य प्रगति' : 'Progress'}</p>
                  <p className="text-sm font-black text-foreground">{selectedWork.progress || 0}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-secondary/40 border border-border/60 col-span-2 sm:col-span-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{isHi ? 'दिनांक' : 'Logged On'}</p>
                  <p className="text-xs font-bold text-foreground inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-sky-600" />
                    {selectedWork.createdAt ? new Date(selectedWork.createdAt).toLocaleDateString('en-IN') : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${selectedWork.progress || 0}%` }} />
                </div>
              </div>

              {selectedWork.description && (
                <div className="p-3 rounded-xl bg-secondary/20 border border-border/60">
                  <p className="text-[10px] font-extrabold text-muted-foreground uppercase mb-1">{isHi ? 'कार्य का विवरण' : 'Work Description'}</p>
                  <p className="text-xs text-foreground leading-relaxed">{selectedWork.description}</p>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-foreground flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-emerald-600" />
                  {isHi ? `कार्य स्थल की फोटो (${gallery.length})` : `Site Photos (${gallery.length})`}
                </h4>
                {gallery.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
                    {isHi ? 'इस विकास कार्य की कोई फोटो अभी ग्राम पंचायत द्वारा अपलोड नहीं की गई है।' : 'No site photos have been uploaded for this work by the Gram Panchayat yet.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {gallery.map((imgUrl, idx) => (
                      <button
                        key={imgUrl + idx}
                        type="button"
                        onClick={() => setLightboxImg(imgUrl)}
                        className="group relative aspect-video rounded-xl overflow-hidden border border-border bg-secondary cursor-pointer"
                      >
                        <img src={imgUrl} alt={`${selectedWork.title} ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                          {isHi ? 'बड़ा देखें' : 'Zoom'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Citizen Social Audit */}
              <div className="p-3 rounded-xl bg-secondary/20 border border-border flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <div className="font-bold text-foreground">{isHi ? 'जनता सोशल ऑडिट (Social Audit)' : 'Citizen Social Audit'}</div>
                  <div className="text-[11px] text-muted-foreground">
                    ✓ {selectedWork.socialAudit?.verifiedCount || 0} {isHi ? 'सत्यापित' : 'Verified'} · ⚠ {selectedWork.socialAudit?.flaggedCount || 0} {isHi ? 'शिकायत' : 'Flagged'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const { data } = await api.put(`/complaints/works/${selectedWork._id}/social-audit`, { action: 'verified' });
                        if (data?.data) {
                          setSelectedWork(data.data);
                          setWorks((prev) => prev.map((x) => (x._id === data.data._id ? data.data : x)));
                        }
                        toast.success(isHi ? 'सत्यापन दर्ज हुआ!' : 'Verified!');
                      } catch {
                        toast.error('Failed');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    ✓ {isHi ? 'काम सही है' : 'Verify Work'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const remark = window.prompt(isHi ? 'कमी या शिकायत लिखें:' : 'Describe issue with this work:');
                      if (!remark) return;
                      try {
                        const { data } = await api.put(`/complaints/works/${selectedWork._id}/social-audit`, { action: 'flagged', remark });
                        if (data?.data) {
                          setSelectedWork(data.data);
                          setWorks((prev) => prev.map((x) => (x._id === data.data._id ? data.data : x)));
                        }
                        toast.success(isHi ? 'सोशल ऑडिट टिप्पणी दर्ज हुई' : 'Issue flagged');
                      } catch {
                        toast.error('Failed');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    ⚠ {isHi ? 'अधूरा / शिकायत' : 'Flag Issue'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3" onClick={() => setSelectedNotice(null)}>
          <div className="bg-card w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border p-4 shadow-xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
              <div>
                <span className="text-[10px] font-bold text-amber-600 uppercase">{isHi ? 'आधिकारिक पंचायत सूचना' : 'Official Panchayat Notice'}</span>
                <h3 className="text-sm font-black text-foreground">{selectedNotice.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedNotice(null)} className="p-1 rounded-lg hover:bg-secondary cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {selectedNotice.imageUrl && (
              <img
                src={selectedNotice.imageUrl}
                alt={selectedNotice.title}
                onClick={() => setLightboxImg(selectedNotice.imageUrl)}
                className="w-full max-h-64 object-cover rounded-xl border border-border cursor-pointer"
              />
            )}
            <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">{selectedNotice.content}</p>
            <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
              <span>{selectedNotice.createdAt ? new Date(selectedNotice.createdAt).toLocaleDateString('en-IN') : ''}</span>
              <div className="flex items-center gap-3">
                {selectedNotice.attachmentUrl && (
                  <a href={selectedNotice.attachmentUrl} target="_blank" rel="noreferrer" className="text-indigo-600 font-bold hover:underline inline-flex items-center gap-1">
                    📄 {selectedNotice.attachmentName || (isHi ? 'GO PDF डाउनलोड' : 'Download GO PDF')}
                  </a>
                )}
                {selectedNotice.link && (
                  <a href={selectedNotice.link} target="_blank" rel="noreferrer" className="text-emerald-600 font-bold hover:underline inline-flex items-center gap-1">
                    {isHi ? 'लिंक खोलें' : 'Open Link'} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {/* Citizen Social Audit */}
              <div className="p-3 rounded-xl bg-secondary/20 border border-border flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <div className="font-bold text-foreground">{isHi ? 'जनता सोशल ऑडिट (Social Audit)' : 'Citizen Social Audit'}</div>
                  <div className="text-[11px] text-muted-foreground">
                    ✓ {selectedWork.socialAudit?.verifiedCount || 0} {isHi ? 'सत्यापित' : 'Verified'} · ⚠ {selectedWork.socialAudit?.flaggedCount || 0} {isHi ? 'शिकायत' : 'Flagged'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const { data } = await api.put(`/complaints/works/${selectedWork._id}/social-audit`, { action: 'verified' });
                        if (data?.data) {
                          setSelectedWork(data.data);
                          setWorks((prev) => prev.map((x) => (x._id === data.data._id ? data.data : x)));
                        }
                        toast.success(isHi ? 'सत्यापन दर्ज हुआ!' : 'Verified!');
                      } catch {
                        toast.error('Failed');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    ✓ {isHi ? 'काम सही है' : 'Verify Work'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const remark = window.prompt(isHi ? 'कमी या शिकायत लिखें:' : 'Describe issue with this work:');
                      if (!remark) return;
                      try {
                        const { data } = await api.put(`/complaints/works/${selectedWork._id}/social-audit`, { action: 'flagged', remark });
                        if (data?.data) {
                          setSelectedWork(data.data);
                          setWorks((prev) => prev.map((x) => (x._id === data.data._id ? data.data : x)));
                        }
                        toast.success(isHi ? 'सोशल ऑडिट टिप्पणी दर्ज हुई' : 'Issue flagged');
                      } catch {
                        toast.error('Failed');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    ⚠ {isHi ? 'अधूरा / शिकायत' : 'Flag Issue'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxImg && (
        <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4" onClick={() => setLightboxImg(null)}>
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImg}
            alt="Full preview"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

export default PanchayatHub;
