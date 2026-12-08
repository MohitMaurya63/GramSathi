import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertOctagon, X, CheckCircle2, ExternalLink, Siren } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';

const SOSButton = () => {
  const [phase, setPhase] = useState('idle'); // idle | countdown | sending | success | error
  const [countdown, setCountdown] = useState(5);
  const [sosId, setSosId] = useState(null);
  const intervalRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => () => clearInterval(intervalRef.current), []);

  const startSOS = () => {
    setPhase('countdown');
    setCountdown(5);
  };

  const cancelSOS = () => {
    clearInterval(intervalRef.current);
    setPhase('idle');
    setCountdown(5);
    toast('SOS alert cancelled.', { icon: '✋' });
  };

  // Countdown effect
  useEffect(() => {
    if (phase !== 'countdown') return;

    intervalRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          triggerPanicAlert();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [phase]);

  const triggerPanicAlert = () => {
    setPhase('sending');

    const send = (lat, lng) => {
      api.post('/emergency/sos', { latitude: lat, longitude: lng, address: '' })
        .then(res => {
          setSosId(res.data.sosId);
          setPhase('success');
        })
        .catch(() => {
          setPhase('error');
          toast.error('SOS dispatch failed. Please call 112 directly!');
        });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => send(pos.coords.latitude, pos.coords.longitude),
        () => send(0, 0),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      send(0, 0);
    }
  };

  const reset = () => {
    setPhase('idle');
    setCountdown(5);
    setSosId(null);
  };

  // Stroke dash for circular countdown
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (countdown / 5) * circumference;

  return (
    <>
      {/* ── Compact Navbar SOS Pill (Zero Overlap) ──────────────────────── */}
      <button
        type="button"
        onClick={startSOS}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider shadow-xs transition-all active:scale-95 cursor-pointer border border-rose-500 shrink-0"
        title="SOS Emergency (आपातकालीन)"
      >
        <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
        <span>SOS</span>
      </button>

      {/* ── Overlay Modal (Portaled to body so navbar blur doesn't clip it) ── */}
      {phase !== 'idle' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-red-950/85 backdrop-blur-md">
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden">

            {/* Top bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-rose-500 to-pink-500 animate-pulse" />

            <div className="p-8 text-center">

              {/* ── Countdown Phase ─────────────────────────────────── */}
              {phase === 'countdown' && (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-5">
                    <Siren className="w-8 h-8 animate-pulse" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mb-1">Sending SOS Alert</h2>
                  <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                    GPS location will be broadcast to emergency responders and admins in your district.
                  </p>

                  {/* SVG Circular Countdown */}
                  <div className="relative w-36 h-36 mx-auto mb-6">
                    <svg className="absolute inset-0 -rotate-90" width="144" height="144">
                      <circle cx="72" cy="72" r={radius} fill="none" stroke="#fee2e2" strokeWidth="8" />
                      <circle
                        cx="72" cy="72" r={radius} fill="none"
                        stroke="#ef4444" strokeWidth="8"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 0.9s linear' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-5xl font-black text-red-600">{countdown}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">seconds</span>
                    </div>
                  </div>

                  <button
                    onClick={cancelSOS}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black rounded-2xl transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Cancel Alert
                  </button>
                </>
              )}

              {/* ── Sending Phase ────────────────────────────────────── */}
              {phase === 'sending' && (
                <>
                  <div className="w-16 h-16 rounded-full border-4 border-slate-200 border-t-red-600 animate-spin mx-auto mb-5" />
                  <h2 className="text-xl font-black text-slate-900 mb-2">Broadcasting SOS...</h2>
                  <p className="text-sm text-slate-500">Capturing GPS and notifying emergency responders</p>
                </>
              )}

              {/* ── Success Phase ─────────────────────────────────────── */}
              {phase === 'success' && (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mb-1">🚨 SOS Alert Sent!</h2>
                  <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                    Emergency responders and district admins have been notified. Stay calm and wait for help.
                  </p>

                  <div className="space-y-3">
                    <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-left">
                      <p className="text-xs font-black text-red-800 mb-1">What happens now:</p>
                      <ul className="text-xs text-red-700 space-y-1">
                        <li>✅ In-app alerts sent to local admins</li>
                        <li>✅ GPS coordinates recorded & saved</li>
                        <li>📱 SMS alerts dispatched (if configured)</li>
                        <li>📋 Alert logged in emergency records</li>
                      </ul>
                    </div>

                    <div className="flex gap-2">
                      {sosId && (
                        <Link
                          to="/sos-history"
                          onClick={reset}
                          className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-2xl transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          View Alert Log
                        </Link>
                      )}
                      <button
                        onClick={reset}
                        className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs rounded-2xl transition-all cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    
                    <a
                      href="tel:112"
                      className="block w-full py-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-black text-xs rounded-2xl transition-colors text-center"
                    >
                      📞 Also Call 112 (Police)
                    </a>
                  </div>
                </>
              )}

              {/* ── Error Phase ───────────────────────────────────────── */}
              {phase === 'error' && (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-5">
                    <X className="w-9 h-9" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mb-2">Alert Failed</h2>
                  <p className="text-sm text-slate-500 mb-5">Could not reach server. Please call emergency services directly.</p>
                  <div className="space-y-2">
                    <a href="tel:112" className="block w-full py-3.5 bg-red-600 text-white font-black text-sm rounded-2xl text-center">
                      📞 Call 112 (Police)
                    </a>
                    <a href="tel:108" className="block w-full py-3.5 bg-amber-50 border border-amber-200 text-amber-800 font-black text-sm rounded-2xl text-center">
                      🚑 Call 108 (Ambulance)
                    </a>
                    <button onClick={reset} className="w-full py-3 bg-slate-100 text-slate-700 font-bold text-sm rounded-2xl cursor-pointer">
                      Close
                    </button>
                  </div>
                </>
              )}

            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default SOSButton;
