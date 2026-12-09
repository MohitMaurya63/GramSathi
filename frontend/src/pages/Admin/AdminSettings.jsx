import React, { useEffect, useMemo, useState } from 'react';
import {
  Save, RotateCcw, Settings, ShieldAlert, Bell, Database, Sliders,
  CheckCircle2, AlertTriangle, Loader2, Download, Trash2, RefreshCw,
  HardDrive, Lock, Globe, PhoneCall, Mail, Sparkles
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import Button from '../../components/ui/Button';

const DEFAULT_CONFIG = {
  platformName: 'GramSathi',
  taglineEn: 'Smart Village Companion & Rural Services',
  taglineHi: 'स्मार्ट ग्राम साथी और ग्रामीण सेवा मंच',
  supportEmail: 'support@gramsathi.com',
  supportPhone: '1800-180-1551',
  defaultDistrict: 'Gonda',
  defaultState: 'Uttar Pradesh',
  defaultLanguage: 'hi',
  maintenanceMode: 'disabled',
  maintenanceMessage: 'Platform is undergoing scheduled maintenance. Please check back shortly.',
  enableAI: true,
  enableCropDoctor: true,
  enableMarketplace: true,
  enablePanchayat: true,
  enableSOS: true,
  autoApproveProviders: false,
  platformFeePercent: 5,
  maxActiveBookings: 5,
  sosRadiusKm: 15,
  enableEmailAlerts: true,
  enableSmsAlerts: true,
  enablePushAlerts: true,
  weatherSyncMinutes: 30,
  smtpHost: '',
  smtpPort: '587',
  smtpUser: '',
  smtpPass: ''
};

const ToggleRow = ({ label, description, checked, onChange, badge }) => (
  <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-background/60 hover:bg-muted/30 transition-colors">
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        {badge && (
          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {badge}
          </span>
        )}
      </div>
      {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
        checked ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

const AdminSettings = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'super_admin';

  const [activeTab, setActiveTab] = useState('general');
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [savedConfig, setSavedConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [backups, setBackups] = useState([]);
  const [backupsLoading, setBackupsLoading] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [busyBackupFile, setBusyBackupFile] = useState(null);
  const [mspRates, setMspRates] = useState({});
  const [mspCropInput, setMspCropInput] = useState('');
  const [mspPriceInput, setMspPriceInput] = useState('');
  const [savingMsp, setSavingMsp] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/config');
      const merged = { ...DEFAULT_CONFIG, ...(res.data || {}) };
      setConfig(merged);
      setSavedConfig(merged);
    } catch (err) {
      toast.error(isHi ? 'सेटिंग्स लोड करने में समस्या आई' : 'Failed to load platform settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchBackups = async () => {
    if (!isSuperAdmin) return;
    setBackupsLoading(true);
    try {
      const res = await api.get('/admin/backups');
      setBackups(Array.isArray(res.data?.backups) ? res.data.backups : Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(isHi ? 'बैकअप सूची लोड नहीं हो सकी' : 'Could not load backup history');
    } finally {
      setBackupsLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
    api.get('/dashboard/msp')
      .then((res) => { if (res.data?.data && typeof res.data.data === 'object') setMspRates(res.data.data); })
      .catch(() => { /* ignore */ });
  }, []);

  useEffect(() => {
    if (activeTab === 'backups' && isSuperAdmin) {
      fetchBackups();
    }
  }, [activeTab, isSuperAdmin]);

  const updateField = (key, value) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/admin/config', config);
      setSavedConfig(config);
      toast.success(isHi ? 'सेटिंग्स सफलतापूर्वक सहेजी गईं' : 'Platform settings saved successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || (isHi ? 'सेटिंग्स सहेजने में त्रुटि' : 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig(savedConfig);
    toast(isHi ? 'असहेजे बदलाव रीसेट किए गए' : 'Unsaved changes reverted');
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    try {
      await api.post('/admin/backups');
      toast.success(isHi ? 'नया डेटाबेस बैकअप बन गया' : 'Database backup created successfully');
      fetchBackups();
    } catch (err) {
      toast.error(err?.response?.data?.message || (isHi ? 'बैकअप बनाने में त्रुटि' : 'Backup creation failed'));
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleDownloadBackup = async (filename) => {
    setBusyBackupFile(filename);
    try {
      const res = await api.get(`/admin/backups/download/${encodeURIComponent(filename)}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(isHi ? 'बैकअप डाउनलोड विफल रहा' : 'Backup download failed');
    } finally {
      setBusyBackupFile(null);
    }
  };

  const handleRestoreBackup = async (filename) => {
    const confirmed = window.confirm(
      isHi
        ? `क्या आप वाकई "${filename}" से डेटाबेस रीस्टोर करना चाहते हैं?`
        : `Are you sure you want to restore the database from "${filename}"?`
    );
    if (!confirmed) return;
    setBusyBackupFile(filename);
    try {
      await api.post(`/admin/backups/restore/${encodeURIComponent(filename)}`);
      toast.success(isHi ? 'डेटाबेस सफलतापूर्वक रीस्टोर हो गया' : 'Database restored successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || (isHi ? 'रीस्टोर विफल रहा' : 'Restore failed'));
    } finally {
      setBusyBackupFile(null);
    }
  };

  const handleDeleteBackup = async (filename) => {
    const confirmed = window.confirm(
      isHi ? `क्या आप "${filename}" बैकअप हटाना चाहते हैं?` : `Delete backup "${filename}"?`
    );
    if (!confirmed) return;
    setBusyBackupFile(filename);
    try {
      await api.delete(`/admin/backups/${encodeURIComponent(filename)}`);
      toast.success(isHi ? 'बैकअप हटाया गया' : 'Backup deleted');
      fetchBackups();
    } catch (err) {
      toast.error(isHi ? 'बैकअप हटाने में त्रुटि' : 'Failed to delete backup');
    } finally {
      setBusyBackupFile(null);
    }
  };

  const tabs = [
    { id: 'general', label: isHi ? 'सामान्य और ब्रांडिंग' : 'General & Branding', icon: Settings },
    { id: 'features', label: isHi ? 'सुविधाएं और नियम' : 'Features & Rules', icon: Sliders },
    { id: 'notifications', label: isHi ? 'सूचनाएं व एकीकरण' : 'Alerts & Integrations', icon: Bell },
    { id: 'backups', label: isHi ? 'डेटाबेस बैकअप' : 'Backups & System', icon: Database },
  ];

  const isMaintenance = config.maintenanceMode === 'enabled';

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-card rounded-2xl shadow-sm border border-border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-foreground font-heading">
                {isHi ? 'प्लेटफ़ॉर्म सेटिंग्स' : 'Platform Settings'}
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  isMaintenance
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {isMaintenance ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                {isMaintenance
                  ? (isHi ? 'मेंटेनेंस मोड चालू' : 'Maintenance Mode')
                  : (isHi ? 'सिस्टम लाइव' : 'System Live')}
              </span>
              {isDirty && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {isHi ? 'असहेजे बदलाव' : 'Unsaved Changes'}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isHi
                ? 'ग्रामसाथी पहचान, सेवा नियम, रखरखाव मोड, सूचनाएं और डेटाबेस बैकअप प्रबंधित करें'
                : 'Configure GramSathi identity, service rules, maintenance mode, alerts, and database backups'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isDirty && (
            <Button variant="outline" size="sm" onClick={handleReset} disabled={saving}>
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              {isHi ? 'रीसेट करें' : 'Reset'}
            </Button>
          )}
          <Button variant="save" size="sm" onClick={handleSave} disabled={saving || loading || !isDirty}>
            {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Save className="w-4 h-4 mr-1.5" />}
            {saving
              ? (isHi ? 'सहेजा जा रहा है...' : 'Saving...')
              : (isHi ? 'कॉन्फ़िगरेशन सहेजें' : 'Save Configuration')}
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Tab Panel */}
      {loading ? (
        <div className="bg-card rounded-2xl border border-border p-12 flex flex-col items-center justify-center text-muted-foreground gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
          <p className="text-xs font-medium">{isHi ? 'सेटिंग्स लोड हो रही हैं...' : 'Loading platform configuration...'}</p>
        </div>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm border border-border p-5 sm:p-7">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-foreground font-heading">
                  {isHi ? 'ब्रांडिंग और संपर्क विवरण' : 'Branding & Contact Details'}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isHi ? 'पोर्टल का नाम, हेल्पलाइन और डिफ़ॉल्ट पंचायत क्षेत्र सेट करें' : 'Set portal identity, helpline contacts, and default region'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'प्लेटफ़ॉर्म का नाम' : 'Platform Name'}
                  </label>
                  <input
                    type="text"
                    value={config.platformName}
                    onChange={(e) => updateField('platformName', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    {isHi ? 'डिफ़ॉल्ट भाषा' : 'Default Language'}
                  </label>
                  <select
                    value={config.defaultLanguage}
                    onChange={(e) => updateField('defaultLanguage', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="hi">{isHi ? 'हिन्दी (Hindi)' : 'Hindi (हिन्दी)'}</option>
                    <option value="en">{isHi ? 'अंग्रेज़ी (English)' : 'English'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    {isHi ? 'सहायता ईमेल' : 'Support Email'}
                  </label>
                  <input
                    type="email"
                    value={config.supportEmail}
                    onChange={(e) => updateField('supportEmail', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                    {isHi ? 'किसान हेल्पलाइन नंबर' : 'Support Helpline'}
                  </label>
                  <input
                    type="text"
                    value={config.supportPhone}
                    onChange={(e) => updateField('supportPhone', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'डिफ़ॉल्ट ज़िला' : 'Default District'}
                  </label>
                  <input
                    type="text"
                    value={config.defaultDistrict}
                    onChange={(e) => updateField('defaultDistrict', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'डिफ़ॉल्ट राज्य' : 'Default State'}
                  </label>
                  <input
                    type="text"
                    value={config.defaultState}
                    onChange={(e) => updateField('defaultState', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'टैगलाइन (अंग्रेज़ी)' : 'Tagline (English)'}
                  </label>
                  <input
                    type="text"
                    value={config.taglineEn}
                    onChange={(e) => updateField('taglineEn', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'टैगलाइन (हिन्दी)' : 'Tagline (Hindi)'}
                  </label>
                  <input
                    type="text"
                    value={config.taglineHi}
                    onChange={(e) => updateField('taglineHi', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Maintenance Mode Card */}
              <div className={`p-5 rounded-2xl border ${
                isMaintenance
                  ? 'border-amber-300 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/20'
                  : 'border-border bg-muted/20'
              } space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className={`w-5 h-5 mt-0.5 ${isMaintenance ? 'text-amber-600' : 'text-muted-foreground'}`} />
                    <div>
                      <h4 className="text-sm font-bold text-foreground">
                        {isHi ? 'मेंटेनेंस मोड' : 'Maintenance Mode'}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {isHi
                          ? 'चालू होने पर सामान्य उपयोगकर्ता अस्थायी रूप से सेवाएं नहीं देख पाएंगे (केवल एडमिन एक्सेस)।'
                          : 'When enabled, public users see a maintenance banner while admins keep full access.'}
                      </p>
                    </div>
                  </div>
                  <select
                    value={config.maintenanceMode}
                    onChange={(e) => updateField('maintenanceMode', e.target.value)}
                    className="px-3.5 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    <option value="disabled">{isHi ? 'बंद (Disabled)' : 'Disabled'}</option>
                    <option value="enabled">{isHi ? 'चालू (केवल एडमिन)' : 'Enabled (Admin Only)'}</option>
                  </select>
                </div>

                {isMaintenance && (
                  <div>
                    <label className="block text-xs font-bold text-foreground mb-1.5">
                      {isHi ? 'मेंटेनेंस संदेश' : 'Maintenance Banner Message'}
                    </label>
                    <textarea
                      rows={2}
                      value={config.maintenanceMessage}
                      onChange={(e) => updateField('maintenanceMessage', e.target.value)}
                      className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>
                )}
              </div>

              <div className="pt-5 border-t border-border space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    {isHi ? 'सरकारी MSP दरें प्रबंधन (Mandi MSP Rates)' : 'Mandi Govt MSP Rates Manager (₹/Qtl)'}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {isHi ? 'फसल का नाम और सरकारी MSP (₹/क्विंटल) जोड़ें — मंडी पेज पर लाइव तुलना दिखेगी।' : 'Configure official MSP per crop (₹/Qtl) for live comparison on Mandi page.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={mspCropInput}
                    onChange={(e) => setMspCropInput(e.target.value)}
                    placeholder={isHi ? 'फसल (जैसे: wheat, paddy, mustard)' : 'Crop key (e.g. wheat, paddy, mustard)'}
                    className="flex-1 min-w-[160px] px-3 py-2 bg-background border border-border rounded-xl text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={mspPriceInput}
                    onChange={(e) => setMspPriceInput(e.target.value)}
                    placeholder={isHi ? 'MSP (₹/क्विंटल)' : 'MSP (₹/Qtl)'}
                    className="w-36 px-3 py-2 bg-background border border-border rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingMsp}
                    onClick={async () => {
                      const key = mspCropInput.trim().toLowerCase();
                      const val = Number(mspPriceInput);
                      if (!key || !Number.isFinite(val) || val <= 0) {
                        return toast.error(isHi ? 'सही फसल और MSP दर्ज करें' : 'Enter valid crop and MSP');
                      }
                      const next = { ...mspRates, [key]: val };
                      try {
                        setSavingMsp(true);
                        await api.put('/dashboard/admin/msp', { rates: next });
                        setMspRates(next);
                        setMspCropInput('');
                        setMspPriceInput('');
                        toast.success(isHi ? 'MSP दर सहेजी गई' : 'MSP rate saved');
                      } catch (err) {
                        toast.error(err.response?.data?.message || 'Failed to save MSP');
                      } finally {
                        setSavingMsp(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savingMsp ? '...' : (isHi ? '+ MSP जोड़ें' : '+ Save MSP')}
                  </button>
                </div>
                {Object.keys(mspRates).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(mspRates).map(([crop, price]) => (
                      <span key={crop} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-bold">
                        <span className="capitalize">{crop}: ₹{price}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = { ...mspRates };
                            delete next[crop];
                            try {
                              await api.put('/dashboard/admin/msp', { rates: next });
                              setMspRates(next);
                              toast.success('Removed');
                            } catch {
                              toast.error('Failed');
                            }
                          }}
                          className="text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'features' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-foreground font-heading flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  {isHi ? 'मॉड्यूल नियंत्रण और सेवा सीमाएं' : 'Module Controls & Operational Limits'}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isHi ? 'प्लेटफ़ॉर्म की प्रमुख सुविधाओं को चालू/बंद करें और बुकिंग नियम सेट करें' : 'Toggle platform modules and configure booking/SOS thresholds'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <ToggleRow
                  label={isHi ? 'AI ग्राम साथी चैट' : 'AI Gram Sathi Assistant'}
                  description={isHi ? 'किसानों के लिए हिंदी/अंग्रेज़ी AI कृषि सलाह' : 'Conversational AI farming & scheme guidance'}
                  checked={config.enableAI}
                  onChange={(v) => updateField('enableAI', v)}
                  badge="AI"
                />
                <ToggleRow
                  label={isHi ? 'फसल डॉक्टर (रोग पहचान)' : 'Crop Doctor (Leaf Scan)'}
                  description={isHi ? 'पत्ती की फोटो से फसल रोग विश्लेषण' : 'Image-based crop disease diagnostics'}
                  checked={config.enableCropDoctor}
                  onChange={(v) => updateField('enableCropDoctor', v)}
                />
                <ToggleRow
                  label={isHi ? 'ग्राम बाज़ार मार्केटप्लेस' : 'Gram Bazaar Marketplace'}
                  description={isHi ? 'फसल, बीज, खाद और पशु खरीद-बिक्री' : 'Local crops, seeds, and equipment listings'}
                  checked={config.enableMarketplace}
                  onChange={(v) => updateField('enableMarketplace', v)}
                />
                <ToggleRow
                  label={isHi ? 'ग्राम पंचायत व शिकायत ट्रैकर' : 'Gram Panchayat & Complaints'}
                  description={isHi ? 'वार्ड शिकायतें, विकास कार्य और सूचना पट्ट' : 'Village complaints, works, and notice board'}
                  checked={config.enablePanchayat}
                  onChange={(v) => updateField('enablePanchayat', v)}
                />
                <ToggleRow
                  label={isHi ? 'आपातकालीन SOS अलर्ट' : 'Emergency SOS System'}
                  description={isHi ? 'तुरंत GPS लोकेशन आधारित आपातकालीन सहायता' : 'Live GPS-tagged emergency SOS broadcast'}
                  checked={config.enableSOS}
                  onChange={(v) => updateField('enableSOS', v)}
                />
                <ToggleRow
                  label={isHi ? 'सेवा प्रदाता स्वतः स्वीकृति' : 'Auto-Approve Service Providers'}
                  description={isHi ? 'नए प्रदाताओं को बिना मैन्युअल KYC के सक्रिय करें' : 'Activate new providers without manual KYC review'}
                  checked={config.autoApproveProviders}
                  onChange={(v) => updateField('autoApproveProviders', v)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'प्लेटफ़ॉर्म सेवा शुल्क (%)' : 'Platform Service Fee (%)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={config.platformFeePercent}
                    onChange={(e) => updateField('platformFeePercent', Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'अधिकतम सक्रिय बुकिंग / उपयोगकर्ता' : 'Max Active Bookings / User'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={config.maxActiveBookings}
                    onChange={(e) => updateField('maxActiveBookings', Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    {isHi ? 'SOS अलर्ट दायरा (किमी)' : 'SOS Broadcast Radius (km)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={config.sosRadiusKm}
                    onChange={(e) => updateField('sosRadiusKm', Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="pt-5 border-t border-border space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    {isHi ? 'सरकारी MSP दरें प्रबंधन (Mandi MSP Rates)' : 'Mandi Govt MSP Rates Manager (₹/Qtl)'}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {isHi ? 'फसल का नाम और सरकारी MSP (₹/क्विंटल) जोड़ें — मंडी पेज पर लाइव तुलना दिखेगी।' : 'Configure official MSP per crop (₹/Qtl) for live comparison on Mandi page.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={mspCropInput}
                    onChange={(e) => setMspCropInput(e.target.value)}
                    placeholder={isHi ? 'फसल (जैसे: wheat, paddy, mustard)' : 'Crop key (e.g. wheat, paddy, mustard)'}
                    className="flex-1 min-w-[160px] px-3 py-2 bg-background border border-border rounded-xl text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={mspPriceInput}
                    onChange={(e) => setMspPriceInput(e.target.value)}
                    placeholder={isHi ? 'MSP (₹/क्विंटल)' : 'MSP (₹/Qtl)'}
                    className="w-36 px-3 py-2 bg-background border border-border rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingMsp}
                    onClick={async () => {
                      const key = mspCropInput.trim().toLowerCase();
                      const val = Number(mspPriceInput);
                      if (!key || !Number.isFinite(val) || val <= 0) {
                        return toast.error(isHi ? 'सही फसल और MSP दर्ज करें' : 'Enter valid crop and MSP');
                      }
                      const next = { ...mspRates, [key]: val };
                      try {
                        setSavingMsp(true);
                        await api.put('/dashboard/admin/msp', { rates: next });
                        setMspRates(next);
                        setMspCropInput('');
                        setMspPriceInput('');
                        toast.success(isHi ? 'MSP दर सहेजी गई' : 'MSP rate saved');
                      } catch (err) {
                        toast.error(err.response?.data?.message || 'Failed to save MSP');
                      } finally {
                        setSavingMsp(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savingMsp ? '...' : (isHi ? '+ MSP जोड़ें' : '+ Save MSP')}
                  </button>
                </div>
                {Object.keys(mspRates).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(mspRates).map(([crop, price]) => (
                      <span key={crop} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-bold">
                        <span className="capitalize">{crop}: ₹{price}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = { ...mspRates };
                            delete next[crop];
                            try {
                              await api.put('/dashboard/admin/msp', { rates: next });
                              setMspRates(next);
                              toast.success('Removed');
                            } catch {
                              toast.error('Failed');
                            }
                          }}
                          className="text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-foreground font-heading">
                  {isHi ? 'सूचना चैनल और सिंक सेटिंग्स' : 'Notification Channels & Sync'}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isHi ? 'SMS, ईमेल, पुश नोटिफिकेशन और मौसम/मंडी डेटा सिंक अंतराल चुनें' : 'Configure SMS, email, push alerts, and live weather/mandi sync intervals'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <ToggleRow
                  label={isHi ? 'पुश नोटिफिकेशन (FCM)' : 'Push Alerts (FCM)'}
                  description={isHi ? 'ब्राउज़र और मोबाइल ऐप अलर्ट' : 'Real-time web & mobile push'}
                  checked={config.enablePushAlerts}
                  onChange={(v) => updateField('enablePushAlerts', v)}
                />
                <ToggleRow
                  label={isHi ? 'SMS / WhatsApp अलर्ट' : 'SMS / WhatsApp Alerts'}
                  description={isHi ? 'बुकिंग और SOS के लिए SMS सूचना' : 'Booking & SOS SMS dispatch'}
                  checked={config.enableSmsAlerts}
                  onChange={(v) => updateField('enableSmsAlerts', v)}
                />
                <ToggleRow
                  label={isHi ? 'ईमेल सूचनाएं' : 'Email Notifications'}
                  description={isHi ? 'रिपोर्ट और रसीद ईमेल द्वारा' : 'Receipts & system reports'}
                  checked={config.enableEmailAlerts}
                  onChange={(v) => updateField('enableEmailAlerts', v)}
                />
              </div>

              <div className="max-w-xs">
                <label className="block text-xs font-bold text-foreground mb-1.5">
                  {isHi ? 'मौसम और मंडी भाव सिंक (मिनट)' : 'Weather & Mandi Sync Interval (mins)'}
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={config.weatherSyncMinutes}
                  onChange={(e) => updateField('weatherSyncMinutes', Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground"
                />
              </div>

              {/* Super Admin Only SMTP */}
              <div className="pt-4 border-t border-border space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-emerald-600" />
                      {isHi ? 'SMTP ईमेल सर्वर कॉन्फ़िगरेशन' : 'SMTP Email Server Configuration'}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {isHi ? 'केवल सुपर एडमिन द्वारा संपादन योग्य' : 'Editable by Super Admin only'}
                    </p>
                  </div>
                </div>

                {isSuperAdmin ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1.5">SMTP Host</label>
                      <input
                        type="text"
                        placeholder="smtp.gmail.com"
                        value={config.smtpHost}
                        onChange={(e) => updateField('smtpHost', e.target.value)}
                        className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1.5">SMTP Port</label>
                      <input
                        type="text"
                        placeholder="587"
                        value={config.smtpPort}
                        onChange={(e) => updateField('smtpPort', e.target.value)}
                        className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1.5">SMTP User</label>
                      <input
                        type="text"
                        value={config.smtpUser}
                        onChange={(e) => updateField('smtpUser', e.target.value)}
                        className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1.5">SMTP Password / App Key</label>
                      <input
                        type="password"
                        value={config.smtpPass}
                        onChange={(e) => updateField('smtpPass', e.target.value)}
                        className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm text-foreground"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    {isHi
                      ? 'SMTP और API पासवर्ड केवल सुपर एडमिन (Super Admin) देख या बदल सकते हैं।'
                      : 'SMTP credentials and API keys can only be viewed or modified by a Super Admin.'}
                  </div>
                )}
              </div>

              <div className="pt-5 border-t border-border space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    {isHi ? 'सरकारी MSP दरें प्रबंधन (Mandi MSP Rates)' : 'Mandi Govt MSP Rates Manager (₹/Qtl)'}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {isHi ? 'फसल का नाम और सरकारी MSP (₹/क्विंटल) जोड़ें — मंडी पेज पर लाइव तुलना दिखेगी।' : 'Configure official MSP per crop (₹/Qtl) for live comparison on Mandi page.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={mspCropInput}
                    onChange={(e) => setMspCropInput(e.target.value)}
                    placeholder={isHi ? 'फसल (जैसे: wheat, paddy, mustard)' : 'Crop key (e.g. wheat, paddy, mustard)'}
                    className="flex-1 min-w-[160px] px-3 py-2 bg-background border border-border rounded-xl text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={mspPriceInput}
                    onChange={(e) => setMspPriceInput(e.target.value)}
                    placeholder={isHi ? 'MSP (₹/क्विंटल)' : 'MSP (₹/Qtl)'}
                    className="w-36 px-3 py-2 bg-background border border-border rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingMsp}
                    onClick={async () => {
                      const key = mspCropInput.trim().toLowerCase();
                      const val = Number(mspPriceInput);
                      if (!key || !Number.isFinite(val) || val <= 0) {
                        return toast.error(isHi ? 'सही फसल और MSP दर्ज करें' : 'Enter valid crop and MSP');
                      }
                      const next = { ...mspRates, [key]: val };
                      try {
                        setSavingMsp(true);
                        await api.put('/dashboard/admin/msp', { rates: next });
                        setMspRates(next);
                        setMspCropInput('');
                        setMspPriceInput('');
                        toast.success(isHi ? 'MSP दर सहेजी गई' : 'MSP rate saved');
                      } catch (err) {
                        toast.error(err.response?.data?.message || 'Failed to save MSP');
                      } finally {
                        setSavingMsp(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savingMsp ? '...' : (isHi ? '+ MSP जोड़ें' : '+ Save MSP')}
                  </button>
                </div>
                {Object.keys(mspRates).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(mspRates).map(([crop, price]) => (
                      <span key={crop} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-bold">
                        <span className="capitalize">{crop}: ₹{price}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = { ...mspRates };
                            delete next[crop];
                            try {
                              await api.put('/dashboard/admin/msp', { rates: next });
                              setMspRates(next);
                              toast.success('Removed');
                            } catch {
                              toast.error('Failed');
                            }
                          }}
                          className="text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'backups' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-foreground font-heading flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-emerald-600" />
                    {isHi ? 'डेटाबेस बैकअप और रीस्टोर' : 'Database Backup & Restore'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isHi
                      ? 'MongoDB डेटाबेस का मैन्युअल स्नैपशॉट बनाएं, डाउनलोड करें या रीस्टोर करें'
                      : 'Create, download, or restore compressed MongoDB database snapshots'}
                  </p>
                </div>

                {isSuperAdmin && (
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={fetchBackups} disabled={backupsLoading}>
                      <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${backupsLoading ? 'animate-spin' : ''}`} />
                      {isHi ? 'रिफ्रेश' : 'Refresh'}
                    </Button>
                    <Button variant="save" size="sm" onClick={handleCreateBackup} disabled={creatingBackup}>
                      {creatingBackup ? (
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Database className="w-3.5 h-3.5 mr-1.5" />
                      )}
                      {creatingBackup
                        ? (isHi ? 'बैकअप बन रहा है...' : 'Creating...')
                        : (isHi ? 'नया बैकअप बनाएं' : 'Create Backup')}
                    </Button>
                  </div>
                )}
              </div>

              {!isSuperAdmin ? (
                <div className="p-6 rounded-2xl bg-muted/40 border border-border text-center space-y-2">
                  <Lock className="w-8 h-8 text-muted-foreground mx-auto" />
                  <h4 className="text-sm font-bold text-foreground">
                    {isHi ? 'सुपर एडमिन अनुमति आवश्यक' : 'Super Admin Access Required'}
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    {isHi
                      ? 'सुरक्षा कारणों से डेटाबेस बैकअप बनाना, डाउनलोड करना और रीस्टोर करना केवल सुपर एडमिन के लिए उपलब्ध है।'
                      : 'For security reasons, creating, downloading, or restoring database backups is restricted to Super Admin accounts.'}
                  </p>
                </div>
              ) : backupsLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  {isHi ? 'बैकअप इतिहास लोड हो रहा है...' : 'Loading backup history...'}
                </div>
              ) : backups.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-border rounded-2xl text-xs text-muted-foreground">
                  {isHi
                    ? 'अभी कोई डेटाबेस बैकअप उपलब्ध नहीं है। ऊपर "नया बैकअप बनाएं" पर क्लिक करें।'
                    : 'No database backups found yet. Click "Create Backup" above to generate one.'}
                </div>
              ) : (
                <div className="overflow-x-auto border border-border rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-muted/40">
                      <tr>
                        <th className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          {isHi ? 'फ़ाइल नाम' : 'Filename'}
                        </th>
                        <th className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          {isHi ? 'प्रकार' : 'Type'}
                        </th>
                        <th className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          {isHi ? 'आकार' : 'Size'}
                        </th>
                        <th className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          {isHi ? 'दिनांक' : 'Created At'}
                        </th>
                        <th className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground text-right">
                          {isHi ? 'कार्रवाई' : 'Actions'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-xs">
                      {backups.map((b) => {
                        const filename = b.filename || b.name;
                        const busy = busyBackupFile === filename;
                        return (
                          <tr key={filename} className="hover:bg-muted/20">
                            <td className="px-4 py-3 font-mono font-medium text-foreground">{filename}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                {b.type || 'manual'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {b.size ? `${(b.size / 1024).toFixed(1)} KB` : '—'}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {b.timestamp || b.createdAt ? new Date(b.timestamp || b.createdAt).toLocaleString() : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDownloadBackup(filename)}
                                  className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground"
                                  title={isHi ? 'डाउनलोड करें' : 'Download'}
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleRestoreBackup(filename)}
                                  className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300 text-[11px] font-bold"
                                >
                                  {isHi ? 'रीस्टोर' : 'Restore'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDeleteBackup(filename)}
                                  className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                                  title={isHi ? 'हटाएं' : 'Delete'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminSettings;
