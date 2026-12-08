import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import VoiceSearch from '../../components/common/VoiceSearch';
import ImageUpload from '../../components/common/ImageUpload';
import QuickContactButtons from '../../components/common/QuickContactButtons';
import { Phone, MapPin, Plus, Search, Trash2, X, Calendar, ClipboardCheck } from 'lucide-react';
import { useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';

const LivestockMarket = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector(state => state.auth);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [animalFilter, setAnimalFilter] = useState('');

  // Create Listing Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [imageUrls, setImageUrls] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    price: '',
    unit: 'Total',
    location: user?.village || '',
    category: 'Livestock',
    sellerName: user?.name || '',
    contactPhone: user?.mobile || '',
    breed: '',
    age: '',
    lactationStatus: 'Milking',
    description: ''
  });

  const animalTypes = [
    { value: 'Cow', labelEn: 'Cow', labelHi: 'गाय' },
    { value: 'Buffalo', labelEn: 'Buffalo', labelHi: 'भैंस' },
    { value: 'Goat', labelEn: 'Goat', labelHi: 'बकरी' },
    { value: 'Bull', labelEn: 'Bull', labelHi: 'सांड / बैल' },
    { value: 'Sheep', labelEn: 'Sheep', labelHi: 'भेड़' },
    { value: 'Others', labelEn: 'Others', labelHi: 'अन्य' },
  ];

  const lactationLabel = (status) => {
    if (!isHi) return status || 'Milking';
    switch (status) {
      case 'Milking': return 'दूध दे रही है';
      case 'Dry': return 'बिना दूध';
      case 'Pregnant': return 'गाभिन';
      case 'Not Applicable': return 'लागू नहीं';
      default: return status || 'दूध दे रही है';
    }
  };

  const fetchListings = async () => {
    try {
      setLoading(true);
      const params = { category: 'Livestock' };
      if (searchQuery) params.search = searchQuery;

      const response = await api.get('/marketplace', { params });

      let fetched = Array.isArray(response.data)
        ? response.data
        : (response.data?.data || response.data?.listings || []);

      if (animalFilter) {
        fetched = fetched.filter(item =>
          item.title.toLowerCase().includes(animalFilter.toLowerCase()) ||
          (item.breed || '').toLowerCase().includes(animalFilter.toLowerCase()) ||
          (item.description || '').toLowerCase().includes(animalFilter.toLowerCase())
        );
      }
      setListings(fetched);
    } catch (err) {
      console.error("Failed to fetch livestock listings:", err.message);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [animalFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchListings();
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (imageUrls.length === 0) {
      toast.error(isHi ? 'कृपया पशु की कम से कम एक फोटो अपलोड करें।' : 'Please upload at least one image of the livestock.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/marketplace', {
        ...formData,
        imageUrl: imageUrls[0]
      });
      toast.success(isHi ? 'पशु विज्ञापन सफलतापूर्वक पोस्ट हो गया!' : 'Livestock listing posted successfully!');
      setIsOpen(false);
      setFormData({
        title: '',
        price: '',
        unit: 'Total',
        location: user?.village || '',
        category: 'Livestock',
        sellerName: user?.name || '',
        contactPhone: user?.mobile || '',
        breed: '',
        age: '',
        lactationStatus: 'Milking',
        description: ''
      });
      setImageUrls([]);
      fetchListings();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'पशु विज्ञापन पोस्ट करने में विफल।' : 'Failed to post livestock listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/marketplace/${id}`);
      toast.success(isHi ? 'विज्ञापन सफलतापूर्वक हटाया गया।' : 'Listing deleted successfully.');
      fetchListings();
    } catch (err) {
      toast.error(isHi ? 'विज्ञापन हटाने में विफल।' : 'Failed to delete listing.');
    }
  };

  const handleImgError = (e, idx) => {
    e.target.onerror = null;
    const backupList = [
      'https://images.unsplash.com/photo-1527153857715-3908f2bae5e8?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1541625602330-2277a4c46182?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1524024973431-2ad916746881?auto=format&fit=crop&w=600&q=80'
    ];
    e.target.src = backupList[idx % backupList.length];
  };

  return (
    <div className="space-y-3 text-left">
      {/* Compact Filter, Search & Sell Toolbar */}
      <div className="bg-card border border-border rounded-2xl p-3 shadow-xs flex flex-col md:flex-row items-center gap-2.5">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 w-full">
          <div className="flex-1 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isHi ? 'पशु, नस्ल या दूध क्षमता खोजें...' : 'Search animal, breed, or milk capacity...'}
              className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <VoiceSearch compact onSpeechResult={(speech) => setSearchQuery(speech)} />
          <Button type="submit" size="sm" className="text-xs px-3 cursor-pointer">{isHi ? 'खोजें' : 'Search'}</Button>
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={animalFilter}
            onChange={(e) => setAnimalFilter(e.target.value)}
            className="flex-1 md:w-48 px-3 py-1.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
          >
            <option value="">{isHi ? 'सभी पशु' : 'All Animals'}</option>
            {animalTypes.map(type => (
              <option key={type.value} value={type.value}>{isHi ? type.labelHi : type.labelEn}</option>
            ))}
          </select>

          {user && (
            <Button
              size="sm"
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-1 text-xs shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {isHi ? 'पशु बेचें' : 'Sell Cattle'}
            </Button>
          )}
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-amber-600"></div>
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-20 text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <span className="text-4xl block mb-3">🐂</span>
          <p className="font-semibold">{isHi ? 'कोई पशु विज्ञापन नहीं मिला' : 'No livestock listings found'}</p>
          <p className="text-xs text-slate-400 mt-1">
            {isHi ? 'अपने क्षेत्र में पशु बेचने के लिए सबसे पहले विज्ञापन डालें!' : 'Be the first to list cattle for sale in your region!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((item, idx) => (
            <div
              key={item._id || idx}
              className="bg-white border border-slate-200 hover:border-amber-400 rounded-2xl overflow-hidden transition-all hover:shadow-md flex flex-col justify-between group"
            >
              <div>
                {/* Image Container with Fallback Styling */}
                <div className="w-full h-44 bg-secondary relative overflow-hidden flex items-center justify-center">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <ClipboardCheck className="w-8 h-8 text-muted-foreground/40" />
                  )}
                  <div className="absolute bottom-3 right-3 bg-amber-600 text-white font-black text-sm px-3.5 py-1.5 rounded-xl shadow-lg">
                    ₹{item.price}
                  </div>
                  <span className="absolute top-3 left-3 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-1 rounded-lg">
                    {isHi ? 'सत्यापित पशु' : 'Verified Cattle'}
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <h3 className="font-extrabold text-slate-900 line-clamp-1 text-sm">{item.title}</h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded shrink-0">
                      {item.breed || (isHi ? 'पशु' : 'Cattle')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">{item.description}</p>

                  <div className="grid grid-cols-2 gap-3 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isHi ? 'उम्र:' : 'Age:'} <strong>{item.age || (isHi ? '3-4 वर्ष' : '3-4 Yrs')}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{isHi ? 'स्थिति:' : 'Status:'} <strong>{lactationLabel(item.lactationStatus)}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-600 mb-1 font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isHi ? 'स्थान:' : 'Location:'} {item.location}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 border-t border-border/60 flex justify-between items-center gap-2 mt-2">
                <div className="flex items-center gap-2 flex-1">
                  <a
                    href={`tel:${item.contactPhone || '9876543210'}`}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors shadow-xs cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {isHi
                      ? `कॉल करें (${item.sellerName?.split(' ')[0] || 'विक्रेता'})`
                      : `Call (${item.sellerName?.split(' ')[0] || 'Seller'})`}
                  </a>
                  <QuickContactButtons
                    phone={item.contactPhone || '9876543210'}
                    serviceName={item.title}
                    providerName={item.sellerName}
                  />
                </div>

                {user && user.id === item.userId && (
                  <button
                    onClick={() => handleDelete(item._id)}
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

      {/* Post Listing Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <header className="flex justify-between items-center px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isHi ? 'पशु बेचने का विज्ञापन डालें' : 'Post Livestock / Cattle'}
              </h3>
              <button onClick={() => setIsOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </header>

            <form onSubmit={handleCreateSubmit} className="p-4 space-y-2.5 overflow-y-auto">
              <Input
                label={isHi ? 'विज्ञापन शीर्षक' : 'Listing Title'}
                placeholder={isHi ? 'जैसे शुद्ध साहीवाल गाय 12 लीटर दूध' : 'e.g. Pure Breed Sahiwal Cow 12 Liters Milk'}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />

              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  label={isHi ? 'कीमत (₹)' : 'Price (₹)'}
                  type="number"
                  placeholder={isHi ? 'जैसे 45000' : 'e.g. 45000'}
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
                <Input
                  label={isHi ? 'नस्ल / प्रकार' : 'Breed / Type'}
                  placeholder={isHi ? 'जैसे साहीवाल / मुर्रा' : 'e.g. Sahiwal / Murrah'}
                  value={formData.breed}
                  onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  label={isHi ? 'उम्र' : 'Age'}
                  placeholder={isHi ? 'जैसे 4 वर्ष' : 'e.g. 4 Years'}
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  required
                />
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    {isHi ? 'दूध की स्थिति' : 'Lactation Status'}
                  </label>
                  <select
                    value={formData.lactationStatus}
                    onChange={(e) => setFormData({ ...formData, lactationStatus: e.target.value })}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="Milking">{isHi ? 'दूध दे रही है' : 'Milking'}</option>
                    <option value="Dry">{isHi ? 'बिना दूध' : 'Dry'}</option>
                    <option value="Pregnant">{isHi ? 'गाभिन' : 'Pregnant'}</option>
                    <option value="Not Applicable">{isHi ? 'लागू नहीं' : 'Not Applicable'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Input
                  label={isHi ? 'गांव' : 'Village'}
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  required
                />
                <Input
                  label={isHi ? 'विक्रेता का नाम' : 'Seller Name'}
                  value={formData.sellerName}
                  onChange={(e) => setFormData({ ...formData, sellerName: e.target.value })}
                  required
                />
                <Input
                  label={isHi ? 'फ़ोन नंबर' : 'Phone'}
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  required
                />
              </div>

              {/* Image Upload Box */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  {isHi ? 'फोटो अपलोड करें (अनिवार्य)' : 'Upload Photo (Required)'}
                </label>
                <ImageUpload
                  images={imageUrls}
                  setImages={setImageUrls}
                  maxImages={1}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {isHi ? 'विवरण' : 'Description'}
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-amber-500 transition-colors h-20"
                  placeholder={isHi
                    ? 'प्रतिदिन दूध क्षमता, टीकाकरण, स्वास्थ्य स्थिति या नस्ल का विवरण लिखें...'
                    : 'Detail milk capacity per day, vaccine status, health status, or breeding details...'}
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button onClick={() => setIsOpen(false)} variant="cancel" type="button">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" isLoading={submitting} disabled={submitting}>
                  {isHi ? 'विज्ञापन पोस्ट करें' : 'Post Listing'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LivestockMarket;
