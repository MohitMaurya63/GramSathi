import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import ImageUpload from '../../components/common/ImageUpload';
import { Plus, MapPin, Phone, User, Image as ImageIcon, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useTranslation } from 'react-i18next';

const LostFoundList = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [filterType, setFilterType] = useState('all');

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

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{isHi ? 'खोया और पाया' : 'Lost & Found'}</h1>
          <p className="text-slate-500 mt-1">{isHi ? 'अपने समुदाय की खोई हुई वस्तुएं ढूंढने में मदद करें' : 'Help your community recover lost items'}</p>
        </div>
        <Button onClick={() => setOpenModal(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          {isHi ? 'रिपोर्ट दर्ज करें' : 'Report Item'}
        </Button>
      </div>

      <div className="flex gap-2 mb-8 bg-slate-100 p-1.5 rounded-xl w-fit">
        <button 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === 'all' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'}`}
          onClick={() => setFilterType('all')}
        >
          {isHi ? 'सभी' : 'All'}
        </button>
        <button 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === 'lost' ? 'bg-rose-500 shadow-sm text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'}`}
          onClick={() => setFilterType('lost')}
        >
          {isHi ? 'खोई हुई वस्तुएं' : 'Lost Items'}
        </button>
        <button 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === 'found' ? 'bg-emerald-500 shadow-sm text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'}`}
          onClick={() => setFilterType('found')}
        >
          {isHi ? 'मिली हुई वस्तुएं' : 'Found Items'}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-sky-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {reports.map((report) => (
            <article key={report._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col group">
              <div className="h-48 bg-slate-100 relative overflow-hidden">
                {report.images && report.images.length > 0 ? (
                  <img 
                    src={report.images[0]} 
                    alt={report.title} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                    <ImageIcon className="w-10 h-10 mb-2 opacity-50" />
                    <span className="text-sm font-medium">{isHi ? 'कोई तस्वीर नहीं' : 'No Image'}</span>
                  </div>
                )}
                <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md ${
                  report.type === 'lost' 
                    ? 'bg-rose-500/90 text-white' 
                    : 'bg-emerald-500/90 text-white'
                }`}>
                  {report.type === 'lost' ? (isHi ? 'खोया' : 'lost') : (isHi ? 'मिला' : 'found')}
                </div>
              </div>
              
              <div className="p-5 flex-1 flex flex-col">
                <h2 className="text-lg font-bold text-slate-900 mb-2 line-clamp-1">{report.title}</h2>
                <p className="text-sm text-slate-600 line-clamp-2 mb-4 flex-1">
                  {report.description}
                </p>
                
                <div className="space-y-2 pt-4 border-t border-slate-100 text-sm">
                  <div className="flex items-center text-slate-700">
                    <MapPin className="w-4 h-4 mr-2 text-slate-400 shrink-0" />
                    <span className="truncate">{report.location}</span>
                  </div>
                  <div className="flex items-center text-slate-700">
                    <User className="w-4 h-4 mr-2 text-slate-400 shrink-0" />
                    <span className="truncate">{report.contactName}</span>
                  </div>
                  <div className="flex items-center text-slate-700 font-medium">
                    <Phone className="w-4 h-4 mr-2 text-slate-400 shrink-0" />
                    <span className="truncate">{report.contactNumber}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
          {reports.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-2xl border border-dashed border-slate-300">
              <p>{isHi ? 'कोई रिपोर्ट नहीं मिली।' : 'No reports found.'}</p>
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
