import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import MapViewer from '../../components/common/MapViewer';
import { MapPin, Navigation, Loader2, Search, ChevronDown, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const DEFAULT_COORDS = { lat: 27.133, lng: 81.961 }; // Gonda, UP fallback

const NearbyServices = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [location, setLocation] = useState(null);
  const [usingFallbackLoc, setUsingFallbackLoc] = useState(false);
  const [services, setServices] = useState([]);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const [expandedRadius, setExpandedRadius] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Request location (falls back to default district center if GPS denied/unavailable)
  const getUserLocation = () => {
    setLoading(true);
    if (!navigator.geolocation) {
      setUsingFallbackLoc(true);
      setLocation(DEFAULT_COORDS);
      fetchNearbyServices(DEFAULT_COORDS.lat, DEFAULT_COORDS.lng, activeFilter);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUsingFallbackLoc(false);
        setLocation({ lat: latitude, lng: longitude });
        fetchNearbyServices(latitude, longitude, activeFilter);
        updateUserBackendLocation(latitude, longitude);
      },
      () => {
        setUsingFallbackLoc(true);
        setLocation(DEFAULT_COORDS);
        fetchNearbyServices(DEFAULT_COORDS.lat, DEFAULT_COORDS.lng, activeFilter);
      },
      { timeout: 6000 }
    );
  };

  const updateUserBackendLocation = async (lat, lng) => {
    try {
      await api.put('/auth/location', { latitude: lat, longitude: lng });
    } catch (e) {
      console.error('Failed to sync location with backend');
    }
  };

  const fetchNearbyServices = async (lat, lng, type = '') => {
    try {
      setLoading(true);
      setExpandedRadius(false);
      const typeParam = type && type !== 'All' ? `&serviceType=${type}` : '';
      const res = await api.get(`/search/nearby?latitude=${lat}&longitude=${lng}&radius=20${typeParam}`);
      let list = res.data?.data || [];
      if (list.length === 0) {
        const wideRes = await api.get(`/search/nearby?latitude=${lat}&longitude=${lng}&radius=250${typeParam}`);
        list = wideRes.data?.data || [];
        if (list.length > 0) setExpandedRadius(true);
      }
      setServices(list);
    } catch (err) {
      toast.error(isHi ? 'आस-पास की सेवाएं लोड करने में विफल' : 'Failed to load nearby services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getUserLocation();
    api.get('/dynamic-services/categories')
      .then((res) => setDynamicCategories(res.data?.data || []))
      .catch(() => {});
  }, []);

  const handleFilterChange = (type) => {
    setActiveFilter(type);
    if (location) {
      fetchNearbyServices(location.lat, location.lng, type);
    }
  };

  const getCategoryLabel = (cat) => {
    if (!isHi) return cat;
    const map = {
      All: 'सभी',
      Tractor: 'ट्रैक्टर',
      JCB: 'JCB',
      Labour: 'मज़दूर',
      Electrician: 'इलेक्ट्रीशियन',
      Plumber: 'प्लंबर',
    };
    const dyn = dynamicCategories.find((d) => d.name === cat);
    if (dyn?.hindiName) return dyn.hindiName;
    return map[cat] || cat;
  };

  // Convert backend services to markers
  const markers = services.map(s => {
    let iconUrl = 'https://maps.google.com/mapfiles/ms/icons/red-dot.png';
    if (s.serviceCategory === 'Tractor') iconUrl = 'https://maps.google.com/mapfiles/ms/icons/green-dot.png';
    else if (s.serviceCategory === 'JCB') iconUrl = 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png';
    else if (s.serviceCategory === 'Plumber') iconUrl = 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png';
    else if (s.serviceCategory === 'Electrician') iconUrl = 'https://maps.google.com/mapfiles/ms/icons/purple-dot.png';

    return {
      id: s._id,
      lat: s.location?.coordinates[1] || 0,
      lng: s.location?.coordinates[0] || 0,
      title: isHi ? `${s.village} में ${getCategoryLabel(s.serviceCategory)}` : `${s.serviceCategory} in ${s.village}`,
      icon: { url: iconUrl },
      infoWindowContent: (
        <div>
          <h4 className="font-bold text-sm">{getCategoryLabel(s.serviceCategory)}</h4>
          <p className="text-xs text-muted-foreground">{s.village}</p>
          <p className="text-xs font-semibold mt-1">
            {isHi ? 'दूरी:' : 'Distance:'} {(s.distance / 1000).toFixed(1)} {isHi ? 'किमी' : 'km'}
          </p>
          <p className="text-xs">
            {isHi ? 'दर:' : 'Rate:'} ₹{s.rate ?? s.ratePerHour ?? s.dailyRate ?? s.visitCharge}
          </p>
        </div>
      )
    };
  });

  const filters = ['All', 'Tractor', 'JCB', 'Labour', 'Electrician', 'Plumber', ...dynamicCategories.map((c) => c.name)];

  return (
    <div className="space-y-3 min-h-[calc(100vh-8rem)] flex flex-col">
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shrink-0">
            <MapPin className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">{isHi ? 'आस-पास की सेवाएं (मैप)' : 'Nearby Services Map'}</h1>
            <p className="text-[11px] text-muted-foreground">
              {usingFallbackLoc
                ? (isHi ? 'डिफ़ॉल्ट क्षेत्र (गोंडा) दिख रहा है — सटीक दूरी के लिए GPS चालू करें' : 'Showing default area (Gonda) — enable GPS for exact distance')
                : (isHi ? 'अपने वर्तमान स्थान के 20 किमी दायरे में उपलब्ध सेवाएं' : 'Find available service providers within 20km of your location')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={getUserLocation}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0"
        >
          <Navigation className="w-3.5 h-3.5" />
          {isHi ? 'मेरी GPS लोकेशन लें' : 'Use My GPS'}
        </button>
      </header>

      <div className="flex flex-col lg:flex-row gap-3 items-stretch">
          {/* Sidebar List */}
          <div className="w-full lg:w-1/3 flex flex-col gap-2.5 lg:h-[calc(100vh-12rem)]">
            {/* Compact 1-Row Searchable Category Dropdown */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleFilterChange('All');
                  setDropdownOpen(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border cursor-pointer shrink-0 ${
                  activeFilter === 'All'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-card text-foreground border-border hover:border-emerald-500/50'
                }`}
              >
                {getCategoryLabel('All')}
              </button>

              <div ref={dropdownRef} className="relative flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen((prev) => !prev);
                    setDropdownSearch('');
                  }}
                  className="w-full px-3 py-1.5 rounded-xl text-xs font-bold bg-card text-foreground border border-border hover:border-emerald-500/50 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="truncate">
                    {activeFilter === 'All'
                      ? (isHi ? `सभी सेवाएं (${filters.length - 1})` : `All Services (${filters.length - 1})`)
                      : getCategoryLabel(activeFilter)}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {dropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-card border border-border rounded-xl shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-border/60 relative">
                      <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        autoFocus
                        value={dropdownSearch}
                        onChange={(e) => setDropdownSearch(e.target.value)}
                        placeholder={isHi ? 'सेवा खोजें...' : 'Search service...'}
                        className="w-full pl-7 pr-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>
                    <div className="max-h-56 overflow-y-auto thin-scrollbar p-1">
                      {filters
                        .filter((f) => {
                          const q = dropdownSearch.trim().toLowerCase();
                          if (!q) return true;
                          return f.toLowerCase().includes(q) || getCategoryLabel(f).toLowerCase().includes(q);
                        })
                        .map((f) => {
                          const selected = activeFilter === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => {
                                handleFilterChange(f);
                                setDropdownOpen(false);
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-foreground hover:bg-accent'
                              }`}
                            >
                              <span className="truncate">
                                {f === 'All'
                                  ? (isHi ? `सभी सेवाएं (${filters.length - 1})` : `All Services (${filters.length - 1})`)
                                  : getCategoryLabel(f)}
                              </span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      {filters.filter((f) => {
                        const q = dropdownSearch.trim().toLowerCase();
                        return !q || f.toLowerCase().includes(q) || getCategoryLabel(f).toLowerCase().includes(q);
                      }).length === 0 && (
                        <div className="py-3 text-center text-[11px] text-muted-foreground">
                          {isHi ? 'कोई सेवा नहीं मिली' : 'No matching service'}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {expandedRadius && (
              <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {isHi ? '20 किमी में कोई सेवा नहीं मिली — नजदीकी जिलों की सेवाएं दिख रही हैं।' : 'No providers within 20km — showing nearest regional providers.'}
              </div>
            )}

            {/* List */}
            <div className="flex-1 overflow-y-auto thin-scrollbar bg-card border border-border rounded-2xl shadow-sm p-3 space-y-2.5 min-h-[260px] lg:min-h-0">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : services.length === 0 ? (
                <div className="text-center text-muted-foreground pt-12">
                  {isHi ? '20 किमी के दायरे में कोई सेवा नहीं मिली।' : 'No services found within 20km.'}
                </div>
              ) : (
                services.map((s, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={s._id} 
                    className="p-4 rounded-xl border border-border hover:border-primary/50 hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <div className="min-w-0 pr-2">
                        <h3 className="font-bold text-foreground text-sm truncate">{s.title || getCategoryLabel(s.serviceCategory)}</h3>
                        {s.title && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            {getCategoryLabel(s.serviceCategory)}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full shrink-0">
                        {(s.distance / 1000).toFixed(1)} {isHi ? 'किमी' : 'km'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2.5">{s.providerName ? `${s.providerName} · ` : ''}{s.village}</p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-semibold text-foreground">
                        ₹{s.rate ?? s.ratePerHour ?? s.dailyRate ?? s.visitCharge}
                        {s.rateUnit ? <span className="text-[10px] text-muted-foreground font-normal">{s.rateUnit}</span> : null}
                      </span>
                      <Link
                        to={`/services?tab=${s.categorySlug || String(s.serviceCategory || 'tractor').toLowerCase()}`}
                        className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold text-xs"
                      >
                        {isHi ? 'बुक करें →' : 'Book Now →'}
                      </Link>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Map View */}
          <div className="w-full lg:w-2/3 h-[360px] lg:h-[calc(100vh-12rem)] relative rounded-2xl overflow-hidden border border-border shadow-sm">
            {location ? (
              <MapViewer
                center={location}
                zoom={11}
                markers={markers}
                className="w-full h-full absolute inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-muted">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            )}
          </div>
        </div>
    </div>
  );
};

export default NearbyServices;
