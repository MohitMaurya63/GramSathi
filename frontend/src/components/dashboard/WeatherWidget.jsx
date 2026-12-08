import React, { useState, useEffect } from 'react';
import { 
  Sun, Cloud, CloudRain, CloudSnow, CloudLightning, 
  Wind, Droplets, Thermometer, Sunrise, Sunset, 
  ChevronDown, ChevronUp, AlertCircle, MapPin, Search, RefreshCw, Navigation
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';

const WeatherWidget = ({ className = '' }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  
  // Location states
  const [coords, setCoords] = useState({ lat: 26.8836, lon: 80.9932 }); // Default Lucknow/Gonda region
  const [locationName, setLocationName] = useState('Detecting Area...');
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  
  // Search modal states
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  
  // Weather states
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForecast, setShowForecast] = useState(false);

  // 1. Auto-detect browser GPS location on mount
  useEffect(() => {
    detectLiveGps();
  }, []);

  // 2. Fetch live satellite weather when coordinates change (with offline cache fallback)
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get(`/dashboard/weather?lat=${coords.lat}&lon=${coords.lon}&t=${Date.now()}`);
        setWeather(response.data);
        try {
          localStorage.setItem('gramsathi_weather_cache', JSON.stringify(response.data));
        } catch {}
      } catch (err) {
        console.error('Failed to fetch weather:', err);
        try {
          const cached = localStorage.getItem('gramsathi_weather_cache');
          if (cached) {
            setWeather(JSON.parse(cached));
            setError(null);
          } else {
            setError('Weather data unavailable');
          }
        } catch {
          setError('Weather data unavailable');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
  }, [coords]);

  // GPS Auto-Detection helper with Reverse Geocoding
  const detectLiveGps = () => {
    if (!('geolocation' in navigator)) {
      setLocationName('Gonda, Uttar Pradesh');
      return;
    }

    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCoords({ lat, lon });

        // Reverse geocode to get exact town/area name
        try {
          const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
          if (res.ok) {
            const data = await res.json();
            const town = data.locality || data.city || data.principalSubdivision || 'Current Location';
            const state = data.principalSubdivision || '';
            setLocationName(state ? `${town}, ${state}` : town);
          } else {
            setLocationName('Current Location');
          }
        } catch (e) {
          setLocationName('Current Location');
        } finally {
          setIsDetectingGps(false);
        }
      },
      (err) => {
        console.warn('GPS position error or permission denied:', err.message);
        setIsDetectingGps(false);
        fetch('https://ipwho.is/')
          .then((r) => r.ok ? r.json() : null)
          .then((d) => {
            if (d?.success) {
              setCoords({ lat: d.latitude, lon: d.longitude });
              setLocationName(`${d.city || 'Local'}, ${d.region || ''}`.replace(/, $/, ''));
            } else {
              setLocationName('Select City');
            }
          })
          .catch(() => setLocationName('Select City'));
      },
      { timeout: 8000 }
    );
  };

  // Search City Geocoding API
  const handleCitySearch = async (query) => {
    setSearchQuery(query);
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.results) {
          setSearchResults(data.results);
        }
      }
    } catch (e) {
      console.error('Geocoding search failed:', e);
    }
  };

  const selectCityResult = (city) => {
    setCoords({ lat: city.latitude, lon: city.longitude });
    setLocationName(`${city.name}${city.admin1 ? ', ' + city.admin1 : ''}`);
    setIsSearching(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  const getWeatherIcon = (type, size = 32) => {
    switch (type) {
      case 'clear':
        return <Sun size={size} className="text-amber-300 animate-spin-slow" />;
      case 'rain':
        return <CloudRain size={size} className="text-sky-200 animate-pulse" />;
      case 'snow':
        return <CloudSnow size={size} className="text-slate-200" />;
      case 'storm':
        return <CloudLightning size={size} className="text-yellow-300" />;
      case 'cloudy':
      default:
        return <Cloud size={size} className="text-sky-100" />;
    }
  };

  if (loading && !weather) {
    return (
      <div className={`w-full h-full min-h-[220px] bg-sky-500/20 animate-pulse rounded-2xl border border-sky-300/30 p-3.5 flex flex-col justify-between ${className}`}>
        <div className="space-y-3">
          <div className="h-4 bg-white/20 w-1/3 rounded"></div>
          <div className="h-8 bg-white/20 w-1/2 rounded"></div>
        </div>
        <div className="flex justify-between items-end">
          <div className="h-16 bg-white/20 w-24 rounded-xl"></div>
          <div className="space-y-2 w-1/3">
            <div className="h-3 bg-white/20 rounded"></div>
            <div className="h-3 bg-white/20 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className={`w-full h-full min-h-[220px] bg-sky-600 border border-sky-300/30 p-4 rounded-2xl flex flex-col justify-center items-center text-center text-white ${className}`}>
        <AlertCircle className="w-10 h-10 text-amber-300 mb-2" />
        <h3 className="font-bold text-sm">Live Weather Unavailable</h3>
        <p className="text-xs text-sky-100 mt-1 mb-4">Check internet connection or try refreshing</p>
        <button onClick={detectLiveGps} className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl">
          🔄 Retry Live Weather
        </button>
      </div>
    );
  }

  return (
    <div className={`bg-gradient-to-br from-slate-800 via-sky-900 to-indigo-950 text-white rounded-2xl shadow-xs border border-sky-400/20 p-3.5 flex flex-col h-full relative overflow-hidden group ${className}`}>
      
      {/* ── Header: Location Name & Search/GPS Buttons ── */}
      <header className="flex justify-between items-start pb-2 border-b border-white/15 relative z-10">
        <div className="min-w-0 pr-2">
          <div className="flex items-center gap-1.5 text-sky-200 text-[10px] font-bold uppercase tracking-wider">
            <Sun size={11} className="animate-spin-slow text-amber-300" />
            <span>{isHi ? 'लाइव मौसम' : 'Live Weather'}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping ml-0.5"></span>
          </div>
          <h3 className="text-sm font-extrabold font-heading line-clamp-1 mt-0.5 text-white flex items-center gap-1" title={locationName}>
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">{locationName}</span>
          </h3>
        </div>

        {/* Action Buttons: Auto GPS + Search City */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={detectLiveGps}
            disabled={isDetectingGps}
            className="p-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors cursor-pointer"
            title="Auto-Detect Live GPS Location"
          >
            <Navigation className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin text-amber-300' : ''}`} />
          </button>
          <button
            onClick={() => setIsSearching(prev => !prev)}
            className="p-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors cursor-pointer"
            title="Search City or Area"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ── City Search Popover ── */}
      {isSearching && (
        <div className="relative z-30 my-2 p-2.5 bg-sky-950/90 backdrop-blur-md rounded-2xl border border-white/20 animate-in fade-in duration-200">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search city/area (e.g. Lucknow, Gonda, Patna)"
              className="w-full pl-8 pr-3 py-1.5 bg-white/10 text-white placeholder-slate-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-300"
              value={searchQuery}
              onChange={e => handleCitySearch(e.target.value)}
              autoFocus
            />
          </div>

          {searchResults.length > 0 && (
            <div className="mt-2 space-y-1 max-h-36 overflow-y-auto">
              {searchResults.map(city => (
                <button
                  key={`${city.id}-${city.latitude}`}
                  onClick={() => selectCityResult(city)}
                  className="w-full text-left px-2.5 py-1.5 text-xs text-white hover:bg-white/20 rounded-lg flex items-center justify-between cursor-pointer"
                >
                  <span className="font-bold">{city.name}</span>
                  <span className="text-[10px] text-sky-200">{city.admin1 || city.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Main Temperature & Weather Stats ── */}
      <div className="flex-1 flex flex-col justify-center py-4 relative z-10">
        <div className="grid grid-cols-2 gap-3 items-center">
          
          {/* Left: Temperature & Condition */}
          <div className="space-y-1 text-left">
            <div className="flex items-center gap-2">
              {getWeatherIcon(weather.conditionType, 38)}
              <span className="text-4xl font-black tracking-tight leading-none text-white">
                {weather.temperature}°C
              </span>
            </div>
            <p className="text-xs font-black text-amber-200 uppercase tracking-wider">
              {weather.condition}
            </p>
          </div>

          {/* Right: Detailed Live Metrics */}
          <div className="space-y-1.5 border-l border-white/20 pl-3 text-[11px] font-bold text-sky-100 text-left">
            <div className="flex justify-between items-center pb-1 border-b border-white/10">
              <span className="flex items-center gap-1"><Droplets size={11} /> Humidity</span>
              <strong className="text-white">{weather.humidity}%</strong>
            </div>
            <div className="flex justify-between items-center pb-1 border-b border-white/10">
              <span className="flex items-center gap-1"><CloudRain size={11} /> Rain Chance</span>
              <strong className="text-white">{weather.rainProbability}%</strong>
            </div>
            <div className="flex justify-between items-center pb-1 border-b border-white/10">
              <span className="flex items-center gap-1"><Wind size={11} /> Wind Speed</span>
              <strong className="text-white">{weather.windSpeed} km/h</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1"><Thermometer size={11} /> Feels Like</span>
              <strong className="text-white">{weather.feelsLike}°C</strong>
            </div>
          </div>
        </div>

        {/* Weather-Based Krishi Salah (Smart Crop Advisory) */}
        {(() => {
          const rain = Number(weather.rainProbability) || 0;
          const wind = Number(weather.windSpeed) || 0;
          const temp = Number(weather.temperature) || 0;
          const hum = Number(weather.humidity) || 0;
          let advice = isHi
            ? 'मौसम खेती, सिंचाई और दवा छिड़काव के लिए अनुकूल है।'
            : 'Ideal weather for spraying, irrigation & field work.';
          if (rain >= 50 || ['rain', 'storm'].includes(weather.conditionType)) {
            advice = isHi
              ? 'बारिश की संभावना है — आज सिंचाई और दवा छिड़काव टालें।'
              : 'Rain likely — pause irrigation and pesticide spraying today.';
          } else if (wind >= 18) {
            advice = isHi
              ? 'तेज़ हवा चल रही है — दवा छिड़काव न करें।'
              : 'High wind speed — avoid pesticide spraying until calm.';
          } else if (temp >= 35) {
            advice = isHi
              ? 'तेज़ गर्मी है — शाम के समय हल्की सिंचाई करें।'
              : 'High heat — irrigate lightly during evening hours.';
          } else if (hum >= 80) {
            advice = isHi
              ? 'नमी अधिक है — फफूंद रोग (झुलसा) पर नज़र रखें।'
              : 'High humidity — monitor crops for fungal blight.';
          }
          return (
            <div className="mt-3 px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-[11px] text-amber-100 font-semibold flex items-start gap-1.5">
              <span className="shrink-0">🌾</span>
              <span>
                <strong className="text-amber-300">{isHi ? 'कृषि सलाह:' : 'Krishi Salah:'}</strong> {advice}
              </span>
            </div>
          );
        })()}

        {/* 7-Day Forecast Accordion */}
        {showForecast && (
          <div className="mt-4 border-t border-white/20 pt-3 space-y-2 animate-in slide-in-from-top duration-300">
            <div className="grid grid-cols-2 gap-2 text-[10px] text-sky-100 bg-sky-950/30 rounded-xl p-2 border border-white/10">
              <div className="flex items-center gap-1">
                <Sunrise size={11} className="text-yellow-300" />
                <span>Sunrise: <strong>{weather.sunrise}</strong></span>
              </div>
              <div className="flex items-center gap-1">
                <Sunset size={11} className="text-orange-400" />
                <span>Sunset: <strong>{weather.sunset}</strong></span>
              </div>
            </div>

            <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-200">7-Day Forecast (आगामी 7 दिनों का मौसम)</h4>
            <div className="space-y-1.5 overflow-y-auto max-h-32 pr-1 no-scrollbar">
              {weather.forecast.map((day, idx) => (
                <div key={idx} className="flex justify-between items-center text-[11px] text-sky-50 bg-white/10 hover:bg-white/20 transition-colors p-1.5 rounded-lg">
                  <span className="w-10 font-bold">{day.day}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {getWeatherIcon(day.conditionType, 12)}
                    <span className="w-20 truncate text-left">{day.condition}</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-[9px] text-sky-200">
                    <CloudRain size={9} /> {day.rainProbability}%
                  </span>
                  <span className="font-bold">
                    {day.tempMax}° / <span className="text-sky-200 font-medium">{day.tempMin}°</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="mt-auto border-t border-white/15 pt-2 flex justify-between items-center text-[10px] text-sky-100 relative z-10">
        <span className="font-medium">Source: Open-Meteo Satellite</span>
        <button 
          onClick={() => setShowForecast(!showForecast)}
          className="flex items-center gap-1 font-black text-white hover:text-amber-200 transition-colors cursor-pointer bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg"
        >
          {showForecast ? (
            <>
              Hide Forecast <ChevronUp size={11} />
            </>
          ) : (
            <>
              7-Day Forecast <ChevronDown size={11} />
            </>
          )}
        </button>
      </footer>
    </div>
  );
};

export default WeatherWidget;
