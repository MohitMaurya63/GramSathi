import React, { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import {
  FileText, Plus, Edit2, Trash2, X, Eye, Copy,
  Megaphone, Newspaper, LayoutGrid, RefreshCw, Search,
  MapPin, Calendar, ExternalLink, ShieldCheck, Fuel, Coins,
  LayoutList, Sparkles, CheckCircle2, Clock
} from 'lucide-react';
import Button from '../../components/ui/Button';
import ImageUpload from '../../components/common/ImageUpload';
import { AdminSchemes } from './AdminDataPages';

const AdminCMS = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'super_admin';
  const [activeTab, setActiveTab] = useState('banner');
  const [contentList, setContentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  // Filters & view mode for content tabs
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | active | draft
  const [viewMode, setViewMode] = useState('table'); // table | grid

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    link: '',
    expiryDate: '',
    isActive: true,
    village: '',
    author: 'Admin'
  });
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Fuel preview & DB cache inspector states
  const [fuelPreviewDistrict, setFuelPreviewDistrict] = useState('');
  const [fuelPreviewData, setFuelPreviewData] = useState(null);
  const [fuelLoading, setFuelLoading] = useState(false);
  const [fuelCacheRows, setFuelCacheRows] = useState([]);
  const [fuelCacheLoading, setFuelCacheLoading] = useState(false);

  // SuperAdmin state/district-wise Fuel API toggles (default OFF everywhere)
  const [fuelEnabledDistricts, setFuelEnabledDistricts] = useState({});
  const [fuelStatesList, setFuelStatesList] = useState(['Uttar Pradesh']);
  const [fuelSelectedState, setFuelSelectedState] = useState('Uttar Pradesh');
  const [fuelDistrictsList, setFuelDistrictsList] = useState([]);
  const [fuelDistrictSearch, setFuelDistrictSearch] = useState('');
  const [loadingFuelDistricts, setLoadingFuelDistricts] = useState(false);
  const [savingFuelDistricts, setSavingFuelDistricts] = useState(false);

  // Metals states
  const [metalsData, setMetalsData] = useState({ gold24K: '', gold22K: '', silver: '' });
  const [metalsLoading, setMetalsLoading] = useState(false);
  const [metalsSaving, setMetalsSaving] = useState(false);

  const isContentTab = !['schemes', 'fuel', 'metals'].includes(activeTab);

  const fetchCMSContent = async () => {
    try {
      setLoading(true);
      let res;
      if (activeTab === 'announcement') {
        res = await api.get('/dashboard/admin/announcements');
        setContentList(Array.isArray(res.data) ? res.data : res.data?.data || []);
      } else {
        res = await api.get(`/cms?type=${activeTab}`);
        setContentList(res.data?.data || []);
      }
    } catch (err) {
      toast.error(isHi ? 'CMS सामग्री सूची लोड करने में विफल' : 'Failed to load CMS content list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearchQuery('');
    setStatusFilter('all');
    if (isContentTab) {
      fetchCMSContent();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'metals') {
      const fetchMetals = async () => {
        try {
          setMetalsLoading(true);
          const res = await api.get('/dashboard/metals');
          setMetalsData({
            gold24K: res.data.gold24K ?? '',
            gold22K: res.data.gold22K ?? '',
            silver: res.data.silver ?? ''
          });
        } catch {
          toast.error(isHi ? 'धातु की कीमतें लोड करने में विफल' : 'Failed to load metal prices');
        } finally {
          setMetalsLoading(false);
        }
      };
      fetchMetals();
    }

    if (activeTab === 'fuel') {
      const fetchCache = async () => {
        try {
          setFuelCacheLoading(true);
          const res = await api.get('/fuel/cache');
          setFuelCacheRows(Array.isArray(res.data?.data) ? res.data.data : []);
        } catch {
          setFuelCacheRows([]);
        } finally {
          setFuelCacheLoading(false);
        }
      };
      fetchCache();

      if (isSuperAdmin) {
        api.get('/admin/config')
          .then((res) => {
            const map = res.data?.fuelEnabledDistricts;
            const cleanMap = map && typeof map === 'object' ? map : {};
            setFuelEnabledDistricts(cleanMap);
            const firstEntry = Object.entries(cleanMap).find(([, list]) => Array.isArray(list) && list.length > 0);
            if (firstEntry) {
              setFuelPreviewDistrict(`${firstEntry[0]}::${firstEntry[1][0]}`);
            }
          })
          .catch(() => {});
        api.get('/locations/states')
          .then((res) => {
            const list = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
            if (list.length > 0) setFuelStatesList(list);
          })
          .catch(() => {});
      }
    }
  }, [activeTab, isSuperAdmin]);

  const enabledFuelOptions = useMemo(() => {
    const out = [];
    Object.entries(fuelEnabledDistricts || {}).forEach(([stateName, list]) => {
      if (!Array.isArray(list)) return;
      list.forEach((dist) => out.push({ state: stateName, district: dist, value: `${stateName}::${dist}` }));
    });
    return out;
  }, [fuelEnabledDistricts]);

  const handlePreviewEnabledFuel = async () => {
    if (!fuelPreviewDistrict) return;
    const [stateName, distName] = fuelPreviewDistrict.split('::');
    try {
      setFuelLoading(true);
      const { data } = await api.get(`/fuel?district=${encodeURIComponent(distName)}&state=${encodeURIComponent(stateName || '')}`);
      setFuelPreviewData(data);
      const cacheRes = await api.get('/fuel/cache').catch(() => ({ data: { data: [] } }));
      setFuelCacheRows(Array.isArray(cacheRes.data?.data) ? cacheRes.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'दर लोड नहीं हो सकी' : 'Failed to load district fuel rate'));
    } finally {
      setFuelLoading(false);
    }
  };

  const handleRefreshFuelCacheList = async () => {
    try {
      setFuelCacheLoading(true);
      const res = await api.get('/fuel/cache');
      setFuelCacheRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      toast.error(isHi ? 'कैश सूची लोड नहीं हो सकी' : 'Failed to load cache');
    } finally {
      setFuelCacheLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'fuel' || !isSuperAdmin || !fuelSelectedState) return;
    setLoadingFuelDistricts(true);
    api.get(`/locations/districts?state=${encodeURIComponent(fuelSelectedState)}`)
      .then((res) => {
        const list = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
        setFuelDistrictsList(list);
      })
      .catch(() => setFuelDistrictsList([]))
      .finally(() => setLoadingFuelDistricts(false));
  }, [activeTab, isSuperAdmin, fuelSelectedState]);

  const enabledForSelectedState = Array.isArray(fuelEnabledDistricts[fuelSelectedState])
    ? fuelEnabledDistricts[fuelSelectedState]
    : [];

  const totalEnabledFuelDistricts = useMemo(
    () => Object.values(fuelEnabledDistricts).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0),
    [fuelEnabledDistricts]
  );

  const toggleFuelDistrict = (districtName) => {
    const current = Array.isArray(fuelEnabledDistricts[fuelSelectedState]) ? fuelEnabledDistricts[fuelSelectedState] : [];
    const exists = current.includes(districtName);
    const nextList = exists ? current.filter((d) => d !== districtName) : [...current, districtName];
    setFuelEnabledDistricts((prev) => ({
      ...prev,
      [fuelSelectedState]: nextList,
    }));
  };

  const setFuelStateDistricts = (nextList) => {
    setFuelEnabledDistricts((prev) => ({
      ...prev,
      [fuelSelectedState]: nextList,
    }));
  };

  const handleSaveFuelDistricts = async () => {
    try {
      setSavingFuelDistricts(true);
      await api.put('/admin/config', { fuelEnabledDistricts });
      toast.success(isHi ? 'सक्रिय ईंधन जिले सहेजे गए!' : 'Active fuel districts saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'सहेजने में त्रुटि' : 'Failed to save active districts'));
    } finally {
      setSavingFuelDistricts(false);
    }
  };

  const filteredList = useMemo(() => {
    return contentList.filter((item) => {
      if (statusFilter === 'active' && !item.isActive) return false;
      if (statusFilter === 'draft' && item.isActive) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title || ''} ${item.content || ''} ${item.village || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contentList, searchQuery, statusFilter]);

  const activeCount = useMemo(() => contentList.filter((i) => i.isActive).length, [contentList]);
  const draftCount = contentList.length - activeCount;

  const handleSyncLiveFuel = async () => {
    try {
      setFuelLoading(true);
      const { data } = await api.get('/dashboard/fuel-rates?refresh=true');
      setFuelData({
        petrol: data.petrol || '',
        diesel: data.diesel || '',
        cng: data.cng || '',
        lpg: data.lpg || '',
      });
      toast.success(isHi ? 'लाइव ईंधन दरें सिंक हो गईं!' : 'Live fuel rates synced!');
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'लाइव सिंक विफल' : 'Live sync failed'));
    } finally {
      setFuelLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setSelectedItem(null);
    setFormData({
      title: '',
      content: '',
      link: '',
      expiryDate: '',
      isActive: true,
      village: '',
      author: 'Admin'
    });
    setImages([]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setSelectedItem(item);
    setFormData({
      title: item.title || '',
      content: item.content || '',
      link: item.link || '',
      expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : '',
      isActive: item.isActive !== undefined ? item.isActive : true,
      village: item.village || '',
      author: item.author || 'Admin'
    });
    setImages(item.imageUrl ? [item.imageUrl] : []);
    setIsModalOpen(true);
  };

  const handleDuplicate = (item) => {
    setSelectedItem(null);
    setFormData({
      title: `${item.title || ''} (${isHi ? 'कॉपी' : 'Copy'})`,
      content: item.content || '',
      link: item.link || '',
      expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : '',
      isActive: false,
      village: item.village || '',
      author: item.author || 'Admin'
    });
    setImages(item.imageUrl ? [item.imageUrl] : []);
    setIsModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      if (activeTab === 'announcement') {
        await api.delete(`/dashboard/admin/announcements/${deleteId}`);
      } else {
        await api.delete(`/cms/${deleteId}`);
      }
      toast.success(isHi ? 'सामग्री सफलतापूर्वक हटाई गई' : 'Content deleted successfully');
      setDeleteId(null);
      fetchCMSContent();
    } catch {
      toast.error(isHi ? 'सामग्री हटाने में विफल' : 'Failed to delete content');
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const updatedStatus = !item.isActive;
      if (activeTab === 'announcement') {
        await api.put(`/dashboard/admin/announcements/${item._id}`, { isActive: updatedStatus });
      } else {
        await api.put(`/cms/${item._id}`, { isActive: updatedStatus });
      }
      toast.success(
        isHi
          ? updatedStatus ? 'सामग्री सक्रिय की गई' : 'सामग्री ड्राफ़्ट में भेजी गई'
          : `Content ${updatedStatus ? 'activated' : 'moved to draft'}`
      );
      fetchCMSContent();
    } catch {
      toast.error(isHi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      ...formData,
      contentType: activeTab,
      imageUrl: images.length > 0 ? images[0] : ''
    };

    try {
      if (activeTab === 'announcement') {
        if (!formData.expiryDate) {
          toast.error(isHi ? 'समाप्ति तिथि (Expiry Date) अनिवार्य है' : 'Expiry Date is required');
          return;
        }
        const annPayload = {
          title: formData.title,
          content: formData.content,
          type: 'announcement',
          village: formData.village,
          isActive: formData.isActive,
          expiryDate: formData.expiryDate
        };
        if (selectedItem) {
          await api.put(`/dashboard/admin/announcements/${selectedItem._id}`, annPayload);
          toast.success(isHi ? 'घोषणा अपडेट की गई!' : 'Announcement updated!');
        } else {
          await api.post('/dashboard/admin/announcements', annPayload);
          toast.success(isHi ? 'घोषणा प्रकाशित की गई!' : 'Announcement published!');
        }
      } else {
        if (selectedItem) {
          await api.put(`/cms/${selectedItem._id}`, payload);
          toast.success(isHi ? 'सामग्री अपडेट की गई!' : 'CMS item updated!');
        } else {
          await api.post('/cms', payload);
          toast.success(isHi ? 'सामग्री जोड़ी गई!' : 'CMS item created!');
        }
      }
      setIsModalOpen(false);
      fetchCMSContent();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'सामग्री सहेजने में त्रुटि' : 'Error saving content'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveMetals = async (e) => {
    e.preventDefault();
    try {
      setMetalsSaving(true);
      await api.put('/dashboard/admin/metals', {
        gold24K: parseFloat(metalsData.gold24K),
        gold22K: parseFloat(metalsData.gold22K),
        silver: parseFloat(metalsData.silver)
      });
      toast.success(isHi ? 'कमोडिटी दरें अपडेट की गईं!' : 'Commodity rates updated!');
    } catch {
      toast.error(isHi ? 'दरें सहेजने में विफल' : 'Failed to save commodity rates');
    } finally {
      setMetalsSaving(false);
    }
  };

  const handleSaveFuel = async (e) => {
    e.preventDefault();
    try {
      setFuelSaving(true);
      await api.put('/dashboard/admin/fuel', {
        petrol: parseFloat(fuelData.petrol),
        diesel: parseFloat(fuelData.diesel),
        cng: parseFloat(fuelData.cng),
        lpg: parseFloat(fuelData.lpg)
      });
      toast.success(isHi ? 'ईंधन दरें अपडेट की गईं!' : 'Fuel rates updated!');
    } catch {
      toast.error(isHi ? 'ईंधन दरें सहेजने में विफल' : 'Failed to save fuel rates');
    } finally {
      setFuelSaving(false);
    }
  };

  const tabs = [
    { id: 'banner', label: isHi ? 'होमपेज बैनर' : 'Banners', icon: LayoutGrid },
    { id: 'announcement', label: isHi ? 'घोषणाएं' : 'Announcements', icon: Megaphone },
    { id: 'news', label: isHi ? 'गाँव समाचार' : 'Village News', icon: Newspaper },
    { id: 'notice', label: isHi ? 'पंचायत सूचनाएं' : 'Notices', icon: FileText },
    { id: 'schemes', label: isHi ? 'सरकारी योजनाएं' : 'Schemes', icon: ShieldCheck },
    { id: 'fuel', label: isHi ? 'ईंधन दरें' : 'Fuel Rates', icon: Fuel },
    { id: 'metals', label: isHi ? 'कमोडिटी दरें' : 'Metals', icon: Coins }
  ];

  const inputCls =
    'w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500';

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="bg-card rounded-xl border border-border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight font-heading">
                {isHi ? 'सामग्री प्रबंधन (CMS)' : 'Content Management (CMS)'}
              </h1>
              {isContentTab && !loading && (
                <div className="flex items-center gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {activeCount} {isHi ? 'सक्रिय' : 'Active'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {draftCount} {isHi ? 'ड्राफ़्ट' : 'Draft'}
                  </span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {isHi
                ? 'बैनर, घोषणाएं, समाचार, पंचायत सूचनाएं, योजनाएं और दैनिक दरें एक ही जगह से प्रबंधित करें'
                : 'Manage banners, announcements, news, notices, schemes, and daily rates'}
            </p>
          </div>
        </div>

        {isContentTab && (
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="icon" className="h-8 w-8 p-0" onClick={fetchCMSContent} title={isHi ? 'ताज़ा करें' : 'Refresh'}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button onClick={handleOpenAdd} size="sm" className="h-8 px-3 text-xs font-bold flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              {isHi ? 'नई सामग्री जोड़ें' : 'Add Content'}
            </Button>
          </div>
        )}
      </div>

      {/* Compact Scrollable Pill Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-card rounded-xl border border-border overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: METALS */}
      {activeTab === 'metals' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-card rounded-xl border border-border p-4 sm:p-5 shadow-xs">
            {metalsLoading ? (
              <div className="flex justify-center items-center py-10">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-emerald-600" />
              </div>
            ) : (
              <form onSubmit={handleSaveMetals} className="space-y-4">
                <div className="flex items-center gap-2 border-b border-border pb-3">
                  <Coins className="text-amber-500 w-4 h-4" />
                  <div>
                    <h3 className="text-sm font-bold text-foreground font-heading">
                      {isHi ? 'सोना व चांदी की दरें अपडेट करें' : 'Update Gold & Silver Rates'}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {isHi ? 'होमपेज कमोडिटी विजेट के लिए लाइव दरें सेट करें' : 'Live rates displayed on citizen homepage widget'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'सोना 24K (₹/ग्राम)' : 'Gold 24K (₹/gm)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={metalsData.gold24K}
                      onChange={(e) => setMetalsData({ ...metalsData, gold24K: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'सोना 22K (₹/ग्राम)' : 'Gold 22K (₹/gm)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={metalsData.gold22K}
                      onChange={(e) => setMetalsData({ ...metalsData, gold22K: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'चांदी (₹/ग्राम)' : 'Silver (₹/gm)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={metalsData.silver}
                      onChange={(e) => setMetalsData({ ...metalsData, silver: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-border">
                  <Button type="submit" variant="save" size="sm" isLoading={metalsSaving} className="text-xs px-4">
                    {isHi ? 'दरें सहेजें' : 'Save Rates'}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 bg-card rounded-xl border border-border p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">{isHi ? 'लाइव विजेट पूर्वावलोकन' : 'Live Widget Preview'}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {isHi ? 'दैनिक बाज़ार' : 'Daily Market'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
                <p className="text-[10px] font-semibold text-muted-foreground">{isHi ? 'सोना 24K' : 'Gold 24K'}</p>
                <p className="text-sm font-black text-foreground mt-0.5">₹{metalsData.gold24K || '—'}</p>
              </div>
              <div className="p-3 rounded-lg bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30">
                <p className="text-[10px] font-semibold text-muted-foreground">{isHi ? 'सोना 22K' : 'Gold 22K'}</p>
                <p className="text-sm font-black text-foreground mt-0.5">₹{metalsData.gold22K || '—'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-border">
                <p className="text-[10px] font-semibold text-muted-foreground">{isHi ? 'चांदी' : 'Silver'}</p>
                <p className="text-sm font-black text-foreground mt-0.5">₹{metalsData.silver || '—'}</p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {isHi
                ? 'सहेजने के तुरंत बाद यह दरें ग्रामसाथी होमपेज पर सभी ग्रामीण उपयोगकर्ताओं को दिखाई देंगी।'
                : 'Changes immediately update the live commodity ticker on the citizen homepage.'}
            </p>
          </div>
        </div>
      ) : activeTab === 'fuel' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Enabled District Live / Cached Preview */}
          <div className="lg:col-span-6 bg-card rounded-xl border border-border p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Fuel className="text-orange-500 w-4 h-4" />
                <div>
                  <h3 className="text-sm font-bold text-foreground font-heading">
                    {isHi ? 'सक्रिय जिला ईंधन दर पूर्वावलोकन' : 'Enabled District Fuel Preview'}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {isHi ? 'IndianAPI Petrol & Diesel (INR/L) — 06:30 IST दैनिक कैश' : 'IndianAPI Petrol & Diesel (INR/L) — daily 06:30 IST cycle'}
                  </p>
                </div>
              </div>
              {fuelPreviewData?.source && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  fuelPreviewData.source === 'disabled'
                    ? 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
                    : fuelPreviewData.source === 'live'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : fuelPreviewData.source === 'stale-cache'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        : 'bg-sky-500/15 text-sky-700 dark:text-sky-400'
                }`}>
                  {fuelPreviewData.source === 'disabled' ? 'Off' : fuelPreviewData.source}
                </span>
              )}
            </div>

            {enabledFuelOptions.length === 0 ? (
              <div className="py-6 px-3 rounded-xl bg-muted/20 border border-dashed border-border text-center space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  {isHi ? 'अभी कोई भी जिला सक्रिय नहीं है (सभी बंद हैं)' : 'No districts are enabled yet (All OFF by default)'}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {isHi
                    ? 'नीचे राज्य और जिले चुनकर ऑन करें, फिर दर देखने के लिए Preview करें।'
                    : 'Enable states & districts below and save, then preview live rates here without wasting quota.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={fuelPreviewDistrict}
                    onChange={(e) => setFuelPreviewDistrict(e.target.value)}
                    className={`${inputCls} flex-1 min-w-[180px]`}
                  >
                    {enabledFuelOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.district} ({opt.state})
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="save"
                    size="sm"
                    isLoading={fuelLoading}
                    onClick={handlePreviewEnabledFuel}
                    className="text-xs px-3 shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 mr-1 ${fuelLoading ? 'animate-spin' : ''}`} />
                    {isHi ? 'दर देखें' : 'Check Rate'}
                  </Button>
                </div>

                {fuelPreviewData && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-lg bg-muted/30 border border-border">
                        <p className="text-[10px] font-semibold text-muted-foreground">{isHi ? 'पेट्रोल' : 'Petrol'}</p>
                        <p className="text-base font-black text-foreground mt-0.5">
                          {fuelPreviewData.petrol !== null && fuelPreviewData.petrol !== undefined ? `₹${fuelPreviewData.petrol}` : '—'}
                          <span className="text-[10px] font-normal text-muted-foreground ml-0.5">{fuelPreviewData.unit || 'INR/L'}</span>
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/30 border border-border">
                        <p className="text-[10px] font-semibold text-muted-foreground">{isHi ? 'डीजल' : 'Diesel'}</p>
                        <p className="text-base font-black text-foreground mt-0.5">
                          {fuelPreviewData.diesel !== null && fuelPreviewData.diesel !== undefined ? `₹${fuelPreviewData.diesel}` : '—'}
                          <span className="text-[10px] font-normal text-muted-foreground ml-0.5">{fuelPreviewData.unit || 'INR/L'}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1">
                      <span>
                        {fuelPreviewData.isFallbackCity
                          ? `Showing ${fuelPreviewData.rateCity} rate for ${fuelPreviewData.requestedDistrict}`
                          : `Rate City: ${fuelPreviewData.rateCity || '—'}`}
                      </span>
                      <span>
                        {fuelPreviewData.priceDate
                          ? `Date: ${fuelPreviewData.priceDate}`
                          : fuelPreviewData.fetchedAt
                            ? `Updated: ${new Date(fuelPreviewData.fetchedAt).toLocaleString('en-IN')}`
                            : ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: MongoDB Cached Cities (0 API Calls) */}
          <div className="lg:col-span-6 bg-card rounded-xl border border-border p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground font-heading">
                  {isHi ? `कैश्ड शहर (${fuelCacheRows.length})` : `DB Cached Cities (${fuelCacheRows.length})`}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {isHi ? 'MongoDB कैश सूची (कोई API कोटा खर्च नहीं होता)' : 'Persisted rateCity cache in MongoDB (0 API quota used)'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshFuelCacheList}
                disabled={fuelCacheLoading}
                className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                title={isHi ? 'सूची रिफ्रेश करें' : 'Refresh cache list'}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${fuelCacheLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {fuelCacheRows.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border">
                {isHi ? 'अभी कोई शहर कैश नहीं है।' : 'No cities cached in MongoDB yet.'}
              </div>
            ) : (
              <div className="max-h-52 overflow-y-auto divide-y divide-border rounded-lg border border-border">
                {fuelCacheRows.map((row) => (
                  <div key={row._id || row.rateCityKey} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-foreground">{row.rateCity}</p>
                      <p className="text-[10px] text-muted-foreground">
                        Cycle: {row.cycleKey} · {row.fetchedAt ? new Date(row.fetchedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : ''}
                      </p>
                    </div>
                    <div className="text-right font-bold text-[11px] text-foreground">
                      <span>P: ₹{row.petrol ?? '—'}</span> · <span>D: ₹{row.diesel ?? '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

            {isSuperAdmin && (
              <div className="lg:col-span-12 bg-card rounded-xl border border-border p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                      <Fuel className="w-4 h-4 text-orange-500" />
                      {isHi ? 'ईंधन दर सक्रिय जिले (SuperAdmin नियंत्रण)' : 'Fuel API Active Districts (State-Wise Control)'}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {isHi
                        ? 'डिफ़ॉल्ट रूप से हर जगह बंद (OFF) है। केवल चुने हुए राज्य और जिले में ही लाइव API से दरें दिखेंगी।'
                        : 'OFF everywhere by default. Only enabled states & districts will fetch and display live fuel prices.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-500/10 text-orange-700 dark:text-orange-400">
                      {totalEnabledFuelDistricts} {isHi ? 'जिले सक्रिय' : 'Districts Active'}
                    </span>
                    <Button
                      type="button"
                      variant="save"
                      size="sm"
                      isLoading={savingFuelDistricts}
                      onClick={handleSaveFuelDistricts}
                      className="text-xs px-3"
                    >
                      {isHi ? 'जिले सहेजें' : 'Save Active Districts'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'राज्य चुनें' : 'Select State'}
                    </label>
                    <select
                      value={fuelSelectedState}
                      onChange={(e) => { setFuelSelectedState(e.target.value); setFuelDistrictSearch(''); }}
                      className={inputCls}
                    >
                      {fuelStatesList.map((st) => {
                        const cnt = Array.isArray(fuelEnabledDistricts[st]) ? fuelEnabledDistricts[st].length : 0;
                        return (
                          <option key={st} value={st}>
                            {st}{cnt > 0 ? ` (${cnt} active)` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'जिला खोजें' : 'Search District'}
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fuelDistrictSearch}
                        onChange={(e) => setFuelDistrictSearch(e.target.value)}
                        placeholder={isHi ? 'जिले का नाम लिखें...' : 'Filter districts...'}
                        className={`${inputCls} pl-8`}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground font-medium">
                    {fuelSelectedState}: <strong className="text-foreground">{enabledForSelectedState.length}</strong> / {fuelDistrictsList.length} {isHi ? 'सक्रिय' : 'enabled'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFuelStateDistricts([...fuelDistrictsList])}
                      disabled={fuelDistrictsList.length === 0}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold text-[11px] hover:bg-emerald-500/20 cursor-pointer"
                    >
                      {isHi ? 'सभी ऑन करें' : 'Enable All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFuelStateDistricts([])}
                      disabled={enabledForSelectedState.length === 0}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400 font-bold text-[11px] hover:bg-rose-500/20 cursor-pointer"
                    >
                      {isHi ? 'सभी बंद करें' : 'Disable All'}
                    </button>
                  </div>
                </div>

                {loadingFuelDistricts ? (
                  <div className="py-4 text-center text-xs text-muted-foreground">{isHi ? 'जिले लोड हो रहे हैं...' : 'Loading districts...'}</div>
                ) : (
                  <div className="max-h-56 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 p-2.5 rounded-xl bg-muted/20 border border-border">
                    {fuelDistrictsList
                      .filter((d) => !fuelDistrictSearch.trim() || d.toLowerCase().includes(fuelDistrictSearch.trim().toLowerCase()))
                      .map((dist) => {
                        const isOn = enabledForSelectedState.includes(dist);
                        return (
                          <button
                            key={dist}
                            type="button"
                            onClick={() => toggleFuelDistrict(dist)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border text-left flex items-center justify-between gap-1 transition-all cursor-pointer ${
                              isOn
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-background text-foreground border-border hover:border-emerald-500/50'
                            }`}
                          >
                            <span className="truncate">{dist}</span>
                            <span className="text-[9px] font-black uppercase shrink-0">{isOn ? 'ON' : 'OFF'}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </div>
      ) : activeTab === 'schemes' ? (
        <div className="bg-card rounded-xl border border-border p-4 shadow-xs">
          <AdminSchemes />
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
          {/* Toolbar: Search, Status Filter, View Toggle */}
          <div className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isHi ? 'शीर्षक, विवरण या गाँव खोजें...' : 'Search title, content or village...'}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground"
              >
                <option value="all">{isHi ? 'सभी स्थिति' : 'All Status'}</option>
                <option value="active">{isHi ? 'सक्रिय' : 'Active'}</option>
                <option value="draft">{isHi ? 'ड्राफ़्ट' : 'Draft'}</option>
              </select>
            </div>

            <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'text-muted-foreground'
                }`}
                title={isHi ? 'तालिका दृश्य' : 'Table View'}
              >
                <LayoutList className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'text-muted-foreground'
                }`}
                title={isHi ? 'कार्ड दृश्य' : 'Card View'}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 dark:border-slate-800 border-t-emerald-600" />
            </div>
          ) : filteredList.length === 0 ? (
            <div className="text-center py-10 px-4">
              <Megaphone className="w-9 h-9 text-slate-300 dark:text-slate-700 mx-auto mb-2.5" />
              <h3 className="text-sm font-bold text-foreground">
                {contentList.length === 0
                  ? (isHi ? 'कोई सामग्री पंजीकृत नहीं' : 'No Content Registered')
                  : (isHi ? 'खोज से मेल खाती कोई सामग्री नहीं' : 'No matching content')}
              </h3>
              <p className="text-muted-foreground text-xs mt-1 max-w-md mx-auto">
                {isHi
                  ? 'लाइव घोषणाएं, होमपेज स्लाइडर या सामुदायिक समाचार अलर्ट दिखाने के लिए नई प्रविष्टि जोड़ें।'
                  : 'Create dynamic entries to display live announcements, homepage sliders, or village alerts.'}
              </p>
              <Button onClick={handleOpenAdd} size="sm" className="mt-4 h-8 text-xs">
                <Plus className="w-3.5 h-3.5 mr-1" />
                {isHi ? 'पहला आइटम जोड़ें' : 'Add First Item'}
              </Button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredList.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl border border-border bg-background/60 p-3.5 flex flex-col justify-between gap-2.5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border cursor-pointer ${
                          item.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {item.isActive ? <CheckCircle2 className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                        {item.isActive ? (isHi ? 'सक्रिय' : 'Active') : (isHi ? 'ड्राफ़्ट' : 'Draft')}
                      </button>
                      {item.expiryDate && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(item.expiryDate).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt={item.title} className="w-full h-24 object-cover rounded-lg border border-border" />
                    )}
                    <h4 className="text-xs font-bold text-foreground line-clamp-2">{item.title}</h4>
                    {item.content && <p className="text-[11px] text-muted-foreground line-clamp-2">{item.content}</p>}
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-[10px] text-muted-foreground truncate">
                      {item.village ? `📍 ${item.village}` : (isHi ? '🌐 सभी गाँव' : '🌐 Global')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setPreviewItem(item)} className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground" title={isHi ? 'पूर्वावलोकन' : 'Preview'}>
                        <Eye className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => handleDuplicate(item)} className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground" title={isHi ? 'कॉपी बनाएं' : 'Duplicate'}>
                        <Copy className="w-3 h-3" />
                      </button>
                      <Button variant="edit" size="icon" onClick={() => handleOpenEdit(item)} className="w-7 h-7 p-1 rounded-lg text-white">
                        <Edit2 className="w-3 h-3" />
                      </Button>
                      <Button variant="delete" size="icon" onClick={() => setDeleteId(item._id)} className="w-7 h-7 p-1 rounded-lg text-white">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    <th className="py-2.5 px-4">{isHi ? 'शीर्षक / सारांश' : 'Title / Overview'}</th>
                    <th className="py-2.5 px-4">{isHi ? 'स्थिति' : 'Status'}</th>
                    {(activeTab === 'notice' || activeTab === 'announcement') && (
                      <th className="py-2.5 px-4">{isHi ? 'लक्षित गाँव' : 'Village'}</th>
                    )}
                    {activeTab !== 'announcement' && <th className="py-2.5 px-4">{isHi ? 'छवि' : 'Image'}</th>}
                    <th className="py-2.5 px-4">{isHi ? 'समाप्ति' : 'Expiry'}</th>
                    <th className="py-2.5 px-4 text-right">{isHi ? 'कार्रवाई' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-xs">
                  {filteredList.map((item) => (
                    <tr key={item._id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-2.5 px-4 max-w-xs">
                        <div className="font-semibold text-foreground truncate">{item.title}</div>
                        {item.content && <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{item.content}</div>}
                        {item.link && (
                          <a href={item.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-sky-600 hover:underline mt-0.5 font-semibold">
                            <ExternalLink className="w-2.5 h-2.5" /> {isHi ? 'लिंक खोलें' : 'Open Link'}
                          </a>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border cursor-pointer ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${item.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          {item.isActive ? (isHi ? 'सक्रिय' : 'Active') : (isHi ? 'ड्राफ़्ट' : 'Draft')}
                        </button>
                      </td>
                      {(activeTab === 'notice' || activeTab === 'announcement') && (
                        <td className="py-2.5 px-4">
                          {item.village ? (
                            <span className="inline-flex items-center gap-1 text-[11px] bg-muted px-2 py-0.5 rounded">
                              <MapPin className="w-3 h-3" /> {item.village}
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">{isHi ? 'सभी गाँव' : 'All Villages'}</span>
                          )}
                        </td>
                      )}
                      {activeTab !== 'announcement' && (
                        <td className="py-2.5 px-4">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.title} className="w-10 h-7 object-cover rounded border border-border" />
                          ) : (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          )}
                        </td>
                      )}
                      <td className="py-2.5 px-4 text-[11px] text-muted-foreground">
                        {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString('en-IN') : (isHi ? 'जारी' : 'Ongoing')}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setPreviewItem(item)} className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground" title={isHi ? 'पूर्वावलोकन' : 'Preview'}>
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleDuplicate(item)} className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground" title={isHi ? 'कॉपी बनाएं' : 'Duplicate'}>
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <Button variant="edit" size="icon" onClick={() => handleOpenEdit(item)} title={isHi ? 'संपादित करें' : 'Edit'} className="w-7 h-7 p-1 rounded-lg text-white">
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="delete" size="icon" onClick={() => setDeleteId(item._id)} title={isHi ? 'हटाएं' : 'Delete'} className="w-7 h-7 p-1 rounded-lg text-white">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setPreviewItem(null)} />
          <div className="bg-card rounded-xl shadow-2xl border border-border max-w-md w-full relative z-10 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {isHi ? 'सामग्री पूर्वावलोकन' : 'Content Preview'}
              </h3>
              <button type="button" onClick={() => setPreviewItem(null)} className="p-1 text-muted-foreground hover:text-foreground rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {previewItem.imageUrl && (
                <img src={previewItem.imageUrl} alt={previewItem.title} className="w-full h-40 object-cover rounded-lg border border-border" />
              )}
              <h4 className="text-sm font-bold text-foreground">{previewItem.title}</h4>
              {previewItem.content && <p className="text-xs text-muted-foreground leading-relaxed">{previewItem.content}</p>}
              <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground pt-2 border-t border-border">
                <span>{previewItem.village ? `📍 ${previewItem.village}` : (isHi ? '🌐 सभी गाँव' : '🌐 Global')}</span>
                <span>•</span>
                <span>{previewItem.isActive ? (isHi ? 'सक्रिय' : 'Active') : (isHi ? 'ड्राफ़्ट' : 'Draft')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsModalOpen(false)} />
          <div className="bg-card rounded-xl shadow-2xl border border-border max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
              <h3 className="text-sm font-bold text-foreground">
                {selectedItem
                  ? (isHi ? 'CMS सामग्री संपादित करें' : 'Edit CMS Content')
                  : (isHi ? `नया जोड़ें: ${tabs.find((t) => t.id === activeTab)?.label}` : `Create ${tabs.find((t) => t.id === activeTab)?.label}`)}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 text-muted-foreground hover:text-foreground rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto">
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  {isHi ? 'शीर्षक' : 'Title'}
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={inputCls}
                  required
                />
              </div>

              {activeTab !== 'banner' && (
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {isHi ? 'विवरण / सामग्री' : 'Description / Content'}
                  </label>
                  <textarea
                    rows={3}
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    className={`${inputCls} resize-none`}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(activeTab === 'notice' || activeTab === 'announcement') && (
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'लक्षित गाँव' : 'Target Village'}
                    </label>
                    <input
                      type="text"
                      value={formData.village}
                      placeholder={isHi ? 'खाली = सभी गाँव' : 'Empty = Global'}
                      onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                )}

                {activeTab !== 'announcement' && (
                  <div>
                    <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {isHi ? 'रीडायरेक्ट URL' : 'Redirect URL'}
                    </label>
                    <input
                      type="url"
                      value={formData.link}
                      placeholder="https://..."
                      onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {isHi ? 'समाप्ति तिथि' : 'Expiration Date'}{activeTab === 'announcement' ? ' *' : ''}
                  </label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    min={activeTab === 'announcement' ? new Date().toISOString().split('T')[0] : undefined}
                    required={activeTab === 'announcement'}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              {(activeTab === 'banner' || activeTab === 'news') && (
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {isHi ? 'छवि अपलोड करें' : 'Upload Image'}
                  </label>
                  <ImageUpload images={images} setImages={setImages} maxImages={1} />
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-3.5 h-3.5 rounded text-emerald-600 border-border focus:ring-emerald-500"
                />
                <label htmlFor="isActive" className="text-xs font-medium text-foreground">
                  {isHi ? 'तुरंत प्रकाशित करें (सक्रिय)' : 'Publish immediately (Active)'}
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-border">
                <Button type="button" variant="cancel" size="sm" onClick={() => setIsModalOpen(false)}>
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm" isLoading={submitting}>
                  {isHi ? 'सामग्री सहेजें' : 'Save Content'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title={isHi ? 'सामग्री आइटम हटाएं' : 'Delete Content Item'}
        message={isHi ? 'क्या आप वाकई इस सामग्री आइटम को स्थायी रूप से हटाना चाहते हैं?' : 'Are you sure you want to permanently delete this content item?'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
      />
    </div>
  );
};

export default AdminCMS;
