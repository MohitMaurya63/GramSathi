import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Search, MapPin, Phone, Plus, X, Trash2, Camera } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import QuickContactButtons from '../../components/common/QuickContactButtons';

const MarketplacePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemsList, setItemsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sell Product Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Agriculture',
    price: '',
    unit: '/quintal',
    location: user?.village || '',
    sellerName: user?.name || '',
    contactPhone: user?.phone || user?.mobile || '',
    description: '',
    imageUrl: '',
  });

  const categories = ['All', 'Agriculture', 'Machinery', 'Electronics', 'Others'];
  const postCategories = ['Agriculture', 'Machinery', 'Electronics', 'Others'];

  const fetchListings = async () => {
    try {
      setLoading(true);
      let url = `/marketplace?limit=40`;
      if (selectedCategory && selectedCategory !== 'All') {
        url += `&category=${encodeURIComponent(selectedCategory)}`;
      }
      if (search) {
        url += `&search=${encodeURIComponent(search)}`;
      }
      const response = await api.get(url);
      const raw = Array.isArray(response.data) ? response.data : (response.data?.data || []);
      const mapped = raw
        .filter((item) => item.category !== 'Livestock')
        .map((item) => ({
          id: item._id,
          userId: item.userId,
          title: item.title,
          price: item.price ? (String(item.price).startsWith('₹') ? item.price : `₹${item.price}`) : '₹—',
          unit: item.unit || '',
          location: item.location || 'Local Village',
          imageUrl: item.imageUrl || '',
          category: item.category || 'Agriculture',
          seller: item.sellerName || 'Local Seller',
          phone: item.contactPhone || '',
          description: item.description || '',
        }));
      setItemsList(mapped);
    } catch (err) {
      console.error('Failed to load marketplace listings:', err);
      setItemsList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [selectedCategory, search]);

  const handleOpenSellModal = () => {
    if (!isAuthenticated) {
      toast('Please log in to post a product in Gram Bazaar.');
      navigate('/login');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      location: prev.location || user?.village || '',
      sellerName: prev.sellerName || user?.name || '',
      contactPhone: prev.contactPhone || user?.phone || user?.mobile || '',
    }));
    setIsModalOpen(true);
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Please select an image smaller than 3MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, imageUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.price.trim()) {
      toast.error('Please enter product title and price.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/marketplace', {
        title: formData.title.trim(),
        category: formData.category,
        price: formData.price.trim(),
        unit: formData.unit.trim(),
        location: formData.location.trim(),
        sellerName: formData.sellerName.trim(),
        contactPhone: formData.contactPhone.trim(),
        description: formData.description.trim(),
        imageUrl: formData.imageUrl,
      });
      toast.success('Product listed live in Gram Bazaar!');
      setIsModalOpen(false);
      setFormData({
        title: '',
        category: 'Agriculture',
        price: '',
        unit: '/quintal',
        location: user?.village || '',
        sellerName: user?.name || '',
        contactPhone: user?.phone || user?.mobile || '',
        description: '',
        imageUrl: '',
      });
      fetchListings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post product.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/marketplace/${id}`);
      toast.success('Listing deleted.');
      if (selectedItem?.id === id) setSelectedItem(null);
      fetchListings();
    } catch {
      toast.error('Could not delete listing.');
    }
  };

  const handleContact = (sellerName, phone) => {
    toast.success(`${t('marketplacePage.sellerDetails')}: ${sellerName} — ${phone || 'Contact via listing'}`);
  };

  const filteredItems = itemsList.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const currentUserId = user?.id || user?._id;

  return (
    <div className="space-y-3 text-left">
      {/* Compact Filter, Search & Sell Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-card p-3 rounded-2xl border border-border shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-secondary text-muted-foreground hover:text-foreground border border-border/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              placeholder="Search products..."
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-background text-xs text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <Button
            size="sm"
            onClick={handleOpenSellModal}
            className="flex items-center gap-1 text-xs shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Sell Product
          </Button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="bg-card rounded-2xl border border-border p-3.5 animate-pulse space-y-2.5">
                <div className="w-full aspect-[16/9] bg-slate-200 dark:bg-slate-800 rounded-xl" />
                <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              </div>
            ))
          ) : filteredItems.length === 0 ? (
            <div className="col-span-full text-center py-12 px-4 bg-card rounded-2xl border border-dashed border-border space-y-2">
              <ShoppingBag className="w-7 h-7 mx-auto text-muted-foreground/50" />
              <p className="text-xs font-bold text-foreground">No live marketplace listings yet</p>
              <p className="text-[11px] text-muted-foreground">Be the first in your village to list crops, seeds, or equipment.</p>
              <Button size="sm" onClick={handleOpenSellModal} className="text-xs mt-1">
                <Plus className="w-3.5 h-3.5 mr-1" /> Post Your First Product
              </Button>
            </div>
          ) : (
            filteredItems.map((item) => (
              <article
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className={`bg-card rounded-2xl border shadow-xs overflow-hidden hover:border-primary/50 transition-all cursor-pointer flex flex-col ${
                  selectedItem?.id === item.id ? 'border-primary ring-1 ring-primary/20' : 'border-border'
                }`}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full aspect-[16/9] object-cover border-b border-border/50"
                  />
                ) : (
                  <div className="w-full aspect-[16/9] bg-secondary/70 border-b border-border/50 flex items-center justify-center text-muted-foreground">
                    <ShoppingBag className="w-7 h-7 opacity-40" />
                  </div>
                )}
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 uppercase">
                        {item.category}
                      </span>
                      {currentUserId && String(item.userId) === String(currentUserId) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item.id);
                          }}
                          className="p-1 text-muted-foreground hover:text-rose-600 rounded cursor-pointer"
                          title="Delete Listing"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <h2 className="font-bold text-xs text-foreground mt-1.5 line-clamp-1">{item.title}</h2>
                    <div className="text-sm font-black text-primary mt-0.5">
                      {item.price} <span className="text-[10px] text-muted-foreground font-medium">{item.unit}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-muted-foreground font-semibold pt-2 border-t border-border/50 gap-2">
                    <span className="flex items-center gap-0.5 truncate">
                      <MapPin className="w-3 h-3 shrink-0" /> {item.location}
                    </span>
                    <div onClick={(e) => e.stopPropagation()}>
                      <QuickContactButtons phone={item.phone} serviceName={item.title} providerName={item.seller} />
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Right Details Panel */}
        <div className="lg:col-span-1 lg:sticky lg:top-16">
          {selectedItem ? (
            <div className="bg-card rounded-2xl border border-border shadow-xs p-4 space-y-3">
              {selectedItem.imageUrl && (
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  className="w-full aspect-[16/9] object-cover rounded-xl border border-border"
                />
              )}
              <div className="flex justify-between items-center text-[10px] font-bold uppercase">
                <span className="text-primary bg-primary/10 px-2 py-0.5 rounded">{selectedItem.category}</span>
                <span className="flex items-center gap-0.5 text-muted-foreground">
                  <MapPin className="w-3 h-3" /> {selectedItem.location}
                </span>
              </div>
              <h2 className="text-sm font-extrabold text-foreground leading-snug">{selectedItem.title}</h2>
              <div className="text-base font-black text-primary pb-2 border-b border-border/60">
                {selectedItem.price} <span className="text-[11px] text-muted-foreground font-medium">{selectedItem.unit}</span>
              </div>
              {selectedItem.description && (
                <p className="text-xs text-muted-foreground leading-relaxed">{selectedItem.description}</p>
              )}
              <div className="flex items-center justify-between text-xs pt-2 border-t border-border/60">
                <span className="text-muted-foreground">Seller:</span>
                <span className="font-bold text-foreground">{selectedItem.seller}</span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${String(selectedItem.phone || '').replace(/\D/g, '')}`}
                  onClick={() => handleContact(selectedItem.seller, selectedItem.phone)}
                  className="flex-1 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" /> Call Seller
                </a>
                <QuickContactButtons
                  phone={selectedItem.phone}
                  serviceName={selectedItem.title}
                  providerName={selectedItem.seller}
                />
              </div>
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">
              <ShoppingBag className="w-7 h-7 mx-auto mb-2 opacity-40" />
              <p className="text-xs font-semibold">Select any product card to view details & contact the seller.</p>
            </div>
          )}
        </div>
      </div>

      {/* Sell Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/60">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-md w-full p-4 space-y-3 max-h-[90vh] overflow-y-auto thin-scrollbar">
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <h3 className="text-sm font-extrabold text-foreground">Sell Product in Gram Bazaar</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-accent text-muted-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostSubmit} className="space-y-2.5">
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Product Title</label>
                <input
                  type="text"
                  placeholder="e.g. Organic Wheat (Sharbati Gehu) 20 Qtl"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-2 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                  >
                    {postCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="2450"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Unit</label>
                  <input
                    type="text"
                    placeholder="/quintal"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Village / Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Gonda, UP"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Quality, quantity available, pickup details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-secondary hover:bg-accent border border-border text-xs font-bold text-foreground cursor-pointer transition-colors">
                  <Camera className="w-3.5 h-3.5 text-primary" />
                  <span>{formData.imageUrl ? 'Change Product Photo' : 'Add Product Photo (Optional)'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
                </label>
                {formData.imageUrl && (
                  <img src={formData.imageUrl} alt="Preview" className="mt-2 w-full h-28 object-cover rounded-xl border border-border" />
                )}
              </div>

              <Button type="submit" isLoading={submitting} disabled={submitting} className="w-full py-2 text-xs font-bold">
                Publish Product Live
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketplacePage;
