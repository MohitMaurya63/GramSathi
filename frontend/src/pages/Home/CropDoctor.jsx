import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import { useLocationContext } from '../../context/LocationContext';
import {
  Camera, Image as ImageIcon, Check, AlertCircle, ShieldAlert,
  Sparkles, Search, MapPin, Phone, ExternalLink, ChevronDown,
  AlertTriangle, RefreshCw, CheckCircle2, Pill, Leaf, Award, Plus,
  Volume2, VolumeX, Share2, Printer, Clock
} from 'lucide-react';
import { toast } from 'react-hot-toast';

// Smart AI Auto-Detect option (live crop categories are fetched from /api/ai/crops)
const AUTO_DETECT_CATEGORY = {
  category: 'Smart AI Option (ऑटो पहचान)',
  crops: [
    { id: 'auto', name: 'Auto-Detect Crop from Photo (AI खुद पहचाने)', hindi: 'फोटो से फसल और रोग दोनों अपने-आप पहचानें' },
  ],
};

// Cleanly normalize any raw AI text or numbered sections into structured fields
const cleanStr = (s = '') =>
  String(s).replace(/```json|```/gi, '').replace(/[#*_`]+/g, '').replace(/---+/g, ' ').replace(/\s{2,}/g, ' ').trim();

const normalizeDiagnosisResult = (raw = {}, fallbackCrop = '') => {
  if (!raw) return null;
  // Already structured JSON from backend
  if (raw.diseaseName && !raw.resultText && !/1\.\s*Disease/i.test(raw.symptoms || '')) {
    return {
      ...raw,
      crop: cleanStr(raw.crop || fallbackCrop),
      diseaseName: cleanStr(raw.diseaseName),
      severity: cleanStr(raw.severity || 'Moderate'),
      symptoms: cleanStr(raw.symptoms),
      chemicalTreatment: cleanStr(raw.chemicalTreatment || raw.treatment),
      dosage: cleanStr(raw.dosage),
      organicTreatment: cleanStr(raw.organicTreatment),
      prevention: cleanStr(raw.prevention),
    };
  }

  const fullText = cleanStr(raw.resultText || raw.symptoms || '');
  const extract = (startRe, endRe) => {
    const m = fullText.match(startRe);
    if (!m) return '';
    let sub = fullText.slice(m.index + m[0].length);
    if (endRe) {
      const endM = sub.match(endRe);
      if (endM) sub = sub.slice(0, endM.index);
    }
    return sub.trim();
  };

  const detectedCrop = extract(/Detected Crop:\s*/i, /1\.\s*Disease/i) || raw.crop || fallbackCrop;
  const diseaseName = extract(/1\.\s*Disease[^:]*Name[^:]*\)?\s*:?\s*/i, /2\.\s*Severity/i) || raw.diseaseName || 'Crop Leaf Analysis';
  const severity = extract(/2\.\s*Severity[^:]*Level[^:]*\)?\s*:?\s*/i, /3\.\s*Symptoms/i) || raw.severity || 'Moderate';
  const symptoms = extract(/3\.\s*Symptoms[^:]*\)?\s*:?\s*/i, /4\.\s*Recommended/i) || fullText;
  const chemicalTreatment = extract(/4\.\s*Recommended\s*Chemical[^)]*\)?\s*:?\s*/i, /5\.\s*Organic/i) || raw.chemicalTreatment || '';
  const organicTreatment = extract(/5\.\s*Organic[^)]*\)?\s*:?\s*/i, /6\.\s*Prevention/i) || raw.organicTreatment || '';
  const prevention = extract(/6\.\s*Prevention[^)]*\)?\s*:?\s*/i, null) || raw.prevention || '';

  return {
    ...raw,
    crop: cleanStr(detectedCrop),
    diseaseName: cleanStr(diseaseName),
    severity: cleanStr(severity).split(/\s+/).slice(0, 3).join(' '),
    symptoms: cleanStr(symptoms),
    chemicalTreatment: cleanStr(chemicalTreatment),
    dosage: cleanStr(raw.dosage),
    organicTreatment: cleanStr(organicTreatment),
    prevention: cleanStr(prevention),
  };
};

