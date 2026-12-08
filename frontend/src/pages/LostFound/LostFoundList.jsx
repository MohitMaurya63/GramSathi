import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import ImageUpload from '../../components/common/ImageUpload';
import { Plus, MapPin, Phone, User, Image as ImageIcon, X, Search } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useTranslation } from 'react-i18next';

const LostFoundList = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchReports = async () => {
    try {
      const endpoint = filterType === 'all' ? '/lost-found' : `/lost-found?type=${filterType}`;
      const response = await api.get(endpoint);
      setReports(response.data.data || response.data);
    } catch (err) {
      toast.error(isHi ? 'रिपोर्ट लोड करने में विफल' : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filterType]);

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);
      const payload = { ...data, images, date: new Date().toISOString() };
      await api.post('/lost-found', payload);
      toast.success(isHi ? 'रिपोर्ट सफलतापूर्वक सबमिट हो गई' : 'Report submitted successfully');
      setOpenModal(false);
      reset();
      setImages([]);
      fetchReports();
    } catch (err) {
      toast.error(isHi ? 'रिपोर्ट सबमिट करने में विफल' : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) =>
      `${r.title} ${r.description} ${r.location} ${r.category || ''}`.toLowerCase().includes(q)
    );
  }, [reports, searchQuery]);

  return (
    <div className="space-y-3">
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shrink-0">
            <Search className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">{isHi ? 'खोया और पाया' : 'Lost & Found'}</h1>
            <p className="text-[11px] text-muted-foreground">{isHi ? 'अपने समुदाय की खोई हुई वस्तुएं ढूंढने में मदद करें' : 'Help your community recover lost & found items'}</p>
          </div>
        </div>
        <Button onClick={() => setOpenModal(true)} size="sm" className="flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          {isHi ? 'रिपोर्ट दर्ज करें' : 'Report Item'}
        </Button>
      </header>

      <div className="bg-card rounded-2xl border border-border p-2.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex gap-1.5 bg-secondary p-1 rounded-xl w-fit">
          <button
            type="button"
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'all' ? 'bg-card shadow-xs text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => setFilterType('all')}
          >
            {isHi ? 'सभी' : 'All'}
          </button>
          <button
            type="button"
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'lost' ? 'bg-rose-600 shadow-xs text-white' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => setFilterType('lost')}
          >
            {isHi ? 'खोई हुई' : 'Lost Items'}
          </button>
          <button
            type="button"
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'found' ? 'bg-emerald-600 shadow-xs text-white' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => setFilterType('found')}
          >
            {isHi ? 'मिली हुई' : 'Found Items'}
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isHi ? 'वस्तु या जगह खोजें...' : 'Search item or location...'}
            className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-9 w-9 border-4 border-border border-t-emerald-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredReports.map((report) => (
            <article key={report._id} className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden hover:border-emerald-500/40 transition-all flex flex-col group">
              <div className="h-40 bg-gradient-to-br from-amber-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 relative overflow-hidden">
                {report.images && report.images.length > 0 ? (
                  <img
                    src={report.images[0]}
                    alt={report.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                    <ImageIcon className="w-8 h-8 mb-1.5 opacity-45" />
                    <span className="text-xs font-semibold">{report.category || (isHi ? 'कोई तस्वीर नहीं' : 'No Image')}</span>
                  </div>
                )}
                <div className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md ${
                  report.type === 'lost'
                    ? 'bg-rose-600/90 text-white'
                    : 'bg-emerald-600/90 text-white'
                }`}>
                  {report.type === 'lost' ? (isHi ? 'खोया' : 'Lost') : (isHi ? 'मिला' : 'Found')}
                </div>
              </div>

              <div className="p-3.5 flex-1 flex flex-col">
                <h2 className="text-sm font-extrabold text-foreground mb-1 line-clamp-1">{report.title}</h2>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">
                  {report.description}
                </p>

                <div className="space-y-1.5 pt-2.5 border-t border-border/60 text-xs">
                  <div className="flex items-center text-foreground/85">
                    <MapPin className="w-3.5 h-3.5 mr-1.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate">{report.location}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center text-muted-foreground min-w-0">
                      <User className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span className="truncate text-[11px] font-semibold">{report.contactName}</span>
                    </div>
                    {report.contactNumber && (
                      <a
                        href={`tel:${report.contactNumber}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 transition-colors"
                      >
                        <Phone className="w-3 h-3" /> {isHi ? 'कॉल करें' : 'Call'}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
          {filteredReports.length === 0 && (
            <div className="col-span-full py-10 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
              <p className="text-xs font-semibold">{isHi ? 'कोई रिपोर्ट नहीं मिली।' : 'No reports found.'}</p>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setOpenModal(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden relative z-10">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">{isHi ? 'वस्तु की रिपोर्ट करें' : 'Report an Item'}</h2>
              <button
                onClick={() => setOpenModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-4 overflow-y-auto space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'प्रकार' : 'Type'}</label>
                  <select
                    {...register('type', { required: true })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500/30 focus:outline-none bg-white dark:bg-slate-800"
                  >
                    <option value="lost">{isHi ? 'खोया हुआ' : 'Lost'}</option>
                    <option value="found">{isHi ? 'मिला हुआ' : 'Found'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'श्रेणी' : 'Category'}</label>
                  <input
                    type="text"
                    {...register('category')}
                    placeholder={isHi ? 'जैसे: पर्स, मवेशी' : 'e.g. Wallet, Livestock'}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'शीर्षक' : 'Title'}</label>
                  <input
                    type="text"
                    {...register('title', { required: true })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  />
                  {errors.title && <p className="mt-0.5 text-[10px] text-rose-500">{isHi ? 'शीर्षक आवश्यक है' : 'Title is required'}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'विवरण' : 'Description'}</label>
                  <textarea
                    rows={2}
                    {...register('description', { required: true })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/30 focus:outline-none resize-none"
                  />
                  {errors.description && <p className="mt-0.5 text-[10px] text-rose-500">{isHi ? 'विवरण आवश्यक है' : 'Description is required'}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'स्थान (जहाँ खोया/मिला)' : 'Location (Where lost/found)'}</label>
                  <input
                    type="text"
                    {...register('location', { required: true })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  />
                  {errors.location && <p className="mt-0.5 text-[10px] text-rose-500">{isHi ? 'स्थान आवश्यक है' : 'Location is required'}</p>}
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'संपर्क व्यक्ति का नाम' : 'Contact Name'}</label>
                  <input
                    type="text"
                    {...register('contactName', { required: true })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  />
                  {errors.contactName && <p className="mt-0.5 text-[10px] text-rose-500">{isHi ? 'संपर्क नाम आवश्यक है' : 'Contact name is required'}</p>}
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'संपर्क नंबर' : 'Contact Number'}</label>
                  <input
                    type="text"
                    {...register('contactNumber', { required: true })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                  />
                  {errors.contactNumber && <p className="mt-0.5 text-[10px] text-rose-500">{isHi ? 'संपर्क नंबर आवश्यक है' : 'Contact number is required'}</p>}
                </div>

                <div className="sm:col-span-2 pt-1">
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{isHi ? 'तस्वीरें अपलोड करें' : 'Upload Images'}</label>
                  <ImageUpload images={images} setImages={setImages} maxImages={3} />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <Button 
                  variant="secondary"
                  type="button" 
                  onClick={() => setOpenModal(false)}
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button 
                  type="submit" 
                  isLoading={submitting}
                >
                  {isHi ? 'रिपोर्ट सबमिट करें' : 'Submit Report'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LostFoundList;
