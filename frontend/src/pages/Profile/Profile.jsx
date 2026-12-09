import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import UserBookings from '../Bookings/UserBookings';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import {
  Camera, Save, Bell, User as UserIcon, CalendarDays,
  Bookmark, Download, CheckCircle2, Briefcase, UploadCloud,
  ShieldCheck, ShieldAlert, Check, Clock, X, LogOut,
  TrendingUp, Eye, EyeOff, RefreshCw, MapPin, Sparkles, Trash2,
  FileDown, BellRing, CheckCheck, ExternalLink, ArrowLeft, LayoutDashboard
} from 'lucide-react';
import LocationSelector from '../../components/common/LocationSelector';
import { usePWA } from '../../context/PWAContext';
import { updateProfile } from '../../redux/authSlice';
import { getRoleHomeRoute } from '../../utils/roleRoutes';

const Profile = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { isInstallable, isInstalled, install } = usePWA();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    wardNumber: '',
    village: '',
    block: '',
    district: '',
    state: ''
  });
  const [notificationPrefs, setNotificationPrefs] = useState({
    push: true,
    sms: true,
    email: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  // Schemes state
  const [savedSchemes, setSavedSchemes] = useState([]);
  const [recommendedSchemes, setRecommendedSchemes] = useState([]);
  const [togglingSchemeId, setTogglingSchemeId] = useState(null);

  // Notifications live preview state
  const [recentNotifs, setRecentNotifs] = useState([]);
  const [notifsLoading, setNotifsLoading] = useState(false);
  const [browserPerm, setBrowserPerm] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  // Verification state
  const [requestedRole, setRequestedRole] = useState('provider');
  const [aadhaarUrl, setAadhaarUrl] = useState('');
  const [panUrl, setPanUrl] = useState('');
  const [aadhaarUploading, setAadhaarUploading] = useState(false);
  const [panUploading, setPanUploading] = useState(false);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [refreshingVerification, setRefreshingVerification] = useState(false);

  // Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPwd, setShowOldPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    document.title = isHi ? 'मेरी प्रोफ़ाइल | ग्राम साथी' : 'My Profile | GramSathi';
  }, [isHi]);

  const fetchRecentNotifications = useCallback(async () => {
    try {
      setNotifsLoading(true);
      const res = await api.get('/notifications?limit=4');
      setRecentNotifs(res.data?.data || []);
    } catch {
      setRecentNotifs([]);
    } finally {
      setNotifsLoading(false);
    }
  }, []);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const [profileRes, savedRes, schemesRes] = await Promise.all([
          api.get('/auth/profile'),
          api.get('/schemes/saved').catch(() => ({ data: [] })),
          api.get('/schemes?limit=4').catch(() => ({ data: { data: [] } }))
        ]);

        const data = profileRes.data;
        setProfile(data);
        dispatch(updateProfile(data));
        setFormData({
          name: data.name || '',
          mobile: data.mobile || '',
          wardNumber: data.wardNumber || '',
          village: data.village || '',
          block: data.block || '',
          district: data.district || '',
          state: data.state || ''
        });
        if (data.notificationPreferences) {
          setNotificationPrefs(data.notificationPreferences);
        }
        if (data.verification) {
          setRequestedRole(data.verification.requestedRole || 'provider');
          setAadhaarUrl(data.verification.aadhaarCard || '');
          setPanUrl(data.verification.panCard || '');
        }

        const savedList = Array.isArray(savedRes.data) ? savedRes.data : [];
        setSavedSchemes(savedList);

        const allSchemes = Array.isArray(schemesRes.data?.data)
          ? schemesRes.data.data
          : Array.isArray(schemesRes.data) ? schemesRes.data : [];
        setRecommendedSchemes(allSchemes.slice(0, 4));

        fetchRecentNotifications();
      } catch {
        toast.error(isHi ? 'प्रोफ़ाइल लोड नहीं हो सकी' : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, [fetchRecentNotifications]);

  // Password strength calculation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-border' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    if (score <= 1) return { score: 1, label: isHi ? 'कमज़ोर' : 'Weak', color: 'bg-rose-500' };
    if (score === 2) return { score: 2, label: isHi ? 'ठीक' : 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: isHi ? 'अच्छा' : 'Good', color: 'bg-sky-500' };
    return { score: 4, label: isHi ? 'मज़बूत' : 'Strong', color: 'bg-emerald-500' };
  };
  const pwdStrength = getPasswordStrength(newPassword);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error(isHi ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए' : 'Password must be at least 6 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(isHi ? 'नया पासवर्ड मेल नहीं खा रहा है' : 'New passwords do not match');
      return;
    }

    try {
      setUpdatingPassword(true);
      await api.put('/auth/update-password', {
        oldPassword: profile?.passwordSet ? oldPassword : undefined,
        newPassword
      });
      toast.success(isHi ? 'पासवर्ड सफलतापूर्वक अपडेट हुआ!' : 'Password updated successfully!');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setProfile(prev => ({ ...prev, passwordSet: true }));
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'पासवर्ड अपडेट विफल रहा' : 'Failed to update password'));
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleToggleSchemeBookmark = async (scheme) => {
    try {
      setTogglingSchemeId(scheme._id);
      const res = await api.post(`/schemes/${scheme._id}/bookmark`);
      const bookmarked = res.data?.bookmarked;
      if (bookmarked) {
        setSavedSchemes(prev => prev.some(s => s._id === scheme._id) ? prev : [scheme, ...prev]);
        toast.success(isHi ? 'योजना सहेजी गई!' : 'Scheme saved!');
      } else {
        setSavedSchemes(prev => prev.filter(s => s._id !== scheme._id));
        toast.success(isHi ? 'सहेजी गई सूची से हटाया गया' : 'Removed from saved schemes');
      }
    } catch {
      toast.error(isHi ? 'योजना अपडेट करने में त्रुटि' : 'Failed to update bookmark');
    } finally {
      setTogglingSchemeId(null);
    }
  };

  const handleEnableBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      toast.error(isHi ? 'यह ब्राउज़र पुश नोटिफिकेशन सपोर्ट नहीं करता' : 'Browser does not support notifications');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      new Notification(isHi ? 'ग्राम साथी अलर्ट चालू हैं!' : 'GramSathi Alerts Enabled!', {
        body: isHi ? 'अब आपको बुकिंग और योजनाओं के तुरंत अपडेट मिलेंगे।' : 'You will now receive instant booking & scheme updates.'
      });
      toast.success(isHi ? 'ब्राउज़र अलर्ट सक्रिय हो गए!' : 'Browser alerts enabled!');
    } else {
      toast.error(isHi ? 'ब्राउज़र सेटिंग से अनुमति दें' : 'Permission denied in browser settings');
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setRecentNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success(isHi ? 'सभी सूचनाएं पढ़ी हुई मार्क की गईं' : 'All notifications marked as read');
    } catch {
      toast.error(isHi ? 'अपडेट विफल रहा' : 'Failed to mark notifications read');
    }
  };

  const handleRefreshVerificationStatus = async () => {
    try {
      setRefreshingVerification(true);
      const res = await api.get('/auth/verification-status');
      setProfile(prev => ({ ...prev, verification: res.data }));
      toast.success(isHi ? 'सत्यापन स्थिति अपडेट हो गई' : 'Verification status refreshed');
    } catch {
      toast.error(isHi ? 'स्थिति लोड करने में त्रुटि' : 'Failed to refresh status');
    } finally {
      setRefreshingVerification(false);
    }
  };

  const handleDetectGpsLocation = () => {
    if (!navigator.geolocation) {
      toast.error(isHi ? 'GPS उपलब्ध नहीं है' : 'Geolocation is not supported');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.put('/auth/location', {
            longitude: pos.coords.longitude,
            latitude: pos.coords.latitude
          });
          toast.success(isHi ? 'GPS लोकेशन सफलतापूर्वक सेव हो गई!' : 'GPS location saved!');
        } catch {
          toast.error(isHi ? 'GPS लोकेशन सेव नहीं हो सकी' : 'Failed to save GPS location');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        toast.error(isHi ? 'लोकेशन अनुमति नहीं मिली' : 'Location permission denied');
      },
      { timeout: 8000 }
    );
  };

  const handleExportMyData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      profile: {
        name: profile?.name,
        email: profile?.email,
        mobile: profile?.mobile,
        role: profile?.role,
        wardNumber: profile?.wardNumber,
        state: profile?.state,
        district: profile?.district,
        block: profile?.block,
        village: profile?.village,
        verificationStatus: profile?.verification?.status || 'unsubmitted'
      },
      notificationPreferences: notificationPrefs,
      savedSchemes: savedSchemes.map(s => ({ id: s._id, title: s.title, department: s.department }))
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gramsathi-profile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isHi ? 'आपका डेटा डाउनलोड हो गया!' : 'Your data has been downloaded!');
  };

  const handleAadhaarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const imgData = new FormData();
    imgData.append('images', file);
    try {
      setAadhaarUploading(true);
      const response = await api.post('/upload', imgData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAadhaarUrl(response.data.urls[0]);
      toast.success(isHi ? 'आधार कार्ड अपलोड हो गया!' : 'Aadhaar Card uploaded successfully!');
    } catch {
      toast.error(isHi ? 'आधार कार्ड अपलोड विफल रहा' : 'Failed to upload Aadhaar Card');
    } finally {
      setAadhaarUploading(false);
    }
  };

  const handlePanUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const imgData = new FormData();
    imgData.append('images', file);
    try {
      setPanUploading(true);
      const response = await api.post('/upload', imgData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setPanUrl(response.data.urls[0]);
      toast.success(isHi ? 'पैन कार्ड अपलोड हो गया!' : 'PAN Card uploaded successfully!');
    } catch {
      toast.error(isHi ? 'पैन कार्ड अपलोड विफल रहा' : 'Failed to upload PAN Card');
    } finally {
      setPanUploading(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (!aadhaarUrl) {
      toast.error(isHi ? 'आधार कार्ड फोटो आवश्यक है' : 'Aadhaar Card image is required.');
      return;
    }
    if (['panchayat_admin', 'sachiv', 'ward_member'].includes(requestedRole) && (!profile?.state || !profile?.district || !profile?.block || !profile?.village)) {
      toast.error(isHi ? 'पहले "व्यक्तिगत जानकारी" में अपना राज्य, ज़िला, ब्लॉक और गाँव सेव करें।' : 'Please save State, District, Block & Village in Personal Info first.');
      return;
    }
    if (requestedRole === 'ward_member' && !profile?.wardNumber) {
      toast.error(isHi ? 'वार्ड सदस्य आवेदन के लिए पहले वार्ड नंबर सेव करें।' : 'Please save your Ward Number in Personal Info first.');
      return;
    }
    try {
      setSubmittingVerification(true);
      const response = await api.post('/auth/verify-request', {
        requestedRole,
        aadhaarCard: aadhaarUrl,
        panCard: panUrl
      });
      setProfile({ ...profile, verification: response.data.verification });
      toast.success(isHi ? 'सत्यापन अनुरोध भेज दिया गया! एडमिन स्वीकृति के बाद एक्सेस मिलेगा।' : 'Verification request submitted! Access activates after admin approval.');
    } catch (error) {
      toast.error(error.response?.data?.message || (isHi ? 'अनुरोध भेजने में त्रुटि' : 'Failed to submit verification request'));
    } finally {
      setSubmittingVerification(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePrefChange = async (e) => {
    const updatedPrefs = { ...notificationPrefs, [e.target.name]: e.target.checked };
    setNotificationPrefs(updatedPrefs);
    try {
      await api.put('/auth/profile', { notificationPreferences: updatedPrefs });
      toast.success(isHi ? 'सूचना सेटिंग सेव हो गई!' : 'Preferences updated!');
    } catch {
      toast.error(isHi ? 'सेटिंग अपडेट विफल' : 'Failed to update preferences');
      setNotificationPrefs(notificationPrefs);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const response = await api.put('/auth/profile', formData);
      const updatedUser = response.data.user;
      setProfile(updatedUser);
      dispatch(updateProfile(updatedUser));
      toast.success(isHi ? 'प्रोफ़ाइल सफलतापूर्वक सेव हो गई!' : 'Profile updated successfully!');

      if (updatedUser?.profileCompleted && location.state?.redirectFromGuard) {
        navigate(getRoleHomeRoute(updatedUser.role), { replace: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || (isHi ? 'प्रोफ़ाइल सेव करने में त्रुटि' : 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const imgData = new FormData();
    imgData.append('images', file);
    try {
      setUploading(true);
      const response = await api.post('/upload', imgData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const imageUrl = response.data.urls[0];
      await api.put('/auth/profile', { profileImage: imageUrl });
      setProfile({ ...profile, profileImage: imageUrl });
      toast.success(isHi ? 'प्रोफ़ाइल फोटो अपडेट हो गई!' : 'Profile picture updated!');
    } catch {
      toast.error(isHi ? 'फोटो अपलोड विफल' : 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  // Profile completeness % calculation
  const completionFields = [
    formData.name,
    formData.mobile,
    formData.state,
    formData.district,
    formData.block,
    formData.village
  ];
  const filledCount = completionFields.filter(v => String(v || '').trim().length > 0).length;
  const completionPct = Math.round((filledCount / completionFields.length) * 100);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-9 w-9 border-4 border-border border-t-emerald-600"></div>
      </div>
    );
  }

  const showWarning = !profile?.profileCompleted || location.state?.incompleteProfile;

  const roleConfig = {
    panchayat_admin: {
      path: '/panchayat-panel',
      backLabel: isHi ? 'ग्राम प्रधान पैनल पर वापस जाएं' : 'Back to Pradhan Panel',
      roleLabel: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan',
      isOfficer: true
    },
    sachiv: {
      path: '/panchayat-panel',
      backLabel: isHi ? 'पंचायत पैनल पर वापस जाएं' : 'Back to Panchayat Panel',
      roleLabel: isHi ? 'ग्राम सचिव' : 'Gram Sachiv',
      isOfficer: true
    },
    ward_member: {
      path: '/ward-panel',
      backLabel: isHi ? 'वार्ड पैनल पर वापस जाएं' : 'Back to Ward Panel',
      roleLabel: isHi ? 'वार्ड सदस्य' : 'Ward Member',
      isOfficer: true
    },
    state_admin: {
      path: '/state-panel',
      backLabel: isHi ? 'राज्य पैनल पर वापस जाएं' : 'Back to State Panel',
      roleLabel: isHi ? 'राज्य अधिकारी' : 'State Nodal Officer',
      isOfficer: true
    },
    district_admin: {
      path: '/district-panel',
      backLabel: isHi ? 'ज़िला पैनल पर वापस जाएं' : 'Back to District Panel',
      roleLabel: isHi ? 'ज़िला अधिकारी' : 'District Officer',
      isOfficer: true
    },
    block_admin: {
      path: '/block-panel',
      backLabel: isHi ? 'ब्लॉक (BDO) पैनल पर वापस जाएं' : 'Back to Block Panel',
      roleLabel: isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)',
      isOfficer: true
    },
    lekhpal: {
      path: '/lekhpal-panel',
      backLabel: isHi ? 'लेखपाल पैनल पर वापस जाएं' : 'Back to Lekhpal Panel',
      roleLabel: isHi ? 'लेखपाल / राजस्व' : 'Lekhpal',
      isOfficer: true
    },
    csc_operator: {
      path: '/csc-panel',
      backLabel: isHi ? 'CSC पैनल पर वापस जाएं' : 'Back to CSC Panel',
      roleLabel: isHi ? 'CSC / जन सेवा केंद्र' : 'CSC Operator',
      isOfficer: true
    },
    krishi_expert: {
      path: '/krishi-panel',
      backLabel: isHi ? 'कृषि पैनल पर वापस जाएं' : 'Back to Krishi Panel',
      roleLabel: isHi ? 'कृषि मित्र' : 'Krishi Expert',
      isOfficer: true
    },
    health_worker: {
      path: '/health-panel',
      backLabel: isHi ? 'स्वास्थ्य पैनल पर वापस जाएं' : 'Back to Health Panel',
      roleLabel: isHi ? 'आशा / स्वास्थ्य कार्यकर्ता' : 'Health Worker',
      isOfficer: true
    },
    provider: {
      path: '/provider/dashboard',
      backLabel: isHi ? 'प्रोवाइडर डैशबोर्ड पर वापस जाएं' : 'Back to Provider Dashboard',
      roleLabel: isHi ? 'सेवा प्रदाता' : 'Service Provider',
      isOfficer: false
    },
    admin: {
      path: '/admin/dashboard',
      backLabel: isHi ? 'एडमिन कंसोल पर वापस जाएं' : 'Back to Admin Console',
      roleLabel: isHi ? 'एडमिन' : 'Admin',
      isOfficer: true
    },
    super_admin: {
      path: '/admin/dashboard',
      backLabel: isHi ? 'एडमिन कंसोल पर वापस जाएं' : 'Back to Admin Console',
      roleLabel: isHi ? 'सुपर एडमिन' : 'Super Admin',
      isOfficer: true
    }
  };
  const currentRoleMeta = roleConfig[profile?.role] || {
    path: null,
    backLabel: null,
    roleLabel: isHi ? 'ग्रामीण नागरिक' : 'Villager',
    isOfficer: false
  };

  const userRole = profile?.role || 'user';
  const isPlatformAdmin = ['admin', 'super_admin'].includes(userRole);
  const isLockedOfficerJurisdiction = [
    'state_admin',
    'district_admin',
    'block_admin',
    'panchayat_admin',
    'sachiv',
    'ward_member',
    'lekhpal',
    'csc_operator',
    'krishi_expert',
    'health_worker',
  ].includes(userRole);
  const showWardInput = ['user', 'provider'].includes(userRole);
  const showGpsButton = !isPlatformAdmin && !isLockedOfficerJurisdiction;

  const jurisdictionSummary = (() => {
    if (isPlatformAdmin) return isHi ? 'संपूर्ण प्लेटफ़ॉर्म (सभी राज्य व जिले)' : 'Platform-Wide (All States & Districts)';
    if (userRole === 'state_admin') return [formData.state].filter(Boolean).join(', ');
    if (userRole === 'district_admin') return [formData.district, formData.state].filter(Boolean).join(', ');
    if (userRole === 'block_admin') return [formData.block, formData.district, formData.state].filter(Boolean).join(', ');
    if (['panchayat_admin', 'sachiv'].includes(userRole)) {
      return [formData.village, formData.block, formData.district, formData.state].filter(Boolean).join(', ');
    }
    if (userRole === 'ward_member') {
      return [formData.wardNumber, formData.village, formData.block, formData.district].filter(Boolean).join(' · ');
    }
    return [formData.village, formData.block, formData.district, formData.state].filter(Boolean).join(', ');
  })();

  const tabs = [
    { id: 0, label: isHi ? 'व्यक्तिगत जानकारी' : 'Personal Info', icon: UserIcon },
    { id: 1, label: isHi ? 'सूचना सेटिंग' : 'Notifications', icon: Bell },
    ...(!currentRoleMeta.isOfficer ? [
      { id: 2, label: isHi ? 'बुकिंग इतिहास' : 'Booking History', icon: CalendarDays },
      { id: 3, label: isHi ? 'सहेजी गई योजनाएं' : 'Saved Schemes', icon: Bookmark, count: savedSchemes.length },
      { id: 4, label: isHi ? 'पद / प्रोवाइडर सत्यापन' : 'Verification', icon: Briefcase }
    ] : []),
    { id: 5, label: isHi ? 'सुरक्षा व पासवर्ड' : 'Security', icon: ShieldCheck }
  ];

  const isInsideAdminConsole = location.pathname.startsWith('/admin');
  const verStatus = profile?.verification?.status || 'unsubmitted';

  return (
    <div className="w-full px-1 sm:px-2 py-0 space-y-2">
      {/* Compact Header + Back to Console + Inline Pill Navigation */}
      <div className="bg-card rounded-xl border border-border p-2.5 sm:p-3 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          {!isInsideAdminConsole && currentRoleMeta.path && (
            <button
              type="button"
              onClick={() => navigate(currentRoleMeta.path)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{currentRoleMeta.backLabel}</span>
            </button>
          )}
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <UserIcon className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-foreground leading-tight">
              {currentRoleMeta.isOfficer ? (isHi ? `${currentRoleMeta.roleLabel} प्रोफ़ाइल` : `${currentRoleMeta.roleLabel} Profile`) : (isHi ? 'मेरी प्रोफ़ाइल' : 'My Profile')}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {currentRoleMeta.isOfficer
                ? (isHi ? 'अपनी आधिकारिक जानकारी, कार्यक्षेत्र और सुरक्षा सेटिंग प्रबंधित करें' : 'Manage your official details, assigned jurisdiction and security')
                : (isHi ? 'अपनी जानकारी, गाँव/ब्लॉक लोकेशन और सुरक्षा सेटिंग प्रबंधित करें' : 'Manage your details, village location and security')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tabValue === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTabValue(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Incomplete Profile Warning */}
      {showWarning && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5 flex items-center gap-2 text-amber-800 dark:text-amber-300">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-xs font-medium leading-snug">
            <span className="font-extrabold">{isHi ? 'अपनी प्रोफ़ाइल पूरी करें:' : 'Complete Your Profile:'}</span>{' '}
            {isHi
              ? 'ग्राम साथी की सभी सुविधाओं के लिए नीचे अपना पूरा नाम, राज्य, ज़िला और गाँव भरें।'
              : 'Please provide your Full Name, State, District, and Village below to unlock full access.'}
          </p>
        </div>
      )}

      {/* Panel 0: Personal Info */}
      {tabValue === 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          {/* Left Identity Card */}
          <div className="lg:col-span-4 bg-card rounded-xl border border-border p-3 shadow-xs flex flex-col justify-between text-center">
            <div>
              <div className="relative inline-block mb-3">
                {profile?.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt={profile.name}
                    className="w-24 h-24 rounded-full object-cover border-4 border-emerald-500/20 shadow-xs mx-auto"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-secondary text-muted-foreground flex items-center justify-center border-4 border-emerald-500/10 mx-auto">
                    <UserIcon className="w-10 h-10" />
                  </div>
                )}

                <label htmlFor="icon-button-file" className="cursor-pointer">
                  <input
                    accept="image/*"
                    className="hidden"
                    id="icon-button-file"
                    type="file"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                  <div className="absolute bottom-0 right-0 bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-full shadow-md transition-colors">
                    {uploading ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                  </div>
                </label>
              </div>

              <h2 className="text-base font-extrabold text-foreground leading-tight flex items-center justify-center gap-1.5">
                {profile?.name || (isHi ? 'उपयोगकर्ता' : 'User')}
                {verStatus === 'approved' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </h2>
              <p className="text-muted-foreground text-xs mt-0.5">{profile?.email}</p>
              <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  {currentRoleMeta.roleLabel}
                </span>
                {profile?.wardNumber && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-400">
                    {isHi ? `वार्ड ${profile.wardNumber}` : `Ward ${profile.wardNumber}`}
                  </span>
                )}
              </div>

              {/* Dynamic Profile Completion Bar */}
              <div className="mt-4 text-left bg-secondary/40 rounded-xl p-2.5 border border-border/60">
                <div className="flex justify-between items-center text-[11px] font-bold mb-1">
                  <span className="text-muted-foreground">{isHi ? 'प्रोफ़ाइल पूर्णता' : 'Profile Completion'}</span>
                  <span className={completionPct === 100 ? 'text-emerald-600' : 'text-amber-600'}>{completionPct}%</span>
                </div>
                <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${completionPct === 100 ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-3 mt-4 flex flex-col gap-2">
              {currentRoleMeta.path && (
                <button
                  type="button"
                  onClick={() => navigate(currentRoleMeta.path)}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  {currentRoleMeta.backLabel}
                </button>
              )}
              {isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="w-full flex items-center justify-center px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  {isHi ? 'ग्राम साथी ऐप इंस्टॉल करें' : 'Install GramSathi App'}
                </button>
              )}
              {isInstalled && (
                <div className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isHi ? 'ऐप इंस्टॉल और ऑफ़लाइन तैयार है' : 'App Installed & Running Offline'}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  localStorage.clear();
                  window.location.href = '/login';
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 dark:text-rose-400 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isHi ? 'लॉग आउट' : 'Logout'}
              </button>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-8 bg-card rounded-xl border border-border p-3 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2 mb-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  {isHi ? 'विवरण संपादित करें' : 'Edit Details'}
                </h3>
                {showGpsButton && (
                  <button
                    type="button"
                    onClick={handleDetectGpsLocation}
                    disabled={locating}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <MapPin className={`w-3 h-3 ${locating ? 'animate-bounce' : ''}`} />
                    {locating ? (isHi ? 'खोज रहे हैं...' : 'Locating...') : (isHi ? 'GPS लोकेशन सेव करें' : 'Save GPS Location')}
                  </button>
                )}
              </div>

              <div className={`grid grid-cols-1 ${showWardInput ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-3`}>
                <Input
                  label={isHi ? 'पूरा नाम' : 'Full Name'}
                  name="name"
                  placeholder={isHi ? 'अपना पूरा नाम लिखें' : 'Enter full name'}
                  value={formData.name}
                  onChange={handleChange}
                />
                <Input
                  label={isHi ? 'मोबाइल नंबर' : 'Mobile Number'}
                  name="mobile"
                  placeholder={isHi ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'}
                  value={formData.mobile}
                  onChange={handleChange}
                />
                {showWardInput && (
                  <Input
                    label={isHi ? 'वार्ड नंबर (वैकल्पिक)' : 'Ward No. (Optional)'}
                    name="wardNumber"
                    placeholder={isHi ? 'जैसे: Ward 04' : 'e.g. Ward 04'}
                    value={formData.wardNumber}
                    onChange={handleChange}
                  />
                )}
                <div className={showWardInput ? 'md:col-span-3' : 'md:col-span-2'}>
                  {isLockedOfficerJurisdiction || isPlatformAdmin ? (
                    <div className="p-3 rounded-xl bg-secondary/40 border border-border flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          {isPlatformAdmin
                            ? (isHi ? 'प्लेटफ़ॉर्म अधिकार क्षेत्र' : 'Platform Access Scope')
                            : (isHi ? 'आवंटित कार्यक्षेत्र (Assigned Jurisdiction)' : 'Assigned Jurisdiction')}
                        </p>
                        <p className="text-xs font-bold text-foreground mt-0.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{jurisdictionSummary || (isHi ? 'सुपर एडमिन द्वारा आवंटित नहीं' : 'Not assigned yet')}</span>
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        {isHi ? 'एडमिन द्वारा नियंत्रित' : 'Admin Assigned'}
                      </span>
                    </div>
                  ) : (
                    <LocationSelector
                      state={formData.state}
                      district={formData.district}
                      block={formData.block}
                      village={formData.village}
                      onChange={(updated) => {
                        setFormData(prev => ({
                          ...prev,
                          state: updated.state,
                          district: updated.district,
                          block: updated.block,
                          village: updated.village
                        }));
                      }}
                      required={false}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60 flex justify-end">
              <Button
                onClick={handleSaveProfile}
                isLoading={saving}
                className="w-full md:w-auto px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {isHi ? 'बदलाव सेव करें' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Panel 1: Notification Preferences + Live Recent Alerts */}
      {tabValue === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-foreground mb-0.5">
                {isHi ? 'सूचना प्राथमिकताएं' : 'Notification Preferences'}
              </h3>
              <p className="text-muted-foreground text-xs mb-3">
                {isHi ? 'चुनें कि आप बुकिंग, सरकारी योजनाओं और अलर्ट की जानकारी कैसे पाना चाहते हैं।' : 'Choose how you want to be notified about bookings, schemes & alerts.'}
              </p>

              <div className="space-y-2.5">
                {[
                  { id: 'push', label: isHi ? 'पुश नोटिफिकेशन' : 'Push Notifications', desc: isHi ? 'ब्राउज़र या ऐप पर तुरंत अलर्ट पाएं' : 'Receive alerts on your browser or app' },
                  { id: 'email', label: isHi ? 'ईमेल सूचनाएं' : 'Email Notifications', desc: isHi ? 'अपने ईमेल इनबॉक्स में अपडेट पाएं' : 'Receive updates in your inbox' },
                  { id: 'sms', label: isHi ? 'SMS सूचनाएं' : 'SMS Notifications', desc: isHi ? 'अपने फ़ोन पर टेक्स्ट संदेश पाएं' : 'Receive text messages on your phone' }
                ].map((pref) => (
                  <label key={pref.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border cursor-pointer hover:border-emerald-500/40 transition-colors">
                    <div>
                      <div className="text-xs font-bold text-foreground">{pref.label}</div>
                      <div className="text-[11px] text-muted-foreground">{pref.desc}</div>
                    </div>
                    <div className="relative ml-3 shrink-0">
                      <input
                        type="checkbox"
                        name={pref.id}
                        className="sr-only"
                        checked={notificationPrefs[pref.id]}
                        onChange={handlePrefChange}
                      />
                      <div className={`block w-11 h-6 rounded-full transition-colors ${notificationPrefs[pref.id] ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`} />
                      <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${notificationPrefs[pref.id] ? 'translate-x-5' : ''}`} />
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <BellRing className="w-3.5 h-3.5 text-emerald-600" />
                {isHi ? 'ब्राउज़र अलर्ट स्थिति:' : 'Browser alert status:'}
                <span className="font-bold text-foreground uppercase">{browserPerm}</span>
              </div>
              <button
                type="button"
                onClick={handleEnableBrowserNotifications}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer"
              >
                {isHi ? 'ब्राउज़र अलर्ट टेस्ट / चालू करें' : 'Enable / Test Browser Alert'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-emerald-600" />
                  {isHi ? 'ताज़ा सूचनाएं' : 'Recent Alerts'}
                </h3>
                {recentNotifs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllNotifsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    {isHi ? 'सभी पढ़ा मार्क करें' : 'Mark all read'}
                  </button>
                )}
              </div>

              {notifsLoading ? (
                <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'लोड हो रहा है...' : 'Loading...'}</div>
              ) : recentNotifs.length === 0 ? (
                <div className="py-6 text-center bg-secondary/40 rounded-xl border border-dashed border-border text-muted-foreground">
                  <Bell className="w-6 h-6 mx-auto opacity-40 mb-1.5" />
                  <p className="text-xs font-medium">{isHi ? 'अभी कोई नई सूचना नहीं है।' : 'No recent notifications yet.'}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentNotifs.map((n) => (
                    <div key={n._id} className={`p-2.5 rounded-xl border text-xs ${n.isRead ? 'bg-secondary/20 border-border' : 'bg-emerald-500/5 border-emerald-500/30'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground line-clamp-1">{n.title}</span>
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="mt-3 w-full py-2 rounded-xl text-xs font-bold bg-secondary/60 hover:bg-secondary text-foreground transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              {isHi ? 'सभी सूचनाएं देखें' : 'View All Notifications'}
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Panel 2: Booking History */}
      {tabValue === 2 && <UserBookings hideTitle />}

      {/* Panel 3: Saved Schemes + Recommended Schemes */}
      {tabValue === 3 && (
        <div className="space-y-2.5">
          <div className="bg-card rounded-xl border border-border p-3 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-emerald-600" />
                {isHi ? `सहेजी गई सरकारी योजनाएं (${savedSchemes.length})` : `Saved Government Schemes (${savedSchemes.length})`}
              </h3>
              <button
                type="button"
                onClick={() => navigate('/schemes')}
                className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
              >
                {isHi ? 'सभी योजनाएं देखें →' : 'Explore All →'}
              </button>
            </div>

            {savedSchemes.length === 0 ? (
              <div className="text-center py-5 text-muted-foreground bg-secondary/40 rounded-xl border border-dashed border-border">
                <Bookmark className="w-7 h-7 mx-auto opacity-40 mb-1.5" />
                <p className="text-xs font-semibold text-foreground">{isHi ? 'आपने अभी तक कोई सरकारी योजना सहेजी नहीं है।' : "You haven't saved any government schemes yet."}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{isHi ? 'नीचे दी गई योजनाओं में से किसी को भी सहेजें।' : 'Bookmark any scheme from recommendations below.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedSchemes.map(scheme => (
                  <div key={scheme._id} className="border border-border bg-secondary/20 rounded-xl p-3.5 hover:border-emerald-400 transition-colors flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-bold text-xs sm:text-sm text-foreground line-clamp-1">{scheme.title}</h4>
                      <button
                        type="button"
                        onClick={() => handleToggleSchemeBookmark(scheme)}
                        disabled={togglingSchemeId === scheme._id}
                        title={isHi ? 'सहेजी गई से हटाएं' : 'Remove bookmark'}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">{scheme.description}</p>
                    <div className="flex justify-between items-center mt-auto">
                      <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded">
                        {scheme.department || (isHi ? 'सामान्य' : 'General')}
                      </span>
                      <a href={`/schemes/${scheme._id}`} className="text-xs font-bold text-emerald-600 hover:underline">
                        {isHi ? 'विवरण देखें →' : 'View Details →'}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {recommendedSchemes.length > 0 && (
            <div className="bg-card rounded-xl border border-border p-3 shadow-xs">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {isHi ? 'लोकप्रिय सरकारी योजनाएं (तुरंत सहेजें)' : 'Popular Government Schemes (Quick Save)'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recommendedSchemes.map(scheme => {
                  const isSaved = savedSchemes.some(s => s._id === scheme._id);
                  return (
                    <div key={scheme._id} className="border border-border rounded-xl p-3 flex items-center justify-between gap-3 bg-secondary/10">
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-foreground truncate">{scheme.title}</h4>
                        <p className="text-[11px] text-muted-foreground truncate">{scheme.department || (isHi ? 'सरकारी योजना' : 'Government Scheme')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSchemeBookmark(scheme)}
                        disabled={togglingSchemeId === scheme._id}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                      >
                        {isSaved ? (isHi ? 'सहेजी गई ✓' : 'Saved ✓') : (isHi ? '+ सहेजें' : '+ Save')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Panel 4: Provider Verification (7/5 Grid) */}
      {tabValue === 4 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {isHi ? 'पहचान व पद सत्यापन (प्रोवाइडर / ग्राम पंचायत)' : 'Role & Identity Verification'}
              </h3>
              <button
                type="button"
                onClick={handleRefreshVerificationStatus}
                disabled={refreshingVerification}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-emerald-600 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${refreshingVerification ? 'animate-spin' : ''}`} />
                {isHi ? 'स्थिति जांचें' : 'Refresh'}
              </button>
            </div>
            <p className="text-muted-foreground text-xs mb-3">
              {isHi
                ? 'सेवा प्रदाता, ग्राम प्रधान, सचिव या वार्ड सदस्य के रूप में सत्यापन अनुरोध भेजें। एडमिन की स्वीकृति के बाद ही नया पद/पैनल एक्सेस मिलेगा।'
                : 'Apply as Service Provider, Gram Pradhan, Sachiv, or Ward Member. Role access is granted only after admin approval (no duplicates allowed).'}
            </p>

            {verStatus === 'approved' && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-5 text-center">
                <ShieldCheck className="w-11 h-11 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 mb-1">{isHi ? 'सत्यापन स्वीकृत!' : 'Verification Approved!'}</h4>
                <p className="text-xs text-muted-foreground mb-3">
                  {isHi ? 'आपकी प्रोफ़ाइल एडमिन द्वारा सत्यापित हो चुकी है।' : 'Your profile has been verified by the administrator.'}
                  {profile?.verification?.verifiedAt && ` (${new Date(profile.verification.verifiedAt).toLocaleDateString('en-IN')})`}
                </p>
                <span className="inline-flex items-center gap-1 py-1 px-3 bg-emerald-600 text-white rounded-full text-[11px] font-bold">
                  <Check className="w-3 h-3" /> {isHi ? 'वेरिफाइड बैज सक्रिय' : 'Verified Badge Active'}
                </span>
              </div>
            )}

            {verStatus === 'pending' && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-5 text-center">
                <Clock className="w-11 h-11 text-amber-500 mx-auto mb-2 animate-pulse" />
                <h4 className="text-base font-extrabold text-amber-700 dark:text-amber-300 mb-1">
                  {isHi ? 'सत्यापन लंबित है' : 'Verification Pending Approval'}
                </h4>
                <p className="text-xs font-bold text-foreground mb-1">
                  {isHi ? 'आवेदित पद:' : 'Requested Role:'}{' '}
                  <span className="uppercase text-emerald-600">
                    {({
                      panchayat_admin: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan',
                      sachiv: isHi ? 'ग्राम सचिव' : 'Gram Sachiv',
                      ward_member: isHi ? 'वार्ड सदस्य' : 'Ward Member',
                      block_admin: isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)',
                      district_admin: isHi ? 'ज़िला अधिकारी' : 'District Officer',
                      state_admin: isHi ? 'राज्य अधिकारी' : 'State Officer',
                      lekhpal: isHi ? 'लेखपाल / राजस्व' : 'Lekhpal / Revenue',
                      csc_operator: isHi ? 'CSC / जन सेवा ऑपरेटर' : 'CSC / VLE Operator',
                      krishi_expert: isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert',
                      health_worker: isHi ? 'आशा / स्वास्थ्य कार्यकर्ता' : 'ASHA / Health Worker',
                      provider: isHi ? 'सेवा प्रदाता' : 'Service Provider'
                    }[profile?.verification?.requestedRole] || (isHi ? 'सेवा प्रदाता' : 'Service Provider'))}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {isHi ? 'एडमिन की स्वीकृति के बाद ही आपको पैनल का पूरा एक्सेस मिलेगा।' : 'Role access will unlock automatically once approved by Admin.'}
                </p>
              </div>
            )}

            {verStatus === 'suspended' && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-5 text-center">
                <ShieldAlert className="w-11 h-11 text-rose-500 mx-auto mb-2" />
                <h4 className="text-base font-extrabold text-rose-700 dark:text-rose-300 mb-1">{isHi ? 'सत्यापन निलंबित' : 'Verification Suspended'}</h4>
                <p className="text-xs text-muted-foreground">{isHi ? 'अधिक जानकारी के लिए ग्राम साथी सहायता से संपर्क करें।' : 'Please contact GramSathi administrator support for details.'}</p>
              </div>
            )}

            {(verStatus === 'unsubmitted' || verStatus === 'rejected') && (
              <div className="space-y-3">
                {verStatus === 'rejected' && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 rounded-xl text-xs">
                    <div className="font-bold flex items-center gap-1.5 mb-0.5">
                      <ShieldAlert className="w-3.5 h-3.5" /> {isHi ? 'सत्यापन अस्वीकृत' : 'Verification Request Rejected'}
                    </div>
                    <p>{isHi ? 'कारण:' : 'Reason:'} {profile?.verification?.rejectionReason || 'No reason specified'}</p>
                  </div>
                )}

                {/* Role Selection */}
                <div className="bg-secondary/40 border border-border rounded-xl p-2.5">
                  <label className="block text-[11px] font-bold text-foreground mb-1.5">
                    {isHi ? 'किस पद के लिए आवेदन करना चाहते हैं?' : 'Select Role to Apply For'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                      { id: 'provider', label: isHi ? 'सेवा प्रदाता' : 'Provider' },
                      { id: 'panchayat_admin', label: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan' },
                      { id: 'sachiv', label: isHi ? 'ग्राम सचिव' : 'Sachiv' },
                      { id: 'ward_member', label: isHi ? 'वार्ड सदस्य' : 'Ward Member' },
                      { id: 'block_admin', label: isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block (BDO)' },
                      { id: 'district_admin', label: isHi ? 'ज़िला अधिकारी' : 'District Officer' },
                      { id: 'state_admin', label: isHi ? 'राज्य अधिकारी' : 'State Officer' },
                      { id: 'lekhpal', label: isHi ? 'लेखपाल' : 'Lekhpal' },
                      { id: 'csc_operator', label: isHi ? 'CSC / जन सेवा' : 'CSC / VLE' },
                      { id: 'krishi_expert', label: isHi ? 'कृषि मित्र' : 'Krishi Expert' },
                      { id: 'health_worker', label: isHi ? 'आशा / स्वास्थ्य' : 'Health Worker' }
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRequestedRole(r.id)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          requestedRole === r.id
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-background text-foreground border-border hover:border-emerald-400'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                  {['panchayat_admin', 'sachiv', 'ward_member'].includes(requestedRole) && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      {profile?.village
                        ? (isHi
                            ? `गाँव/पंचायत: ${profile.village}, ${profile.block || ''}, ${profile.district || ''} (प्रत्येक गाँव में केवल 1 सक्रिय पद स्वीकृत होता है)`
                            : `Target Panchayat: ${profile.village}, ${profile.block || ''}, ${profile.district || ''} (Duplicates blocked)`)
                        : (isHi
                            ? '⚠️ कृपया पहले "व्यक्तिगत जानकारी" टैब में अपना गाँव व ब्लॉक सेव करें।'
                            : '⚠️ Please save your Village & Block in Personal Info first.')}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="border-2 border-dashed border-border hover:border-emerald-400 rounded-xl p-3.5 text-center transition-colors">
                    <UploadCloud className="w-7 h-7 text-muted-foreground mx-auto mb-1.5" />
                    <h4 className="text-xs font-bold text-foreground mb-0.5">{isHi ? 'आधार कार्ड (अनिवार्य)' : 'Aadhaar Card (Required)'}</h4>
                    <p className="text-[11px] text-muted-foreground mb-2.5">{isHi ? 'आधार कार्ड की साफ़ फोटो अपलोड करें' : 'Upload a clear photo of your Aadhaar Card'}</p>

                    {aadhaarUrl ? (
                      <div className="relative w-full h-24 rounded-lg overflow-hidden border border-border bg-secondary/40">
                        <img src={aadhaarUrl} alt="Aadhaar Card" className="w-full h-full object-contain" />
                        <button type="button" onClick={() => setAadhaarUrl('')} className="absolute top-1.5 right-1.5 bg-rose-600 text-white rounded-full p-1 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <input accept="image/jpeg, image/png, image/webp" className="hidden" id="aadhaar-upload-input" type="file" onChange={handleAadhaarUpload} disabled={aadhaarUploading} />
                        <label htmlFor="aadhaar-upload-input" className="inline-flex items-center px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg cursor-pointer">
                          {aadhaarUploading ? (isHi ? 'अपलोड हो रहा है...' : 'Uploading...') : (isHi ? 'फोटो चुनें' : 'Choose File')}
                        </label>
                      </>
                    )}
                  </div>

                  <div className="border-2 border-dashed border-border hover:border-emerald-400 rounded-xl p-3.5 text-center transition-colors">
                    <UploadCloud className="w-7 h-7 text-muted-foreground mx-auto mb-1.5" />
                    <h4 className="text-xs font-bold text-foreground mb-0.5">{isHi ? 'पैन कार्ड (वैकल्पिक)' : 'PAN Card (Optional)'}</h4>
                    <p className="text-[11px] text-muted-foreground mb-2.5">{isHi ? 'तेज़ सत्यापन के लिए पैन कार्ड अपलोड करें' : 'Upload PAN Card for priority verification'}</p>

                    {panUrl ? (
                      <div className="relative w-full h-24 rounded-lg overflow-hidden border border-border bg-secondary/40">
                        <img src={panUrl} alt="PAN Card" className="w-full h-full object-contain" />
                        <button type="button" onClick={() => setPanUrl('')} className="absolute top-1.5 right-1.5 bg-rose-600 text-white rounded-full p-1 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <input accept="image/jpeg, image/png, image/webp" className="hidden" id="pan-upload-input" type="file" onChange={handlePanUpload} disabled={panUploading} />
                        <label htmlFor="pan-upload-input" className="inline-flex items-center px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg cursor-pointer">
                          {panUploading ? (isHi ? 'अपलोड हो रहा है...' : 'Uploading...') : (isHi ? 'फोटो चुनें' : 'Choose File')}
                        </label>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSubmitVerification} disabled={!aadhaarUrl || submittingVerification} isLoading={submittingVerification} className="w-full md:w-auto px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                    {isHi ? 'सत्यापन अनुरोध भेजें' : 'Submit Verification Request'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2 mb-3">
                {isHi ? 'सत्यापन प्रक्रिया व फायदे' : 'Verification Steps & Benefits'}
              </h4>
              <div className="space-y-3">
                {[
                  { step: '1', done: !!aadhaarUrl || verStatus !== 'unsubmitted', title: isHi ? 'दस्तावेज़ अपलोड करें' : 'Upload ID Documents', desc: isHi ? 'साफ़ आधार कार्ड और वैकल्पिक पैन कार्ड अपलोड करें।' : 'Upload clear Aadhaar photo & optional PAN.' },
                  { step: '2', done: verStatus === 'pending' || verStatus === 'approved', title: isHi ? 'एडमिन जांच' : 'Admin Verification', desc: isHi ? 'टीम 24 घंटे के भीतर विवरण सत्यापित करती है।' : 'Admin team reviews your details within 24 hrs.' },
                  { step: '3', done: verStatus === 'approved', title: isHi ? 'वेरिफाइड बैज और अधिक बुकिंग' : 'Verified Badge & More Bookings', desc: isHi ? 'आपकी सेवाओं पर हरा वेरिफाइड बैज दिखता है।' : 'Green verified badge boosts customer trust.' }
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-2.5">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${item.done ? 'bg-emerald-600 text-white' : 'bg-secondary text-muted-foreground'}`}>
                      {item.done ? <Check className="w-3.5 h-3.5" /> : item.step}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-foreground">{item.title}</div>
                      <div className="text-[11px] text-muted-foreground">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300">
              {isHi
                ? 'सुरक्षा नोट: आपके दस्तावेज़ एन्क्रिप्टेड रहते हैं और केवल पहचान सत्यापन के लिए उपयोग होते हैं।'
                : 'Privacy note: Your documents are kept secure and used strictly for identity verification.'}
            </div>
          </div>
        </div>
      )}

      {/* Panel 5: Security & Password (7/5 Grid) */}
      {tabValue === 5 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3 shadow-xs">
            <h3 className="text-sm font-extrabold text-foreground mb-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              {isHi ? 'सुरक्षा पासवर्ड अपडेट करें' : 'Update Security Password'}
            </h3>
            <p className="text-muted-foreground text-xs mb-3">
              {isHi ? 'बिना OTP इंतज़ार किए लॉगिन करने के लिए अपना पासवर्ड सेट या बदलें।' : 'Create or change your password to log in next time without waiting for an OTP.'}
            </p>

            <form onSubmit={handlePasswordChange} className="space-y-3">
              {profile?.passwordSet && (
                <div className="relative">
                  <Input
                    label={isHi ? 'वर्तमान पासवर्ड' : 'Current Password'}
                    type={showOldPwd ? 'text' : 'password'}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder={isHi ? 'मौजूदा पासवर्ड दर्ज करें' : 'Enter current password'}
                    required
                  />
                  <button type="button" onClick={() => setShowOldPwd(!showOldPwd)} className="absolute right-3 top-8 text-muted-foreground hover:text-foreground cursor-pointer">
                    {showOldPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              )}

              <div className="relative">
                <Input
                  label={isHi ? 'नया पासवर्ड' : 'New Password'}
                  type={showNewPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={isHi ? 'कम से कम 6 अक्षर' : 'Min 6 characters'}
                  required
                />
                <button type="button" onClick={() => setShowNewPwd(!showNewPwd)} className="absolute right-3 top-8 text-muted-foreground hover:text-foreground cursor-pointer">
                  {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                {newPassword && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden flex gap-0.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div key={lvl} className={`flex-1 h-full ${pwdStrength.score >= lvl ? pwdStrength.color : 'bg-transparent'}`} />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground">{pwdStrength.label}</span>
                  </div>
                )}
              </div>

              <div className="relative">
                <Input
                  label={isHi ? 'नया पासवर्ड दोबारा लिखें' : 'Confirm New Password'}
                  type={showConfirmPwd ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={isHi ? 'पासवर्ड की पुष्टि करें' : 'Confirm new password'}
                  required
                />
                <button type="button" onClick={() => setShowConfirmPwd(!showConfirmPwd)} className="absolute right-3 top-8 text-muted-foreground hover:text-foreground cursor-pointer">
                  {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" isLoading={updatingPassword} className="w-full md:w-auto px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer">
                  {isHi ? 'पासवर्ड अपडेट करें' : 'Update Password'}
                </Button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3 shadow-xs flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground border-b border-border/60 pb-2 mb-3">
                {isHi ? 'खाता सुरक्षा व डेटा नियंत्रण' : 'Account Security & Data'}
              </h4>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center p-2.5 rounded-xl bg-secondary/40">
                  <span className="text-muted-foreground font-medium">{isHi ? 'पासवर्ड स्थिति' : 'Password Status'}</span>
                  <span className={`font-bold ${profile?.passwordSet ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {profile?.passwordSet ? (isHi ? 'सेट है ✓' : 'Set ✓') : (isHi ? 'केवल OTP लॉगिन' : 'OTP Only')}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2.5 rounded-xl bg-secondary/40">
                  <span className="text-muted-foreground font-medium">{isHi ? 'खाता स्थिति' : 'Account Status'}</span>
                  <span className="font-bold text-emerald-600 uppercase">{profile?.status || 'active'}</span>
                </div>
                <div className="flex justify-between items-center p-2.5 rounded-xl bg-secondary/40">
                  <span className="text-muted-foreground font-medium">{isHi ? 'सदस्यता तिथि' : 'Member Since'}</span>
                  <span className="font-bold text-foreground">
                    {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-IN') : '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleExportMyData}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-secondary hover:bg-secondary/80 text-foreground transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-emerald-600" />
                {isHi ? 'मेरा प्रोफ़ाइल डेटा डाउनलोड करें (JSON)' : 'Download My Data (JSON)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.clear();
                  window.location.href = '/login';
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 dark:text-rose-400 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isHi ? 'लॉग आउट करें' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
