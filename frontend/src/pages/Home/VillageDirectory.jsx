import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import VoiceSearch from '../../components/common/VoiceSearch';
import { Store, Phone, MapPin, Plus, User, Search, Trash2, X } from 'lucide-react';
import { useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

const CATEGORY_LABELS_HI = {
  "Retail / General Store": "किराना / जनरल स्टोर",
  "Tractor Repair & Mechanics": "ट्रैक्टर मरम्मत और मैकेनिक",
  "Agricultural Seeds & Fertilizer": "कृषि बीज और उर्वरक",
  "Health Clinic / Pharmacy": "स्वास्थ्य क्लिनिक / फार्मेसी",
  "Tailor / Boutique": "दर्जी / बुटीक",
  "Local Transport / Goods": "स्थानीय परिवहन / माल ढुलाई",
  "Electrician & Plumbing repairs": "इलेक्ट्रीशियन और प्लंबिंग मरम्मत",
  "Others": "अन्य",
};

const VillageDirectory = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector(state => state.auth);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  
  // Registration Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    category: 'Retail / General Store',
    phone: '',
    ownerName: '',
    village: user?.village || '',
    district: user?.district || '',
    state: user?.state || '',
    description: ''
  });

  const categories = [
    "Retail / General Store", 
    "Tractor Repair & Mechanics", 
    "Agricultural Seeds & Fertilizer", 
    "Health Clinic / Pharmacy", 
    "Tailor / Boutique", 
    "Local Transport / Goods", 
    "Electrician & Plumbing repairs", 
    "Others"
  ];

  const fetchBusinesses = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (categoryFilter) params.category = categoryFilter;

      const response = await api.get('/businesses', { params });
      setBusinesses(response.data);
    } catch (err) {
      toast.error(isHi ? "व्यापार निर्देशिका लोड करने में विफल।" : "Failed to load business directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusinesses();
  }, [categoryFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBusinesses();
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegistering(true);
    try {
      await api.post('/businesses', formData);
      toast.success(isHi ? "व्यापार लिस्टिंग सफलतापूर्वक पंजीकृत हुई!" : "Business listing registered successfully!");
      setIsOpen(false);
      setFormData({
        businessName: '',
        category: 'Retail / General Store',
        phone: '',
        ownerName: '',
        village: user?.village || '',
        district: user?.district || '',
        state: user?.state || '',
        description: ''
      });
      fetchBusinesses();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? "व्यापार लिस्टिंग पंजीकृत करने में विफल।" : "Failed to register business listing."));
    } finally {
      setRegistering(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/businesses/${id}`);
      toast.success(isHi ? "व्यापार लिस्टिंग हटा दी गई।" : "Business listing deleted.");
      fetchBusinesses();
    } catch (err) {
      toast.error(isHi ? "व्यापार लिस्टिंग हटाने में विफल।" : "Failed to delete business listing.");
    }
  };

  return (
    <div className="space-y-3">
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0">
            <Store className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'ग्राम व्यापार निर्देशिका' : 'Village Business Directory'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'अपने गाँव में स्थानीय दुकानें, मरम्मत, डॉक्टर और परिवहन सेवाएं खोजें'
                : 'Find local shops, repairs, doctors, and logistics services within your village'}
            </p>
          </div>
        </div>
        
        {user && (
          <Button
            size="sm"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {isHi ? 'अपनी दुकान पंजीकृत करें' : 'Register My Shop'}
          </Button>
        )}
      </header>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-8 shadow-sm flex flex-col md:flex-row items-center gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 w-full">
          <div className="flex-1 relative">
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isHi ? 'दुकान के नाम, सेवा या कीवर्ड से खोजें...' : 'Search by shop name, service, or keyword...'}
              className="w-full pl-10 rounded-xl"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          </div>
          <VoiceSearch onSpeechResult={(speech) => { setSearchQuery(speech); }} />
          <Button type="submit" className="px-5 rounded-xl cursor-pointer">{isHi ? 'खोजें' : 'Search'}</Button>
        </form>

        {/* Category Filter */}
        <div className="w-full md:w-64">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
          >
            <option value="">{isHi ? 'सभी श्रेणियां' : 'All Categories'}</option>
            {categories.map(c => <option key={c} value={c}>{isHi ? (CATEGORY_LABELS_HI[c] || c) : c}</option>)}
          </select>
        </div>
      </div>

      {/* Grid listing */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-sky-600"></div>
        </div>
      ) : businesses.length === 0 ? (
        <div className="text-center py-20 text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <Store className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="font-semibold">{isHi ? 'निर्देशिका में कोई व्यापार नहीं मिला' : 'No businesses found in directory'}</p>
          <p className="text-xs text-slate-400 mt-1">
            {isHi ? 'अपनी खोज को विस्तृत करें या पहला व्यापार पंजीकृत करें!' : 'Try expanding your search query or registering the first business listing!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.map(biz => (
            <div
              key={biz._id}
              className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-6 transition-all hover:shadow-md flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-3 mb-3">
                  <h3 className="font-bold text-slate-900 line-clamp-1">{biz.businessName}</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 px-2 py-0.5 rounded shrink-0">
                    {isHi ? (CATEGORY_LABELS_HI[biz.category] || biz.category) : biz.category}
                  </span>
                </div>
                
                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">{biz.description}</p>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isHi ? 'मालिक:' : 'Owner:'} {biz.ownerName}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{biz.village}, {biz.district}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-slate-100 mt-3">
                <a
                  href={`tel:${biz.phone}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-lg transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {isHi ? 'दुकान पर कॉल करें' : 'Call Shop'}
                </a>
                
                {user && user.id === biz.userId && (
                  <button
                    onClick={() => handleDelete(biz._id)}
                    className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {isHi ? 'हटाएं' : 'Delete'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Business Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <header className="flex justify-between items-center px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isHi ? 'स्थानीय व्यापार पंजीकृत करें' : 'Register Local Business'}
              </h3>
              <button onClick={() => setIsOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </header>

            <form onSubmit={handleRegisterSubmit} className="p-4 space-y-2.5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  label={isHi ? 'व्यापार / दुकान का नाम' : 'Business / Shop Name'}
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  required
                />
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    {isHi ? 'श्रेणी' : 'Category'}
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {categories.map(c => <option key={c} value={c}>{isHi ? (CATEGORY_LABELS_HI[c] || c) : c}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  label={isHi ? 'संपर्क फ़ोन' : 'Contact Phone'}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
                <Input
                  label={isHi ? 'मालिक का नाम' : 'Owner Name'}
                  value={formData.ownerName}
                  onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Input
                  label={isHi ? 'गाँव' : 'Village'}
                  value={formData.village}
                  onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                  required
                />
                <Input
                  label={isHi ? 'जिला' : 'District'}
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  required
                />
                <Input
                  label={isHi ? 'राज्य' : 'State'}
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  {isHi ? 'विवरण / सेवाएं' : 'Description / Services'}
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-100 focus:outline-none focus:border-emerald-500 resize-none"
                  placeholder={isHi ? 'उत्पादों, दरों या सेवाओं का विवरण दें...' : 'Describe products, rates, or services...'}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button onClick={() => setIsOpen(false)} variant="cancel" size="sm" type="button">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" size="sm" isLoading={registering} disabled={registering}>
                  {isHi ? 'व्यापार पंजीकृत करें' : 'Register Business'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VillageDirectory;