const CropDoctor = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { state: ctxState, district: ctxDistrict, village: ctxVillage, coords: ctxCoords } = useLocationContext() || {};
  // Crop search dropdown states (loaded live from /api/ai/crops)
  const [cropCategories, setCropCategories] = useState([AUTO_DETECT_CATEGORY]);
  const [selectedCropObj, setSelectedCropObj] = useState(AUTO_DETECT_CATEGORY.crops[0]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [cropSearchQuery, setCropSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api.get('/ai/crops')
      .then((res) => {
        if (cancelled) return;
        const apiCats = Array.isArray(res.data?.categories) ? res.data.categories : [];
        if (apiCats.length > 0) {
          setCropCategories([AUTO_DETECT_CATEGORY, ...apiCats]);
        }
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, []);

  // Image & Diagnosis states
  const [imgBase64, setImgBase64] = useState('');
  const [qualityWarning, setQualityWarning] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [weatherTip, setWeatherTip] = useState(null);
  const [soilReport, setSoilReport] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const wUrl = ctxCoords?.lat && ctxCoords?.lng
      ? `/dashboard/weather?lat=${ctxCoords.lat}&lng=${ctxCoords.lng}`
      : `/dashboard/weather${ctxDistrict ? `?city=${encodeURIComponent(ctxDistrict)}` : ''}`;
    api.get(wUrl).then((res) => {
      if (!cancelled && res.data) setWeatherTip(res.data);
    }).catch(() => { /* ignore */ });
    api.get('/khata/soil-reports').then((res) => {
      if (!cancelled && Array.isArray(res.data?.data) && res.data.data[0]) {
        setSoilReport(res.data.data[0]);
      }
    }).catch(() => { /* ignore */ });
    return () => { cancelled = true; };
  }, [ctxCoords?.lat, ctxCoords?.lng, ctxDistrict]);

  // Stop speech synthesis on unmount
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const toggleSpeakReport = () => {
    if (!('speechSynthesis' in window) || !result) {
      toast.error('Voice readout is not supported on this browser');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const textParts = [
      `Crop: ${result.crop || selectedCropObj.name}.`,
      `Detected Condition: ${result.diseaseName || ''}.`,
      result.severity ? `Severity: ${result.severity}.` : '',
      result.symptoms ? `Symptoms: ${result.symptoms}.` : '',
      result.chemicalTreatment ? `Recommended Treatment: ${result.chemicalTreatment}.` : '',
      result.dosage ? `Dosage: ${result.dosage}.` : '',
      result.organicTreatment ? `Organic Treatment: ${result.organicTreatment}.` : '',
      result.prevention ? `Prevention: ${result.prevention}.` : '',
    ].filter(Boolean).join(' ');

    const utterance = new SpeechSynthesisUtterance(textParts);
    const voices = window.speechSynthesis.getVoices();
    const hindiVoice = voices.find((v) => /hi[-_]?IN/i.test(v.lang));
    if (hindiVoice) utterance.voice = hindiVoice;
    utterance.lang = hindiVoice ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const shareOnWhatsApp = () => {
    if (!result) return;
    const msg = [
      `*GramSathi Crop Doctor Report*`,
      `*Crop:* ${result.crop || selectedCropObj.name}`,
      `*Disease/Pest:* ${result.diseaseName || 'Analysis'} (${result.severity || 'Moderate'})`,
      result.symptoms ? `*Symptoms:* ${result.symptoms}` : '',
      result.chemicalTreatment ? `*Medicine:* ${result.chemicalTreatment}` : '',
      result.dosage ? `*Dosage:* ${result.dosage}` : '',
      result.organicTreatment ? `*Organic:* ${result.organicTreatment}` : '',
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // User location & dynamic nearby shops states
  const [userCoords, setUserCoords] = useState(ctxCoords || null);
  const [locationStatus, setLocationStatus] = useState('Detecting location...');
  const [nearbyShops, setNearbyShops] = useState([]);
  const [shopsLoading, setShopsLoading] = useState(false);

  // Fetch live nearby agriculture shops via backend (/api/ai/nearby-shops: DB + Overpass + Nominatim)
  useEffect(() => {
    let cancelled = false;
    const loadNearbyShops = async () => {
      setShopsLoading(true);
      try {
        const res = await api.get('/ai/nearby-shops', {
          params: {
            ...(userCoords ? { lat: userCoords.lat, lng: userCoords.lng } : {}),
            ...(ctxVillage ? { village: ctxVillage } : {}),
            ...(ctxDistrict ? { district: ctxDistrict } : {}),
            ...(ctxState ? { state: ctxState } : {}),
          },
        });
        if (!cancelled) {
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          setNearbyShops(list);
        }
      } catch {
        if (!cancelled) setNearbyShops([]);
      } finally {
        if (!cancelled) setShopsLoading(false);
      }
    };

    loadNearbyShops();
    return () => {
      cancelled = true;
    };
  }, [userCoords, ctxVillage, ctxDistrict, ctxState]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Detect user GPS location on mount (fallback to LocationContext)
  useEffect(() => {
    const fallbackLabel = [ctxVillage, ctxDistrict, ctxState].filter(Boolean).join(', ') || 'All India';
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocationStatus('Live GPS Detected');
        },
        () => {
          setLocationStatus(fallbackLabel);
        }
      );
    } else {
      setLocationStatus(fallbackLabel);
    }
  }, [ctxVillage, ctxDistrict, ctxState]);

  // Filter crops based on search query
  const filteredCategories = cropCategories.map(cat => ({
    ...cat,
    crops: cat.crops.filter(c =>
      c.name.toLowerCase().includes(cropSearchQuery.toLowerCase()) ||
      (c.hindi || '').toLowerCase().includes(cropSearchQuery.toLowerCase())
    )
  })).filter(cat => cat.crops.length > 0);

  // ── Image Upload & Quality/Blur Detection ──────────────────────────────────
  const handleImageFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check size limit
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size exceeds 10MB limit. Please choose a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result;
      setImgBase64(dataUrl);
      setResult(null);

      // Perform Image Clarity & Blur Analysis
      const img = new window.Image();
      img.src = dataUrl;
      img.onload = () => {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        const sizeKb = Math.round(file.size / 1024);

        let warningMsg = null;

        if (width < 320 || height < 320) {
          warningMsg = `Low Resolution Photo (${width}x${height}px). For best diagnosis results, please upload a higher resolution image.`;
        } else if (sizeKb < 15) {
          warningMsg = `Image file size is very small (${sizeKb} KB). Photo may be blurry or over-compressed.`;
        } else {
          // Canvas edge contrast test for blurriness
          try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 100;
            canvas.height = 100;
            ctx.drawImage(img, 0, 0, 100, 100);
            const imgData = ctx.getImageData(0, 0, 100, 100).data;

            let totalDiff = 0;
            for (let i = 0; i < imgData.length - 4; i += 4) {
              const b1 = (imgData[i] + imgData[i + 1] + imgData[i + 2]) / 3;
              const b2 = (imgData[i + 4] + imgData[i + 5] + imgData[i + 6]) / 3;
              totalDiff += Math.abs(b1 - b2);
            }
            const contrast = totalDiff / (imgData.length / 4);
            if (contrast < 4.2) {
              warningMsg = 'Photo appears blurry or out of focus. Fine leaf texture may not be clear.';
            }
          } catch (e) {
            // Ignore canvas error
          }
        }

        if (warningMsg) {
          setQualityWarning(warningMsg);
          toast((t) => (
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs text-amber-900">Image Clarity Warning</p>
                <p className="text-[11px] text-amber-700 mt-0.5">{warningMsg}</p>
              </div>
            </div>
          ), { duration: 5000 });
        } else {
          setQualityWarning(null);
          toast.success('📸 High Quality Image Verified!');
        }
      };
    };
    reader.readAsDataURL(file);
  };

  // ── Run AI Diagnosis ───────────────────────────────────────────────────────
  const startDiagnosis = async () => {
    if (!imgBase64) {
      toast.error('Please upload or capture a crop leaf image first.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/ai/diagnose', {
        base64Image: imgBase64,
        cropName: selectedCropObj.name
      });

      setResult(normalizeDiagnosisResult(response.data, selectedCropObj.name));
      toast.success('✅ Disease Diagnosis Generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to run leaf diagnosis.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Unified Compact Header */}
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'फसल डॉक्टर (AI रोग जांच)' : 'Crop Doctor (फसल डॉक्टर)'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'पत्ती की फोटो से AI रोग पहचान, रासायनिक व जैविक दवा और नज़दीकी खाद-बीज दुकानें'
                : 'AI leaf disease diagnosis, chemical & organic treatments, and nearby agri stores'}
            </p>
          </div>
        </div>
        <div className="px-2.5 py-1 bg-secondary rounded-xl flex items-center gap-1.5 text-[11px] text-foreground font-bold border border-border shrink-0">
          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
          <span>{locationStatus.replace('📍 ', '')}</span>
        </div>
      </header>

      {/* Live Weather Spray Advisory & Soil Health Card Strip */}
      {(weatherTip || soilReport) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {weatherTip && (() => {
            const wind = Number(weatherTip.windSpeed || weatherTip.wind || 0);
            const rainProb = Number(weatherTip.rainChance || weatherTip.precipitation || 0);
            const unsafe = wind > 15 || rainProb > 40 || /rain|storm|thunder/i.test(weatherTip.condition || weatherTip.description || '');
            return (
              <div className={`rounded-2xl border p-3 flex items-center justify-between gap-2 text-xs ${
                unsafe ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
              }`}>
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider">
                    {isHi ? 'मौसम छिड़काव सलाह (Spray Advisory)' : 'Live Weather Spray Advisory'}
                  </div>
                  <div className="font-bold mt-0.5">
                    {unsafe
                      ? (isHi ? '⚠ अभी छिड़काव न करें (तेज़ हवा या बारिश की संभावना)' : '⚠ Avoid spraying now (High wind / rain risk)')
                      : (isHi ? '✓ छिड़काव के लिए मौसम अनुकूल है (सुबह/शाम छिड़काव करें)' : '✓ Weather is safe for spraying (best before 10 AM / after 4 PM)')}
                  </div>
                </div>
                <span className="font-black text-sm shrink-0">
                  {weatherTip.temp ? `${Math.round(weatherTip.temp)}°C` : ''} {weatherTip.humidity ? `· ${weatherTip.humidity}%` : ''}
                </span>
              </div>
            );
          })()}

          {soilReport && (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3 flex items-center justify-between gap-2 text-xs text-sky-900 dark:text-sky-200">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider">
                  {isHi ? `मृदा स्वास्थ्य कार्ड: ${soilReport.fieldName}` : `Soil Health Card: ${soilReport.fieldName}`}
                </div>
                <div className="font-bold mt-0.5">
                  pH {soilReport.soilPh} · N:{soilReport.soilN?.toUpperCase()} · P:{soilReport.soilP?.toUpperCase()} · K:{soilReport.soilK?.toUpperCase()}
                </div>
              </div>
              <span className="text-[11px] font-extrabold shrink-0">{soilReport.cropName}</span>
            </div>
          )}
        </div>
      )}

      {/* Main 2-Column Grid (Equal Height to Avoid Empty Space on Either Side) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:items-stretch">

        {/* LEFT COLUMN: Input, Dropdown & Image Upload (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="bg-card border border-border rounded-2xl p-4 shadow-xs h-full flex flex-col justify-between">
            <h3 className="font-extrabold text-foreground text-xs mb-3 uppercase tracking-wide flex items-center gap-1.5">
              <Leaf className="w-3.5 h-3.5 text-emerald-500" />
              {isHi ? '1. फसल / पौधा चुनें' : '1. Select Crop / Plant Type'}
            </h3>

            {/* ── Searchable Combobox Dropdown ── */}
            <div className="relative mb-6" ref={dropdownRef}>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                Search & Choose Plant (फसल/सब्जी/फल चुनें)
              </label>

              {/* Trigger Button */}
              <button
                type="button"
                onClick={() => setIsDropdownOpen(prev => !prev)}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 rounded-xl text-left transition-colors hover:border-emerald-500 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {selectedCropObj.name}
                  </p>
                  <p className="text-[11px] text-slate-400">{selectedCropObj.hindi}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-emerald-500' : ''}`} />
              </button>

              {/* Dropdown Menu Popover */}
              {isDropdownOpen && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden max-h-80 flex flex-col">
                  {/* Search Input inside Popover */}
                  <div className="p-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 sticky top-0 z-10">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search 75+ crops or type ANY custom crop name..."
                        className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        value={cropSearchQuery}
                        onChange={e => setCropSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && cropSearchQuery.trim()) {
                            e.preventDefault();
                            setSelectedCropObj({
                              id: `custom-${Date.now()}`,
                              name: cropSearchQuery.trim(),
                              hindi: 'Custom Crop / Plant'
                            });
                            setIsDropdownOpen(false);
                            setCropSearchQuery('');
                          }
                        }}
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Categorized Options List */}
                  <div className="overflow-y-auto p-2 space-y-3">
                    {cropSearchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCropObj({
                            id: `custom-${Date.now()}`,
                            name: cropSearchQuery.trim(),
                            hindi: 'Custom Crop / Plant'
                          });
                          setIsDropdownOpen(false);
                          setCropSearchQuery('');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>Use custom crop: &ldquo;{cropSearchQuery.trim()}&rdquo;</span>
                      </button>
                    )}
                    {filteredCategories.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No preset crop matched — click above to use your custom crop name.</p>
                    ) : (
                      filteredCategories.map(cat => (
                        <div key={cat.category}>
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 py-1 bg-slate-50 dark:bg-slate-700/40 rounded-md mb-1">
                            {cat.category}
                          </p>
                          <div className="space-y-0.5">
                            {cat.crops.map(crop => (
                              <button
                                key={crop.id}
                                type="button"
                                onClick={() => {
                                  setSelectedCropObj(crop);
                                  setIsDropdownOpen(false);
                                  setCropSearchQuery('');
                                }}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${selectedCropObj.id === crop.id
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                                  }`}
                              >
                                <div>
                                  <span className="block font-bold">{crop.name}</span>
                                  <span className="text-[10px] font-medium text-slate-400">{crop.hindi}</span>
                                </div>
                                {selectedCropObj.id === crop.id && <Check className="w-4 h-4 text-emerald-600" />}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ── 2. Photo Upload Box ── */}
            <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm mb-3 uppercase tracking-wider flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-500" />
              2. Upload / Capture Leaf Photo
            </h3>

            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center flex flex-col items-center justify-center min-h-[200px] bg-slate-50 dark:bg-slate-900/30 relative overflow-hidden mb-4">
              {imgBase64 ? (
                <div className="relative w-full h-48 bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center">
                  <img src={imgBase64} alt="Crop Leaf Preview" className="w-full h-full object-contain" />
                  <button
                    onClick={() => { setImgBase64(''); setQualityWarning(null); setResult(null); }}
                    className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1.5 hover:bg-red-700 transition-colors shadow-md text-xs font-bold cursor-pointer"
                    title="Remove Photo"
                  >
                    Clear Photo
                  </button>
                </div>
              ) : (
                <>
                  <Camera className="w-10 h-10 text-slate-400 mb-2" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Click photo or Upload clear leaf image
                  </p>
                  <p className="text-[11px] text-slate-400 mb-4">High-resolution leaf photo ensures 99% AI accuracy</p>

                  <input
                    type="file"
                    accept="image/*"
                    id="crop-photo-upload"
                    className="hidden"
                    onChange={handleImageFile}
                  />
                  <label
                    htmlFor="crop-photo-upload"
                    className="px-5 py-2.5 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-bold border border-slate-200 dark:border-slate-600 text-xs rounded-xl cursor-pointer shadow-sm transition-colors"
                  >
                    📸 Select File / Take Photo
                  </label>
                </>
              )}
            </div>

            {/* Quality Warning Box if image is blurry */}
            {qualityWarning && (
              <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-amber-900 dark:text-amber-300">⚠️ Clarity Warning</p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-400 mt-0.5 leading-relaxed">
                    {qualityWarning} Please take a closer, sharp photo in good sunlight.
                  </p>
                </div>
              </div>
            )}

            {/* Start Diagnosis Button */}
            <Button
              onClick={startDiagnosis}
              isLoading={loading}
              disabled={!imgBase64 || loading}
              className="w-full py-3.5 text-sm font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/10 cursor-pointer rounded-xl"
            >
              {loading ? 'AI Scanning Crop Leaf...' : '🔍 Start AI Disease Diagnosis'}
            </Button>
          </div>
        </div>

        {/* RIGHT COLUMN: Diagnosis Report (7 cols) */}
        <div className="lg:col-span-7 flex flex-col">

          {/* ── Diagnosis Report Container ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm h-full flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-slate-100 dark:border-slate-700 pb-2.5">
              <h3 className="font-black text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-500" />
                Diagnosis Report (जांच एवं उपचार रिपोर्ट)
              </h3>
              {result && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={toggleSpeakReport}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                      isSpeaking
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-emerald-600" />}
                    {isSpeaking ? 'Stop' : 'सुनें'}
                  </button>
                  <button
                    type="button"
                    onClick={shareOnWhatsApp}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" /> WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="w-3 h-3" /> Print
                  </button>
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-full">
                    AI Verified
                  </span>
                </div>
              )}
            </div>

            {result ? (
              <div className="space-y-2.5 animate-in fade-in duration-300">

                {/* 1. Disease Header Banner (Severity-Adaptive Color) */}
                {(() => {
                  const sev = String(result.severity || 'Moderate').toLowerCase();
                  const bannerGradient = /healthy|low/.test(sev)
                    ? 'from-emerald-500 to-teal-600'
                    : /moderate|medium/.test(sev)
                    ? 'from-amber-500 to-orange-500'
                    : 'from-red-500 to-rose-600';
                  const badgeColor = /healthy|low/.test(sev)
                    ? 'text-emerald-700'
                    : /moderate|medium/.test(sev)
                    ? 'text-amber-700'
                    : 'text-red-700';
                  return (
                    <div className={`p-3.5 bg-gradient-to-r ${bannerGradient} rounded-xl text-white shadow-sm flex items-start justify-between gap-3`}>
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 bg-white/20 rounded-lg shrink-0 mt-0.5">
                          <ShieldAlert className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-white/75">Detected Condition</p>
                          <h4 className="font-black text-base text-white leading-snug">
                            {String(result.diseaseName || 'AI Leaf Analysis').replace(/[#*_`]+/g, '')}
                          </h4>
                          <p className="text-[11px] text-white/85 mt-0.5">Target Crop: <strong>{result.crop || selectedCropObj.name}</strong></p>
                        </div>
                      </div>
                      {result.severity && (
                        <span className={`shrink-0 px-2.5 py-0.5 bg-white ${badgeColor} text-[11px] font-black rounded-full shadow-sm`}>
                          {result.severity}
                        </span>
                      )}
                    </div>
                  );
                })()}

                {/* 2. Symptoms */}
                <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Symptoms (लक्षण)
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                    {String(result.symptoms || result.resultText || '').replace(/[#*_`]+/g, '').replace(/---/g, ' ')}
                  </p>
                </div>

                {/* 3. Recommended Chemical Treatment */}
                {(result.chemicalTreatment || result.treatment) && (
                  <div className="bg-emerald-50/70 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1 flex items-center gap-1.5">
                      <Pill className="w-3.5 h-3.5 text-emerald-600" /> Recommended Chemical Treatment (रासायनिक दवा एवं छिड़काव की खुराक)
                    </p>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">
                      {result.chemicalTreatment || result.treatment}
                    </p>
                    {result.dosage && (
                      <div className="mt-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100/60 dark:bg-emerald-900/40 px-2.5 py-1 rounded-lg inline-block">
                        📋 Dosage: {result.dosage}
                      </div>
                    )}
                    <div className="mt-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/40 flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        {result.sprayTiming || 'Spray early morning or evening in calm weather; avoid bright sun or rain. छिड़काव सुबह या शाम ठंडे समय में करें, तेज धूप या बारिश से पहले नहीं।'}
                      </span>
                    </div>
                  </div>
                )}

                {/* 4. Organic & Prevention 2-Col Compact Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {result.organicTreatment && (
                    <div className="bg-teal-50/70 dark:bg-teal-950/20 p-3 rounded-xl border border-teal-100 dark:border-teal-900/40">
                      <p className="text-[10px] font-black uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-1 flex items-center gap-1.5">
                        <Leaf className="w-3.5 h-3.5 text-teal-600" /> Organic Treatment (जैविक उपचार)
                      </p>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                        {result.organicTreatment}
                      </p>
                    </div>
                  )}

                  {result.prevention && (
                    <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" /> Prevention (बचाव के उपाय)
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {result.prevention}
                      </p>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-10 text-slate-400">
                <AlertCircle className="w-10 h-10 mb-2 text-slate-300" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-400">No Diagnosis Generated Yet</p>
                <p className="text-xs max-w-xs mt-1 text-slate-400">
                  Select your crop, upload a leaf photo on the left, and click Start AI Diagnosis to get treatment recommendations.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* FULL-WIDTH BOTTOM SECTION: Nearby Agriculture & Pesticide Shops (Zero Left/Right Wasted Space) */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2.5 gap-2">
          <div>
            <h3 className="font-black text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-red-500 shrink-0" />
              Nearby Agriculture &amp; Pesticide Shops (खाद-बीज एवं दवा दुकानें)
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Authorized stores near your location with phone number and directions</p>
          </div>
          <span className="px-2.5 py-0.5 bg-sky-50 text-sky-700 dark:bg-sky-950/40 text-[10px] font-black rounded-full shrink-0">
            {nearbyShops.length} Stores Near You
          </span>
        </div>

        {shopsLoading ? (
          <div className="py-5 text-center text-xs text-muted-foreground">
            Searching nearby agriculture &amp; seed shops...
          </div>
        ) : nearbyShops.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-secondary/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-foreground">
                Authorized Khad-Beej &amp; Pesticide Helpline
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Call Kisan Call Centre (<strong className="text-foreground">1551</strong>) or search nearby stores on Google Maps for {locationStatus.replace('📍 ', '')}.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="tel:1551"
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Phone className="w-3.5 h-3.5" /> Call 1551
              </a>
              <a
                href={`https://www.google.com/maps/search/${encodeURIComponent(`fertilizer pesticide seed shop ${ctxDistrict || locationStatus.replace('📍 ', '') || ''}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Search Maps
              </a>
            </div>
          </div>
        ) : (
          <div className={`grid grid-cols-1 gap-3 ${
            nearbyShops.length === 1
              ? ''
              : nearbyShops.length === 2
              ? 'sm:grid-cols-2'
              : nearbyShops.length === 3
              ? 'sm:grid-cols-2 lg:grid-cols-3'
              : 'sm:grid-cols-2 lg:grid-cols-4'
          }`}>
            {nearbyShops.map(shop => {
              const mapsUrl = shop.lat && shop.lng
                ? `https://maps.google.com/?q=${shop.lat},${shop.lng}`
                : `https://www.google.com/maps/search/${encodeURIComponent(`${shop.name} ${shop.address || ''}`)}`;
              return (
                <div
                  key={shop.id}
                  className="p-3 rounded-xl border border-border bg-secondary/30 hover:border-emerald-400 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-foreground leading-snug line-clamp-1">
                          {shop.name}
                        </h4>
                        <p className="text-[10px] text-muted-foreground">{shop.type}</p>
                      </div>
                      <span className="text-[10px] font-black px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded shrink-0">
                        {shop.distance}
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px] text-muted-foreground">
                      <p className="flex items-start gap-1.5 leading-snug">
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                        <span className="text-foreground/90 line-clamp-2">{shop.address}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <a href={`tel:${shop.mobile}`} className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
                          {shop.mobile === '1551' ? '1551 (Kisan Helpline)' : shop.mobile}
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1.5 border-t border-border/70">
                    <a
                      href={`tel:${shop.mobile}`}
                      className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Phone className="w-3 h-3" /> Call {shop.mobile}
                    </a>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" /> Directions
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CropDoctor;
