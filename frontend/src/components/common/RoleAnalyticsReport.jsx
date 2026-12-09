import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  FileSpreadsheet, FileText, Download, BarChart3, PieChart as PieIcon,
  LayoutDashboard, Search, ArrowRight, Clock, CheckCircle2, AlertCircle
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { exportToExcel, exportToCsv, exportToPdf } from '../../utils/reportExporter';

const CHART_COLORS = ['#059669', '#0284c7', '#f59e0b', '#e11d48', '#7c3aed', '#0d9488'];

// 1. SEPARATE DASHBOARD VIEW (Clean Executive Overview, Progress Gauge, Recent Activity, Notices & Quick Actions)
export const RoleDashboardView = ({
  title,
  subtitle,
  kpis = [],
  recentTitle,
  recentItems = [],
  quickActions = [],
  highlights = [],
  completionPct,
  extraSections = null
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  const kpiAccents = [
    { iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', border: 'hover:border-emerald-400' },
    { iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', border: 'hover:border-amber-400' },
    { iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400', border: 'hover:border-sky-400' },
    { iconBg: 'bg-violet-500/10 text-violet-600 dark:text-violet-400', border: 'hover:border-violet-400' },
  ];

  // Compute an overall completion ratio cleanly (respect explicit prop or % KPI value)
  const kpi2Str = String(kpis[2]?.value ?? '');
  const totalNum = Number(String(kpis[0]?.value ?? 0).replace(/[^\d.]/g, '')) || 0;
  const doneNum = Number(kpi2Str.replace(/[^\d.]/g, '')) || 0;
  const pct = typeof completionPct === 'number'
    ? Math.max(0, Math.min(100, Math.round(completionPct)))
    : kpi2Str.includes('%')
      ? Math.max(0, Math.min(100, Math.round(doneNum)))
      : totalNum > 0
        ? Math.min(100, Math.round((doneNum / totalNum) * 100))
        : 0;

  return (
    <div className="space-y-3">
      {/* Sleek Action & Jurisdiction Strip (No redundant big title box) */}
      <div className="bg-gradient-to-r from-emerald-600/10 via-card to-sky-600/5 rounded-xl border border-emerald-500/20 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            {isHi ? 'लाइव' : 'LIVE'}
          </span>
          <span className="text-xs font-bold text-foreground truncate">{subtitle || title}</span>
        </div>
        {quickActions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {quickActions.map((qa) => (
              <button
                key={qa.label}
                type="button"
                onClick={qa.onClick}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-card hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 inline-flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
              >
                <span>{qa.label}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Clickable KPI Cards with Icon Badges */}
      {kpis.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {kpis.map((k, idx) => {
            const clickable = typeof k.onClick === 'function';
            const Tag = clickable ? 'button' : 'div';
            const accent = kpiAccents[idx % kpiAccents.length];
            const KpiIcon = idx === 0 ? LayoutDashboard : idx === 1 ? Clock : idx === 2 ? CheckCircle2 : BarChart3;
            return (
              <Tag
                key={k.label}
                type={clickable ? 'button' : undefined}
                onClick={k.onClick}
                className={`bg-card rounded-xl border border-border p-3 shadow-xs text-left transition-all flex items-center gap-3 ${
                  clickable ? `cursor-pointer ${accent.border} hover:shadow-sm active:scale-[0.99]` : ''
                }`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg}`}>
                  <KpiIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">{k.label}</div>
                  <div className={`text-lg font-black leading-tight mt-0.5 ${k.tone || 'text-foreground'}`}>{k.value}</div>
                  {k.hint && <div className="text-[10px] text-muted-foreground truncate">{k.hint}</div>}
                </div>
              </Tag>
            );
          })}
        </div>
      )}

      {/* Main Dashboard Grid: Recent Activity + Operational Summary & Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              {recentTitle || (isHi ? 'ताज़ा गतिविधियां' : 'Recent Activity')}
            </h4>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground">
              {recentItems.length} {isHi ? 'प्रविष्टियां' : 'items'}
            </span>
          </div>
          {recentItems.length === 0 ? (
            <div className="py-8 text-center space-y-2 bg-muted/20 rounded-xl border border-dashed border-border">
              <p className="text-xs font-medium text-muted-foreground">
                {isHi ? 'अभी कोई हाल की गतिविधि दर्ज नहीं है।' : 'No recent activity recorded yet.'}
              </p>
              {quickActions[0] && (
                <button
                  type="button"
                  onClick={quickActions[0].onClick}
                  className="px-3 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{quickActions[0].label}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {recentItems.slice(0, 6).map((item, idx) => (
                <div
                  key={item.id || idx}
                  onClick={item.onClick}
                  className={`p-2.5 rounded-lg border border-border/70 bg-background/60 hover:bg-muted/30 transition-colors flex items-center justify-between gap-2 ${
                    item.onClick ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">{item.title}</div>
                    {item.meta && <div className="text-[11px] text-muted-foreground truncate">{item.meta}</div>}
                  </div>
                  {item.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0 uppercase">
                      {item.badge}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/60 pb-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
            {isHi ? 'कार्य प्रगति व सारांश' : 'Performance & Summary'}
          </h4>

          {/* Progress Bar */}
          <div className="p-3 rounded-xl bg-muted/30 border border-border/70 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-muted-foreground">{isHi ? 'निस्तारण / पूर्णता दर' : 'Completion Rate'}</span>
              <span className="text-emerald-600">{pct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>

          {highlights.length > 0 && (
            <div className="space-y-2">
              {highlights.map((h) => (
                <div key={h.label} className="p-2.5 rounded-lg bg-background/60 border border-border/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-xs font-medium text-foreground truncate">{h.label}</span>
                  </div>
                  <span className="text-xs font-black text-foreground shrink-0 px-2 py-0.5 rounded bg-muted">{h.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {extraSections}
    </div>
  );
};

// 2. SEPARATE ANALYTICS VIEW (KPIs + Interactive Charts Only)
export const RoleAnalyticsView = ({
  title,
  subtitle,
  kpis = [],
  barData = [],
  barTitle,
  pieData = [],
  pieTitle
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  return (
    <div className="space-y-3">
      <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs">
        <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          {title}
        </h3>
        {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>

      {kpis.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {kpis.map((k) => {
            const clickable = typeof k.onClick === 'function';
            const Tag = clickable ? 'button' : 'div';
            return (
              <Tag
                key={k.label}
                type={clickable ? 'button' : undefined}
                onClick={k.onClick}
                className={`bg-card rounded-xl border border-border p-3 shadow-xs text-left transition-all ${
                  clickable ? 'cursor-pointer hover:border-emerald-400 hover:shadow-sm active:scale-[0.99]' : ''
                }`}
              >
                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{k.label}</div>
                <div className={`text-lg font-black mt-0.5 ${k.tone || 'text-foreground'}`}>{k.value}</div>
                {k.hint && <div className="text-[10px] text-muted-foreground mt-0.5">{k.hint}</div>}
              </Tag>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 bg-card rounded-xl border border-border p-3.5 shadow-xs">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            {barTitle || (isHi ? 'श्रेणीवार विश्लेषण' : 'Category Breakdown')}
          </h4>
          {barData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
              {isHi ? 'चार्ट के लिए डेटा उपलब्ध नहीं है' : 'No chart data available yet'}
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                  <Bar dataKey="value" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-card rounded-xl border border-border p-3.5 shadow-xs">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
            <PieIcon className="w-3.5 h-3.5 text-sky-600" />
            {pieTitle || (isHi ? 'स्थिति वितरण' : 'Status Distribution')}
          </h4>
          {(pieData || []).every((d) => !d?.value) ? (
            <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
              {isHi ? 'वितरण डेटा उपलब्ध नहीं है' : 'No status distribution data yet'}
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={(pieData || []).filter((d) => d && d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={44}
                    outerRadius={74}
                    paddingAngle={3}
                  >
                    {(pieData || [])
                      .filter((d) => d && d.value > 0)
                      .map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {extraSections}
    </div>
  );
};

// 3. SEPARATE REPORTS VIEW (All Records + Search/Filter + Excel, PDF, CSV Download)
export const RoleReportsView = ({
  title,
  subtitle,
  filename = 'gramsathi-report',
  kpis = [],
  columns = [],
  rows = []
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const uniqueStatuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const rowText = columns
          .map((c) => (typeof c.accessor === 'function' ? c.accessor(r) : r[c.key]))
          .join(' ')
          .toLowerCase();
        if (!rowText.includes(q)) return false;
      }
      return true;
    });
  }, [rows, columns, search, statusFilter]);

  const handleExcel = () => {
    exportToExcel({ filename, title, subtitle, kpis, columns, rows: filteredRows });
    toast.success(isHi ? 'Excel रिपोर्ट डाउनलोड हो गई' : 'Excel report downloaded');
  };

  const handlePdf = () => {
    const ok = exportToPdf({ title, subtitle, kpis, columns, rows: filteredRows });
    if (!ok) toast.error(isHi ? 'कृपया ब्राउज़र पॉपअप अनुमति दें' : 'Please allow popups to export PDF');
  };

  const handleCsv = () => {
    exportToCsv({ filename, columns, rows: filteredRows });
    toast.success(isHi ? 'CSV रिपोर्ट डाउनलोड हो गई' : 'CSV report downloaded');
  };

  return (
    <div className="space-y-3">
      <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            {title}
          </h3>
          {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExcel}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {isHi ? 'Excel डाउनलोड' : 'Export Excel'}
          </button>
          <button
            type="button"
            onClick={handlePdf}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {isHi ? 'PDF डाउनलोड' : 'Export PDF'}
          </button>
          <button
            type="button"
            onClick={handleCsv}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-border bg-background hover:bg-muted text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            CSV
          </button>
        </div>
      </div>

      {/* Filter Bar + Full Records Table */}
      <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20">
          <span className="text-xs font-bold text-foreground">
            {isHi ? `सभी रिकॉर्ड (${filteredRows.length})` : `All Records (${filteredRows.length})`}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isHi ? 'रिकॉर्ड खोजें...' : 'Search records...'}
                className="pl-8 pr-3 py-1 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
              />
            </div>
            {uniqueStatuses.length > 0 && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-border bg-background text-foreground"
              >
                <option value="all">{isHi ? 'सभी स्थिति' : 'All Statuses'}</option>
                {uniqueStatuses.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-muted/30 border-b border-border text-[10px] font-bold uppercase text-muted-foreground sticky top-0">
              <tr>
                {columns.map((c) => (
                  <th key={c.key || c.label} className="py-2.5 px-3.5 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 text-xs">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length || 1} className="py-10 text-center text-muted-foreground">
                    {isHi ? 'निर्यात के लिए कोई रिकॉर्ड नहीं मिला।' : 'No records found.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((r, i) => (
                  <tr key={r._id || i} className="hover:bg-muted/20">
                    {columns.map((c) => (
                      <td key={c.key || c.label} className="py-2 px-3.5 text-foreground whitespace-nowrap max-w-[240px] truncate">
                        {typeof c.accessor === 'function' ? c.accessor(r) : r[c.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {extraSections}
    </div>
  );
};

// Default export preserved for backwards compatibility
const RoleAnalyticsReport = (props) => (
  <div className="space-y-4">
    <RoleAnalyticsView {...props} />
    <RoleReportsView {...props} />
  </div>
);

export default RoleAnalyticsReport;
