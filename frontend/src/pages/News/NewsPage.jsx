import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Newspaper, MapPin, RefreshCw, ExternalLink, Search, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import { useLocationContext } from '../../context/LocationContext';

const NewsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    state: selectedState,
    district: selectedDistrict,
    statesList,
    districtsList,
    setState: setSelectedState,
    setDistrict: setSelectedDistrict,
  } = useLocationContext();

  const [selectedNews, setSelectedNews] = useState(null);
  const [newsItems, setNewsItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchNews = async (districtName) => {
    try {
      setLoading(true);
      const res = await api.get(`/news/district?district=${encodeURIComponent(districtName || '')}&state=${encodeURIComponent(selectedState || '')}&limit=30`);
      if (res.data?.data && res.data.data.length > 0) {
        setNewsItems(res.data.data);
        setSelectedNews(res.data.data[0]);
      } else {
        setNewsItems([]);
        setSelectedNews(null);
      }
    } catch (err) {
      console.error('Failed to load district news feed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews(selectedDistrict);
  }, [selectedDistrict]);

  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.style.display = 'none';
  };

  const filteredNews = newsItems.filter(item =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.source.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-3 text-left">
      {/* Unified Compact Header with Live District Selector */}
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shrink-0">
            <Newspaper className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              District Live News & Updates (जिला समाचार)
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Real-time district news, agricultural guidelines, and local updates
            </p>
          </div>
        </div>

        {/* State + District Selector & Refresh */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none cursor-pointer"
          >
            {statesList.length > 0 ? statesList.map((s) => (
              <option key={s} value={s}>{s}</option>
            )) : <option value={selectedState}>{selectedState}</option>}
          </select>

          <div className="relative flex items-center shrink-0">
            <MapPin className="w-3.5 h-3.5 text-primary absolute left-2.5 pointer-events-none" />
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="pl-8 pr-7 py-1.5 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none cursor-pointer appearance-none"
            >
              {districtsList.length > 0 ? districtsList.map((d) => (
                <option key={d} value={d}>{d}</option>
              )) : <option value={selectedDistrict}>{selectedDistrict}</option>}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 pointer-events-none" />
          </div>

          <button
            onClick={() => fetchNews(selectedDistrict)}
            className="p-2 bg-secondary hover:bg-accent text-foreground rounded-xl border border-border transition-colors cursor-pointer"
            title="Refresh News"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder={`Search live news in ${selectedDistrict}...`}
          className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Main Grid: Left News Cards | Right Detailed Article */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left List (1 col, independent smooth scroll) */}
        <div className="space-y-3 md:max-h-[72vh] md:overflow-y-auto md:pr-1.5">
          {loading ? (
            <p className="text-xs text-slate-400 py-8 text-center">Loading live news feed...</p>
          ) : filteredNews.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200">
              <p className="text-xs text-slate-500 font-bold">No news found for {selectedDistrict}</p>
            </div>
          ) : (
            filteredNews.map((item, idx) => (
              <div
                key={idx}
                onClick={() => setSelectedNews(item)}
                className={`p-3.5 bg-white dark:bg-slate-900 border rounded-2xl transition-all cursor-pointer flex gap-3 items-start ${
                  selectedNews?.title === item.title
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                }`}
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    onError={handleImageError}
                    className="w-20 aspect-[16/9] object-cover rounded-xl border border-slate-100 shrink-0"
                  />
                )}
                <div className="space-y-1 min-w-0 flex-1">
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
                    {item.title}
                  </h4>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                    <span className="truncate">{item.source}</span>
                    <span>{item.time}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Article Viewer (2 cols) */}
        <div className="md:col-span-2">
          {selectedNews ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 sticky top-6">
              {selectedNews.imageUrl && (
                <div className="w-full h-64 rounded-2xl overflow-hidden bg-slate-950">
                  <img
                    src={selectedNews.imageUrl}
                    alt={selectedNews.title}
                    onError={handleImageError}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                  <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-full">
                    📍 {selectedNews.district || selectedDistrict} District
                  </span>
                  <span>Published: {selectedNews.time}</span>
                </div>

                <h2 className="text-xl font-black text-slate-900 dark:text-white leading-snug">
                  {selectedNews.title}
                </h2>

                {selectedNews.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedNews.description}
                  </p>
                )}

                <div className="text-xs text-slate-500 font-bold border-y border-slate-100 dark:border-slate-800 py-2.5 flex items-center justify-between">
                  <span>Source / Reporter: <strong>{selectedNews.source}</strong></span>
                  {selectedNews.link && selectedNews.link !== '#' && (
                    <a
                      href={selectedNews.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:underline flex items-center gap-1 font-black"
                    >
                      Read Full Publisher Article <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-16 text-center bg-slate-50 dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200">
              <Newspaper className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-600">Select an article on the left to read full news</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsPage;
