import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, RefreshCw, Edit2, Trash2, Eye, X, AlertTriangle,
  Wrench, Truck, Droplets, Zap, Layers, MapPin, Phone, LayoutGrid, LayoutList,
  Tractor, HardHat, ArrowRight, Sparkles
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import { SERVICE_ICON_MAP, detectServiceIconAndColor } from '../../utils/serviceIcons';

export { SERVICE_ICON_MAP };

const CORE_SERVICES = [
  {
    key: 'tractor',
    name: 'Tractor Owners',
    hindiName: 'ट्रैक्टर',
    rateUnit: '/hr',
    icon: Tractor,
    color: 'amber',
    path: '/admin/tractors',
    description: 'Agricultural tractors, rotavators & farm tillage machinery.',
    hindiDescription: 'कृषि ट्रैक्टर, रोटावेटर और खेती की जुताई मशीनरी।'
  },
  {
    key: 'jcb',
    name: 'JCB Heavy Machinery',
    hindiName: 'जेसीबी',
    rateUnit: '/hr',
    icon: Truck,
    color: 'orange',
    path: '/admin/jcb',
    description: 'Excavation, earthmoving, pond digging & land leveling.',
    hindiDescription: 'खुदाई, मिट्टी का काम, तालाब खुदाई और भूमि समतलीकरण।'
  },
  {
    key: 'labour',
    name: 'Labour & Workers',
    hindiName: 'मजदूर',
    rateUnit: '/day',
    icon: HardHat,
    color: 'sky',
    path: '/admin/labour',
    description: 'Skilled, semi-skilled & farm daily-wage workers.',
    hindiDescription: 'कुशल, अर्ध-कुशल और खेत के दैनिक वेतनभोगी मजदूर।'
  },
  {
    key: 'electrician',
    name: 'Electricians',
    hindiName: 'इलेक्ट्रीशियन',
    rateUnit: '/visit',
    icon: Zap,
    color: 'indigo',
    path: '/admin/electricians',
    description: 'House wiring, submersible motor & electrical repair.',
    hindiDescription: 'घर की वायरिंग, सबमर्सिबल मोटर और बिजली की मरम्मत।'
  },
  {
    key: 'plumber',
    name: 'Plumbers',
    hindiName: 'प्लंबर',
    rateUnit: '/visit',
    icon: Droplets,
    color: 'rose',
    path: '/admin/plumbers',
    description: 'Pipe fitting, water tank, handpump & borewell plumbing.',
    hindiDescription: 'पाइप फिटिंग, पानी की टंकी, हैंडपंप और बोरवेल प्लंबिंग।'
  }
];

export const SERVICE_COLOR_MAP = {
  emerald: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    text: 'text-emerald-700 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500'
  },
  amber: {
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500'
  },
  sky: {
    bg: 'bg-sky-50 dark:bg-sky-950/60',
    text: 'text-sky-700 dark:text-sky-400',
    border: 'border-sky-200 dark:border-sky-800',
    dot: 'bg-sky-500'
  },
  indigo: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
    text: 'text-indigo-700 dark:text-indigo-400',
    border: 'border-indigo-200 dark:border-indigo-800',
    dot: 'bg-indigo-500'
  },
  rose: {
    bg: 'bg-rose-50 dark:bg-rose-950/60',
    text: 'text-rose-700 dark:text-rose-400',
    border: 'border-rose-200 dark:border-rose-800',
    dot: 'bg-rose-500'
  },
  violet: {
    bg: 'bg-violet-50 dark:bg-violet-950/60',
    text: 'text-violet-700 dark:text-violet-400',
    border: 'border-violet-200 dark:border-violet-800',
    dot: 'bg-violet-500'
  },
  orange: {
    bg: 'bg-orange-50 dark:bg-orange-950/60',
    text: 'text-orange-700 dark:text-orange-400',
    border: 'border-orange-200 dark:border-orange-800',
    dot: 'bg-orange-500'
  }
};

const inputCls =
  'w-full px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500';
const labelCls =
  'block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1';

