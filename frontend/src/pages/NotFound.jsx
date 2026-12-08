import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass, Home, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm max-w-md w-full p-7 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {isHi ? '404 · पेज नहीं मिला' : '404 · Page Not Found'}
          </span>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white pt-1">
            {isHi ? 'यह पेज उपलब्ध नहीं है' : 'This page is not available'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isHi
              ? 'आप जो पेज ढूंढ रहे हैं, हो सकता है वह हटा दिया गया हो या मौजूद न हो।'
              : 'The page you are looking for might have been moved or does not exist.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {isHi ? 'वापस जाएं' : 'Go Back'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" /> {isHi ? 'होम पर जाएं' : 'Return Home'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
