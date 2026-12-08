import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { fetchSchemes } from '../../redux/schemeSlice';
import { useNavigate } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { Calendar, Building, ChevronRight, Bookmark, BookmarkCheck } from 'lucide-react';
import api from '../../api/axios';

const SchemeList = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { schemes, loading } = useSelector((state) => state.schemes);
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [savedIds, setSavedIds] = useState([]);

  useEffect(() => {
    dispatch(fetchSchemes({ department, search }));
  }, [dispatch, department, search]);

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/schemes/saved').then(res => {
        setSavedIds(res.data.map(s => typeof s === 'string' ? s : s._id));
      }).catch(err => console.error(err));
    }
  }, [isAuthenticated]);

  const toggleBookmark = async (e, id) => {
    e.stopPropagation();
    if (!isAuthenticated) return navigate('/login');
    try {
      await api.post(`/schemes/${id}/bookmark`);
      setSavedIds(prev => prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]);
    } catch (error) {
      console.error('Failed to toggle bookmark', error);
    }
  };

  return (
    <div className="space-y-3">
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
            <Building className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'सरकारी योजनाएं' : 'Government Schemes'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi ? 'केंद्र और राज्य सरकार की लाइव वित्तीय सहायता योजनाएं' : 'Live central & state financial assistance programs'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
          <input
            placeholder={isHi ? 'योजना खोजें...' : 'Search schemes...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-44 px-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              placeholder={isHi ? 'विभाग...' : 'Department...'}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full sm:w-36 px-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <Button size="sm" className="text-xs" onClick={() => dispatch(fetchSchemes({ department, search }))}>
              {isHi ? 'खोजें' : 'Search'}
            </Button>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-sky-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {schemes.map((scheme) => (
            <article key={scheme._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col hover:border-sky-200 hover:shadow-md transition-all group">
              <div className="p-6 flex-1 relative">
                <div className="flex justify-between items-start mb-4">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                    <Building className="w-3.5 h-3.5" />
                    {scheme.department || (isHi ? 'सामान्य' : 'General')}
                  </div>
                  <button
                    onClick={(e) => toggleBookmark(e, scheme._id)}
                    className="p-1.5 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-full transition-colors z-10"
                    title={savedIds.includes(scheme._id) ? (isHi ? 'बुकमार्क हटाएं' : 'Remove Bookmark') : (isHi ? 'योजना सहेजें' : 'Save Scheme')}
                  >
                    {savedIds.includes(scheme._id) ? <BookmarkCheck className="w-5 h-5 text-sky-500" /> : <Bookmark className="w-5 h-5" />}
                  </button>
                </div>

                <h2 className="text-xl font-bold text-slate-900 mb-3 line-clamp-2 group-hover:text-sky-600 transition-colors cursor-pointer" onClick={() => navigate(`/schemes/${scheme._id}`, { state: { scheme } })}>
                  {scheme.title}
                </h2>

                <p className="text-slate-600 text-sm leading-relaxed mb-6 line-clamp-3">
                  {scheme.description}
                </p>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between rounded-b-2xl">
                <div className="flex items-center text-sm font-medium text-rose-600">
                  <Calendar className="w-4 h-4 mr-1.5" />
                  {isHi ? 'अंतिम तिथि:' : 'Deadline:'} {scheme.deadline ? new Date(scheme.deadline).toLocaleDateString(isHi ? 'hi-IN' : undefined) : (isHi ? 'लागू नहीं' : 'N/A')}
                </div>

                <button
                  onClick={() => navigate(`/schemes/${scheme._id}`, { state: { scheme } })}
                  className="flex items-center text-sm font-bold text-sky-600 hover:text-sky-700"
                >
                  {isHi ? 'विवरण देखें' : 'View Details'} <ChevronRight className="w-4 h-4 ml-1" />
                </button>
              </div>
            </article>
          ))}
          {schemes.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-2xl border border-dashed border-slate-300">
              <p>{isHi ? 'आपके मानदंडों से मेल खाने वाली कोई सक्रिय योजना नहीं मिली।' : 'No active schemes found matching your criteria.'}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SchemeList;