const AdminDynamicServices = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'listings'
  const [viewMode, setViewMode] = useState('grid');
  const [coreCounts, setCoreCounts] = useState({ tractor: 0, jcb: 0, labour: 0, electrician: 0, plumber: 0 });
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');

  // Category Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [manualIconPicked, setManualIconPicked] = useState(false);
  const [autoMatchedIcon, setAutoMatchedIcon] = useState(false);
  const [catForm, setCatForm] = useState({
    name: '',
    hindiName: '',
    icon: 'Wrench',
    color: 'emerald',
    rateUnit: '/visit',
    description: '',
    isActive: true
  });

  // Listing Modal State
  const [listingModalOpen, setListingModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [listingForm, setListingForm] = useState({
    category: '',
    title: '',
    providerName: '',
    mobile: '',
    rate: '',
    experienceYears: 0,
    village: '',
    block: '',
    district: '',
    state: '',
    description: '',
    isAvailable: true,
    status: 'approved'
  });

  // View & Delete Modals
  const [viewData, setViewData] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'category'|'listing', item }

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [coreRes, catRes, listRes] = await Promise.all([
        api.get('/dynamic-services/core-summary').catch(() => ({ data: { data: {} } })),
        api.get('/dynamic-services/categories', { params: { all: 'true' } }),
        api.get('/dynamic-services/listings', { params: { includeAll: 'true', limit: 100 } })
      ]);
      if (coreRes.data?.data) setCoreCounts(coreRes.data.data);
      setCategories(catRes.data?.data || []);
      setListings(listRes.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'डायनामिक सेवाएं लोड करने में विफल' : 'Failed to load dynamic services'));
    } finally {
      setLoading(false);
    }
  }, [isHi]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Category Handlers
  const openAddCategory = () => {
    setEditingCat(null);
    setManualIconPicked(false);
    setAutoMatchedIcon(false);
    setCatForm({
      name: '',
      hindiName: '',
      icon: 'Wrench',
      color: 'emerald',
      rateUnit: '/visit',
      description: '',
      isActive: true
    });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCat(cat);
    setManualIconPicked(true);
    setAutoMatchedIcon(false);
    setCatForm({
      name: cat.name || '',
      hindiName: cat.hindiName || '',
      icon: cat.icon || 'Wrench',
      color: cat.color || 'emerald',
      rateUnit: cat.rateUnit || '/visit',
      description: cat.description || '',
      isActive: cat.isActive ?? true
    });
    setCatModalOpen(true);
  };

  const handleCategoryNameChange = (val) => {
    const match = !manualIconPicked ? detectServiceIconAndColor(val) : null;
    if (match) {
      setAutoMatchedIcon(true);
      setCatForm((prev) => ({ ...prev, name: val, icon: match.icon, color: match.color }));
    } else {
      if (!manualIconPicked) setAutoMatchedIcon(false);
      setCatForm((prev) => ({ ...prev, name: val }));
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await api.put(`/dynamic-services/categories/${editingCat._id}`, catForm);
        toast.success(isHi ? 'सेवा श्रेणी अपडेट की गई' : 'Service category updated');
      } else {
        await api.post('/dynamic-services/categories', catForm);
        toast.success(isHi ? 'नई सेवा श्रेणी बनाई गई — अब सर्विस हब पर लाइव है!' : 'New service category created — now live on Service Hub!');
      }
      setCatModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'श्रेणी सहेजने में विफल' : 'Failed to save category'));
    }
  };

  const handleToggleCategoryActive = async (cat) => {
    try {
      await api.put(`/dynamic-services/categories/${cat._id}`, { isActive: !cat.isActive });
      toast.success(
        isHi
          ? (cat.isActive ? 'श्रेणी उपयोगकर्ताओं से छिपाई गई' : 'श्रेणी सक्रिय की गई')
          : (cat.isActive ? 'Category hidden from users' : 'Category activated')
      );
      fetchAll();
    } catch {
      toast.error(isHi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status');
    }
  };

  // Listing Handlers
  const openAddListing = (prefillCatId = '') => {
    if (categories.length === 0) {
      toast.error(isHi ? 'कृपया पहले कम से कम एक सेवा श्रेणी बनाएं' : 'Please create at least one Service Category first');
      setActiveTab('categories');
      openAddCategory();
      return;
    }
    setEditingListing(null);
    setListingForm({
      category: prefillCatId || (selectedCategoryFilter !== 'all' ? selectedCategoryFilter : categories[0]?._id || ''),
      title: '',
      providerName: '',
      mobile: '',
      rate: '',
      experienceYears: 0,
      village: '',
      block: '',
      district: '',
      state: '',
      description: '',
      isAvailable: true,
      status: 'approved'
    });
    setListingModalOpen(true);
  };

  const openEditListing = (item) => {
    setEditingListing(item);
    setListingForm({
      category: item.category?._id || item.category || '',
      title: item.title || '',
      providerName: item.providerName || '',
      mobile: item.mobile || '',
      rate: item.rate ?? '',
      experienceYears: item.experienceYears ?? 0,
      village: item.village || '',
      block: item.block || '',
      district: item.district || '',
      state: item.state || '',
      description: item.description || '',
      isAvailable: item.isAvailable ?? true,
      status: item.status || 'approved'
    });
    setListingModalOpen(true);
  };

  const handleSaveListing = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...listingForm,
        rate: Number(listingForm.rate),
        experienceYears: Number(listingForm.experienceYears) || 0
      };
      if (editingListing) {
        await api.put(`/dynamic-services/listings/${editingListing._id}`, payload);
        toast.success(isHi ? 'सेवा सूची अपडेट की गई' : 'Service listing updated');
      } else {
        await api.post('/dynamic-services/listings', payload);
        toast.success(isHi ? 'सेवा सूची जोड़ी गई' : 'Service listing added');
      }
      setListingModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'सूची सहेजने में विफल' : 'Failed to save listing'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'category') {
        await api.delete(`/dynamic-services/categories/${deleteTarget.item._id}`);
        toast.success(isHi ? 'श्रेणी और उसकी सूचियां हटाई गईं' : 'Category & its listings deleted');
      } else {
        await api.delete(`/dynamic-services/listings/${deleteTarget.item._id}`);
        toast.success(isHi ? 'सूची हटाई गई' : 'Listing deleted');
      }
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'हटाने में विफल' : 'Delete failed'));
    }
  };

  const q = search.trim().toLowerCase();
  const filteredCoreServices = CORE_SERVICES.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.hindiName.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
  );
  const filteredCategories = categories.filter(
    (c) =>
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.hindiName || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q)
  );
  const totalServicesCount = CORE_SERVICES.length + categories.length;

  const filteredListings = listings.filter((l) => {
    const catId = l.category?._id || l.category;
    const matchCat = selectedCategoryFilter === 'all' || String(catId) === String(selectedCategoryFilter);
    const matchQ =
      !q ||
      (l.title || '').toLowerCase().includes(q) ||
      (l.providerName || '').toLowerCase().includes(q) ||
      (l.village || '').toLowerCase().includes(q) ||
      (l.district || '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              {isHi ? 'सेवा प्रबंधक' : 'Services Manager'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isHi
                ? `सभी ${CORE_SERVICES.length} मुख्य सेवाएं + ${categories.length} कस्टम सेवाएं एक ही स्थान पर।`
                : `All ${CORE_SERVICES.length} core services + ${categories.length} custom services in one unified place.`}
            </p>
          </div>
        </div>

        {/* Tab Switcher + Primary Add CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${activeTab === 'categories'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
              {isHi ? `सभी सेवाएं (${totalServicesCount})` : `All Services (${totalServicesCount})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${activeTab === 'listings'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
              {isHi ? `कस्टम सूचियां (${listings.length})` : `Custom Listings (${listings.length})`}
            </button>
          </div>

          <Button
            size="sm"
            onClick={() => (activeTab === 'categories' ? openAddCategory() : openAddListing())}
            className="flex items-center gap-1.5 h-8 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            {activeTab === 'categories'
              ? (isHi ? 'नई सेवा श्रेणी' : 'New Service Category')
              : (isHi ? 'सेवा सूची जोड़ें' : 'Add Service Listing')}
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'categories'
                  ? (isHi ? 'श्रेणियां खोजें...' : 'Search categories...')
                  : (isHi ? 'शीर्षक, प्रदाता, गाँव खोजें...' : 'Search title, provider, village...')
              }
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {activeTab === 'listings' && (
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
            >
              <option value="all">{isHi ? 'सभी श्रेणियां' : 'All Categories'}</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {isHi && c.hindiName ? c.hindiName : c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5 h-8">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`w-7 h-6 rounded-md inline-flex items-center justify-center ${viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
                }`}
              title={isHi ? 'कार्ड ग्रिड' : 'Card Grid'}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`w-7 h-6 rounded-md inline-flex items-center justify-center ${viewMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
                }`}
              title={isHi ? 'तालिका दृश्य' : 'Table View'}
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={fetchAll}
            className="h-8 w-8 p-0 rounded-lg border-slate-200 dark:border-slate-700"
            title={isHi ? 'ताज़ा करें' : 'Refresh'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* TAB 1: ALL SERVICES (5 CORE + CUSTOM DYNAMIC) */}
      {activeTab === 'categories' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
          {loading ? (
            <div className="py-12 text-center">
              <div className="inline-block animate-spin rounded-full h-7 w-7 border-[3px] border-slate-200 border-t-emerald-600" />
            </div>
          ) : filteredCoreServices.length === 0 && filteredCategories.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Layers className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {isHi ? 'कोई मेल खाने वाली सेवाएं नहीं मिलीं' : 'No matching services found'}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {/* 5 Core Built-in Services */}
              {filteredCoreServices.map((svc) => {
                const IconComp = svc.icon;
                const theme = SERVICE_COLOR_MAP[svc.color] || SERVICE_COLOR_MAP.emerald;
                const count = coreCounts[svc.key] || 0;
                return (
                  <div
                    key={svc.key}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${theme.bg} ${theme.text} ${theme.border}`}>
                            <IconComp className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{isHi ? svc.hindiName : svc.name}</h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{isHi ? svc.name : svc.hindiName}</p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800 shrink-0">
                          {isHi ? 'मुख्य' : 'Core'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{isHi ? svc.hindiDescription : svc.description}</p>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                          {isHi ? 'इकाई:' : 'Unit:'} {svc.rateUnit}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300 font-semibold">
                          {count} {isHi ? 'सूचियां' : 'Listings'}
                        </span>
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        ● {isHi ? 'ऐप पर लाइव' : 'Live on App'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(svc.path)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                      >
                        {isHi ? 'सूचियां प्रबंधित करें' : 'Manage Listings'} <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Custom Dynamic Services */}
              {filteredCategories.map((cat) => {
                const IconComp = SERVICE_ICON_MAP[cat.icon] || Wrench;
                const theme = SERVICE_COLOR_MAP[cat.color] || SERVICE_COLOR_MAP.emerald;
                return (
                  <div
                    key={cat._id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${theme.bg} ${theme.text} ${theme.border}`}>
                            <IconComp className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{cat.name}</h3>
                            {cat.hindiName && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{cat.hindiName}</p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleCategoryActive(cat)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${cat.isActive
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                        >
                          {cat.isActive ? (isHi ? 'लाइव' : 'Live') : (isHi ? 'छिपा हुआ' : 'Hidden')}
                        </button>
                      </div>

                      {cat.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{cat.description}</p>
                      )}

                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                          {isHi ? 'इकाई:' : 'Unit:'} {cat.rateUnit}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategoryFilter(cat._id);
                            setActiveTab('listings');
                          }}
                          className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                        >
                          {cat.listingsCount || 0} {isHi ? 'सूचियां →' : 'Listings →'}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openAddListing(cat._id)}
                        className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> {isHi ? 'सूची जोड़ें' : 'Add Listing'}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewData({ type: 'category', item: cat })}
                          className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 border border-slate-200 dark:border-slate-700"
                          title={isHi ? 'देखें' : 'View'}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <Button variant="edit" size="icon" onClick={() => openEditCategory(cat)} className="w-7 h-7 p-1 rounded-lg text-white">
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="delete" size="icon" onClick={() => setDeleteTarget({ type: 'category', item: cat })} className="w-7 h-7 p-1 rounded-lg text-white">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'सेवा' : 'Service'}</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'दर इकाई' : 'Rate Unit'}</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'सूचियां' : 'Listings'}</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'स्थिति' : 'Status'}</th>
                    <th className="px-4 py-2.5 text-right font-semibold text-slate-500 uppercase">{isHi ? 'कार्रवाई' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredCoreServices.map((svc) => (
                    <tr key={svc.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {isHi ? svc.hindiName : svc.name} <span className="text-slate-400 font-normal">({isHi ? svc.name : svc.hindiName})</span>
                        <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-sky-50 text-sky-700">{isHi ? 'मुख्य' : 'Core'}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{svc.rateUnit}</td>
                      <td className="px-4 py-3 text-emerald-600 font-semibold">{coreCounts[svc.key] || 0}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">{isHi ? 'लाइव' : 'Live'}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(svc.path)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                        >
                          {isHi ? 'प्रबंधित करें' : 'Manage'} <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredCategories.map((cat) => (
                    <tr key={cat._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {cat.name} {cat.hindiName && <span className="text-slate-400 font-normal">({cat.hindiName})</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{cat.rateUnit}</td>
                      <td className="px-4 py-3 text-emerald-600 font-semibold">{cat.listingsCount || 0}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${cat.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                          {cat.isActive ? (isHi ? 'लाइव' : 'Live') : (isHi ? 'छिपा हुआ' : 'Hidden')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => setViewData({ type: 'category', item: cat })} className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <Button variant="edit" size="icon" onClick={() => openEditCategory(cat)} className="w-7 h-7 p-1 rounded-lg text-white">
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="delete" size="icon" onClick={() => setDeleteTarget({ type: 'category', item: cat })} className="w-7 h-7 p-1 rounded-lg text-white">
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

      {/* TAB 2: SERVICE LISTINGS */}
      {activeTab === 'listings' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
          {loading ? (
            <div className="py-12 text-center">
              <div className="inline-block animate-spin rounded-full h-7 w-7 border-[3px] border-slate-200 border-t-emerald-600" />
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {isHi ? 'कोई सेवा सूची नहीं मिली' : 'No service listings found'}
              </p>
              <Button size="sm" onClick={() => openAddListing()}>
                <Plus className="w-3.5 h-3.5 mr-1" /> {isHi ? 'सूची जोड़ें' : 'Add Listing'}
              </Button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredListings.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.category?.name || (isHi ? 'सेवा' : 'Service')}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                        ₹{item.rate}{item.category?.rateUnit || ''}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</h4>
                    <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {[item.village, item.district].filter(Boolean).join(', ')}
                    </p>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        {item.isAvailable ? (isHi ? 'उपलब्ध' : 'Available') : (isHi ? 'अनुपलब्ध' : 'Unavailable')}
                      </span>
                      {item.mobile && (
                        <a href={`tel:${item.mobile}`} className="inline-flex items-center gap-1 text-emerald-600 font-semibold hover:underline">
                          <Phone className="w-3 h-3" /> {item.mobile}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 truncate">{item.providerName || item.owner?.name || (isHi ? 'प्रदाता' : 'Provider')}</span>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setViewData({ type: 'listing', item })} className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <Button variant="edit" size="icon" onClick={() => openEditListing(item)} className="w-7 h-7 p-1 rounded-lg text-white">
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="delete" size="icon" onClick={() => setDeleteTarget({ type: 'listing', item })} className="w-7 h-7 p-1 rounded-lg text-white">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'शीर्षक' : 'Title'}</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'श्रेणी' : 'Category'}</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'दर' : 'Rate'}</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase">{isHi ? 'गाँव' : 'Village'}</th>
                    <th className="px-4 py-2.5 text-right font-semibold text-slate-500 uppercase">{isHi ? 'कार्रवाई' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredListings.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{item.title}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.category?.name}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">₹{item.rate}{item.category?.rateUnit || ''}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.village}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => setViewData({ type: 'listing', item })} className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <Button variant="edit" size="icon" onClick={() => openEditListing(item)} className="w-7 h-7 p-1 rounded-lg text-white">
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="delete" size="icon" onClick={() => setDeleteTarget({ type: 'listing', item })} className="w-7 h-7 p-1 rounded-lg text-white">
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

      {/* ADD / EDIT CATEGORY MODAL */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setCatModalOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingCat
                  ? (isHi ? 'सेवा श्रेणी संपादित करें' : 'Edit Service Category')
                  : (isHi ? 'नई सेवा श्रेणी बनाएं' : 'Create New Service Category')}
              </h3>
              <button type="button" onClick={() => setCatModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isHi ? 'सेवा का नाम *' : 'Service Name *'}</label>
                  <input
                    type="text"
                    placeholder={isHi ? 'उदा. हार्वेस्टर, बोरवेल, टेंट हाउस' : 'e.g. Harvester, Borewell, Tent House'}
                    value={catForm.name}
                    onChange={(e) => handleCategoryNameChange(e.target.value)}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'हिंदी नाम' : 'Hindi Name'}</label>
                  <input
                    type="text"
                    placeholder="e.g. हार्वेस्टर, बोरवेल"
                    value={catForm.hindiName}
                    onChange={(e) => setCatForm({ ...catForm, hindiName: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'मूल्य इकाई' : 'Pricing Unit'}</label>
                  <select
                    value={catForm.rateUnit}
                    onChange={(e) => setCatForm({ ...catForm, rateUnit: e.target.value })}
                    className={inputCls}
                  >
                    <option value="/hr">{isHi ? 'प्रति घंटा (/hr)' : 'Per Hour (/hr)'}</option>
                    <option value="/day">{isHi ? 'प्रति दिन (/day)' : 'Per Day (/day)'}</option>
                    <option value="/visit">{isHi ? 'प्रति विज़िट (/visit)' : 'Per Visit (/visit)'}</option>
                    <option value="/fixed">{isHi ? 'निश्चित मूल्य (/fixed)' : 'Fixed Price (/fixed)'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'दृश्यता' : 'Visibility'}</label>
                  <select
                    value={String(catForm.isActive)}
                    onChange={(e) => setCatForm({ ...catForm, isActive: e.target.value === 'true' })}
                    className={inputCls}
                  >
                    <option value="true">{isHi ? 'सक्रिय (ऐप पर लाइव)' : 'Active (Live on App)'}</option>
                    <option value="false">{isHi ? 'छिपा हुआ (ड्राफ़्ट)' : 'Hidden (Draft)'}</option>
                  </select>
                </div>
              </div>

              {/* Icon Picker */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {isHi ? 'आइकन चुनें' : 'Choose Icon'}
                  </label>
                  {autoMatchedIcon && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <Sparkles className="w-3 h-3" /> {isHi ? 'स्वतः मिलान' : 'Auto-matched'}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {Object.entries(SERVICE_ICON_MAP).map(([key, IconC]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setManualIconPicked(true);
                        setAutoMatchedIcon(false);
                        setCatForm({ ...catForm, icon: key });
                      }}
                      className={`h-8 rounded-lg border flex items-center justify-center transition-colors ${catForm.icon === key
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      title={key}
                    >
                      <IconC className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Picker */}
              <div>
                <label className={labelCls}>{isHi ? 'रंग चुनें' : 'Accent Color'}</label>
                <div className="flex items-center gap-2">
                  {Object.entries(SERVICE_COLOR_MAP).map(([key, cfg]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCatForm({ ...catForm, color: key })}
                      className={`w-6 h-6 rounded-full ${cfg.dot} transition-transform ${catForm.color === key ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : 'opacity-70 hover:opacity-100'
                        }`}
                      title={key}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>{isHi ? 'संक्षिप्त विवरण' : 'Short Description'}</label>
                <textarea
                  rows={2}
                  placeholder={isHi ? 'इस सेवा में क्या शामिल है?' : 'What does this service include?'}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className={`${inputCls} resize-none`}
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="cancel" size="sm" onClick={() => setCatModalOpen(false)}>
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {editingCat ? (isHi ? 'श्रेणी सहेजें' : 'Save Category') : (isHi ? 'श्रेणी बनाएं' : 'Create Category')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT LISTING MODAL */}
      {listingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setListingModalOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingListing ? (isHi ? 'सेवा सूची संपादित करें' : 'Edit Service Listing') : (isHi ? 'सेवा सूची जोड़ें' : 'Add Service Listing')}
              </h3>
              <button type="button" onClick={() => setListingModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveListing} className="p-4 space-y-2.5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'सेवा श्रेणी *' : 'Service Category *'}</label>
                  <select
                    value={listingForm.category}
                    onChange={(e) => setListingForm({ ...listingForm, category: e.target.value })}
                    className={inputCls}
                    required
                  >
                    <option value="">{isHi ? 'श्रेणी चुनें...' : 'Select category...'}</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.rateUnit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'सेवा शीर्षक *' : 'Service Title *'}</label>
                  <input
                    type="text"
                    placeholder={isHi ? 'उदा. कंबाइन हार्वेस्टर 60HP / रमेश टेंट हाउस' : 'e.g. Combine Harvester 60HP / Ramesh Tent House'}
                    value={listingForm.title}
                    onChange={(e) => setListingForm({ ...listingForm, title: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'प्रदाता का नाम' : 'Provider Name'}</label>
                  <input
                    type="text"
                    value={listingForm.providerName}
                    onChange={(e) => setListingForm({ ...listingForm, providerName: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'संपर्क मोबाइल' : 'Contact Mobile'}</label>
                  <input
                    type="text"
                    value={listingForm.mobile}
                    onChange={(e) => setListingForm({ ...listingForm, mobile: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'दर (₹) *' : 'Rate (₹) *'}</label>
                  <input
                    type="number"
                    min="0"
                    value={listingForm.rate}
                    onChange={(e) => setListingForm({ ...listingForm, rate: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'अनुभव (वर्ष)' : 'Experience (Years)'}</label>
                  <input
                    type="number"
                    min="0"
                    value={listingForm.experienceYears}
                    onChange={(e) => setListingForm({ ...listingForm, experienceYears: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'गाँव *' : 'Village *'}</label>
                  <input
                    type="text"
                    value={listingForm.village}
                    onChange={(e) => setListingForm({ ...listingForm, village: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'जिला' : 'District'}</label>
                  <input
                    type="text"
                    value={listingForm.district}
                    onChange={(e) => setListingForm({ ...listingForm, district: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'राज्य' : 'State'}</label>
                  <input
                    type="text"
                    value={listingForm.state}
                    onChange={(e) => setListingForm({ ...listingForm, state: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'उपलब्धता' : 'Availability'}</label>
                  <select
                    value={String(listingForm.isAvailable)}
                    onChange={(e) => setListingForm({ ...listingForm, isAvailable: e.target.value === 'true' })}
                    className={inputCls}
                  >
                    <option value="true">{isHi ? 'उपलब्ध' : 'Available'}</option>
                    <option value="false">{isHi ? 'अनुपलब्ध' : 'Unavailable'}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'विवरण' : 'Description'}</label>
                  <textarea
                    rows={2}
                    value={listingForm.description}
                    onChange={(e) => setListingForm({ ...listingForm, description: e.target.value })}
                    className={`${inputCls} resize-none`}
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="cancel" size="sm" onClick={() => setListingModalOpen(false)}>
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {editingListing ? (isHi ? 'सूची सहेजें' : 'Save Listing') : (isHi ? 'सूची जोड़ें' : 'Add Listing')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {viewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setViewData(null)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full relative z-10 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {viewData.type === 'category' ? viewData.item.name : viewData.item.title}
              </h3>
              <button type="button" onClick={() => setViewData(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-2 gap-2.5 text-xs">
              {viewData.type === 'category' ? (
                <>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'स्लग' : 'Slug'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.slug}</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'दर इकाई' : 'Rate Unit'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.rateUnit}</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'सूचियां' : 'Listings'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.listingsCount || 0}</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'स्थिति' : 'Status'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {viewData.item.isActive ? (isHi ? 'लाइव' : 'Live') : (isHi ? 'छिपा हुआ' : 'Hidden')}
                    </span>
                  </div>
                  <div className="col-span-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'विवरण' : 'Description'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.description || '—'}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'श्रेणी' : 'Category'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.category?.name}</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'दर' : 'Rate'}</span>
                    <span className="font-bold text-emerald-600">₹{viewData.item.rate}{viewData.item.category?.rateUnit || ''}</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'प्रदाता' : 'Provider'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.providerName || '—'}</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'मोबाइल' : 'Mobile'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.mobile || '—'}</span>
                  </div>
                  <div className="col-span-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'स्थान' : 'Location'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {[viewData.item.village, viewData.item.block, viewData.item.district, viewData.item.state].filter(Boolean).join(', ')}
                    </span>
                  </div>
                  <div className="col-span-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2.5">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block">{isHi ? 'विवरण' : 'Description'}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{viewData.item.description || '—'}</span>
                  </div>
                </>
              )}
            </div>
            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <Button size="sm" variant="cancel" onClick={() => setViewData(null)}>{isHi ? 'बंद करें' : 'Close'}</Button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setDeleteTarget(null)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 relative z-10">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {deleteTarget.type === 'category'
                    ? (isHi ? 'सेवा श्रेणी हटाएं' : 'Delete Service Category')
                    : (isHi ? 'सेवा सूची हटाएं' : 'Delete Service Listing')}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {deleteTarget.type === 'category'
                    ? (isHi
                        ? `"${deleteTarget.item.name}" और उसकी सभी संबंधित सूचियां स्थायी रूप से हटाएं?`
                        : `Permanently delete "${deleteTarget.item.name}" and all its associated listings?`)
                    : (isHi
                        ? `"${deleteTarget.item.title}" को स्थायी रूप से हटाएं?`
                        : `Permanently delete "${deleteTarget.item.title}"?`)}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button variant="cancel" size="sm" onClick={() => setDeleteTarget(null)}>{isHi ? 'रद्द करें' : 'Cancel'}</Button>
              <Button variant="delete" size="sm" onClick={handleConfirmDelete}>{isHi ? 'हटाएं' : 'Delete'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDynamicServices;
