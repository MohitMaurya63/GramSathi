import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { FileCheck2, FileText, ChevronRight, RefreshCw, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLocationContext } from '../../context/LocationContext';

const SchemeChecker = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { state: activeState, statesList, loadingStates } = useLocationContext();
  const [formData, setFormData] = useState({
    state: activeState || '',
    gender: 'Male',
    income: '',
    landSize: '',
    category: 'General',
  });
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);

  const categoriesList = [
    { value: 'General', labelEn: 'General', labelHi: 'सामान्य (General)' },
    { value: 'OBC', labelEn: 'OBC', labelHi: 'ओबीसी (OBC)' },
    { value: 'SC', labelEn: 'SC', labelHi: 'अनुसूचित जाति (SC)' },
    { value: 'ST', labelEn: 'ST', labelHi: 'अनुसूचित जनजाति (ST)' },
  ];

  useEffect(() => {
    document.title = isHi ? 'योजना पात्रता जांच | ग्रामसाथी' : 'Scheme Eligibility Checker | GramSathi';
  }, [isHi]);

  useEffect(() => {
    if (!formData.state && activeState) {
      setFormData((prev) => ({ ...prev, state: activeState }));
    }
  }, [activeState, formData.state]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleCheck = async (e) => {
    e.preventDefault();
    if (!formData.income || !formData.landSize) {
      toast.error(isHi ? 'कृपया वार्षिक आय और भूमि का क्षेत्रफल दर्ज करें।' : 'Please enter annual income and land size.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.get('/schemes?limit=200');
      const allSchemes = Array.isArray(response.data)
        ? response.data
        : (response.data?.data || response.data?.schemes || []);

      const incomeNum = parseFloat(formData.income);
      const landNum = parseFloat(formData.landSize);
      const stateLower = (formData.state || '').toLowerCase();

      const matched = allSchemes.filter((scheme) => {
        const desc = (scheme.description || '').toLowerCase();
        const elig = (scheme.eligibility || '').toLowerCase();
        const combined = `${desc} ${elig}`;

        if (
          scheme.state &&
          scheme.state.toLowerCase() !== 'all' &&
          !scheme.state.toLowerCase().includes(stateLower)
        ) {
          return false;
        }
        if (incomeNum > 300000 && (combined.includes('bpl') || combined.includes('below poverty line'))) {
          return false;
        }
        if (landNum > 10 && (combined.includes('marginal farmer') || combined.includes('small farmer'))) {
          return false;
        }
        return true;
      });

      setResults(matched);
      if (matched.length > 0) {
        toast.success(
          isHi
            ? `आपकी प्रोफ़ाइल से ${matched.length} योजना${matched.length !== 1 ? 'एं' : ''} मेल खाती हैं!`
            : `${matched.length} scheme${matched.length !== 1 ? 's' : ''} matched your profile!`
        );
      } else {
        toast(isHi ? 'आपके मानदंडों से मेल खाने वाली कोई लाइव योजना नहीं मिली।' : 'No matching live schemes found for your criteria.');
      }
    } catch (err) {
      console.error('Scheme checker error:', err);
      toast.error(isHi ? 'सर्वर से लाइव योजनाएं प्राप्त करने में विफल।' : 'Failed to fetch live schemes from server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 text-left">
      {/* Unified Compact Header */}
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'योजना पात्रता जांच' : 'Scheme Eligibility Checker'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'राज्य और केंद्र सरकार की लाइव योजनाओं से मिलान करने के लिए अपना कृषि विवरण दर्ज करें'
                : 'Enter your farming details to match live state & central government schemes'}
            </p>
          </div>
        </div>
        <Link
          to="/schemes"
          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
        >
          {isHi ? 'सभी योजनाएं देखें' : 'Browse All Schemes'} <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        {/* Sticky Compact Form Panel (4 cols) */}
        <form onSubmit={handleCheck} className="lg:col-span-4 lg:sticky lg:top-16 bg-card border border-border rounded-2xl p-3.5 shadow-xs space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-foreground border-b border-border/60 pb-2">
            {isHi ? 'किसान विवरण दर्ज करें' : 'Enter Farmer Details'}
          </h2>

          <div>
            <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
              {isHi ? 'राज्य' : 'State'}
            </label>
            <select
              name="state"
              value={formData.state}
              onChange={handleChange}
              disabled={loadingStates}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
            >
              {loadingStates ? (
                <option value="">{isHi ? 'राज्य लोड हो रहे हैं...' : 'Loading states...'}</option>
              ) : (
                statesList.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
              {isHi ? 'लिंग' : 'Gender'}
            </label>
            <div className="flex bg-secondary p-1 rounded-xl gap-1">
              {[
                { value: 'Male', labelEn: 'Male', labelHi: 'पुरुष' },
                { value: 'Female', labelEn: 'Female', labelHi: 'महिला' },
              ].map((genderOpt) => (
                <button
                  key={genderOpt.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, gender: genderOpt.value })}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    formData.gender === genderOpt.value
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {isHi ? genderOpt.labelHi : genderOpt.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
                {isHi ? 'वार्षिक आय (₹)' : 'Annual Income (₹)'}
              </label>
              <input
                name="income"
                type="number"
                value={formData.income}
                onChange={handleChange}
                placeholder={isHi ? 'जैसे 70000' : 'e.g. 70000'}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
                {isHi ? 'भूमि (एकड़)' : 'Land (Acres)'}
              </label>
              <input
                name="landSize"
                type="number"
                step="0.1"
                value={formData.landSize}
                onChange={handleChange}
                placeholder={isHi ? 'जैसे 2.5' : 'e.g. 2.5'}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">
              {isHi ? 'वर्ग' : 'Category'}
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
            >
              {categoriesList.map((c) => (
                <option key={c.value} value={c.value}>{isHi ? c.labelHi : c.labelEn}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
          >
            {loading ? (isHi ? 'योजनाएं जांची जा रही हैं...' : 'Checking Schemes...') : (isHi ? 'पात्रता जांचें' : 'Check Eligibility')}
          </button>
        </form>

        {/* Results Panel (8 cols) */}
        <div className="lg:col-span-8">
          {results ? (
            <div className="bg-card border border-border rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex justify-between items-center border-b border-border/60 pb-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
                  {isHi ? `मेल खाती लाइव योजनाएं (${results.length})` : `Matched Live Schemes (${results.length})`}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setResults(null);
                    setFormData((prev) => ({ ...prev, gender: 'Male', income: '', landSize: '', category: 'General' }));
                  }}
                  className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> {isHi ? 'रीसेट करें' : 'Reset'}
                </button>
              </div>

              {results.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground bg-secondary/40 rounded-xl border border-dashed border-border">
                  <p className="text-xs font-bold text-foreground">{isHi ? 'कोई मेल खाती योजना नहीं मिली' : 'No matching schemes found'}</p>
                  <p className="text-[11px] mt-0.5">{isHi ? 'अपनी आय या भूमि के क्षेत्रफल के मानदंड बदलकर प्रयास करें।' : 'Try adjusting your income or land size criteria.'}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {results.map((scheme) => (
                    <div
                      key={scheme._id}
                      className="border border-border hover:border-emerald-500/40 rounded-xl p-3 transition-colors space-y-2 flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-extrabold text-foreground leading-snug">{scheme.title}</h4>
                        <span className="text-[9px] font-bold uppercase bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full shrink-0">
                          {scheme.department || (isHi ? 'कृषि' : 'Agriculture')}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">{scheme.description}</p>
                      {scheme.eligibility && (
                        <div className="p-2 bg-secondary/50 rounded-lg text-[11px] text-muted-foreground">
                          <strong className="text-foreground">{isHi ? 'पात्रता:' : 'Eligibility:'}</strong> {scheme.eligibility}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                        {scheme.benefits ? (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {scheme.benefits}
                          </span>
                        ) : <span />}
                        <a
                          href={scheme.applicationLink || `/schemes/${scheme._id}`}
                          target={scheme.applicationLink?.startsWith('http') ? '_blank' : '_self'}
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-emerald-600 hover:underline inline-flex items-center gap-0.5"
                        >
                          {isHi ? 'आवेदन करें' : 'Apply'} <ChevronRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[260px]">
              <FileText className="w-10 h-10 text-muted-foreground/40 mb-2" />
              <h3 className="text-xs font-extrabold text-foreground">{isHi ? 'अपनी पात्रता जांचें' : 'Check Your Eligibility'}</h3>
              <p className="text-[11px] text-muted-foreground max-w-sm mt-1 leading-relaxed">
                {isHi
                  ? 'लाइव सरकारी योजनाओं से मिलान करने के लिए बाईं ओर अपना राज्य, आय और भूमि का विवरण भरें।'
                  : 'Fill your state, income, and land holding details on the left to match with live government schemes.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SchemeChecker;
