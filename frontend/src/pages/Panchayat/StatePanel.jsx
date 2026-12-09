import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Landmark, Building2, Users, MessageSquareWarning, Megaphone,
  CheckCircle2, Clock, AlertCircle, Send, Trash2, MapPin, RefreshCw, BarChart3,
  LayoutDashboard, FileSpreadsheet
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import ConsoleLayout from '../../components/layout/ConsoleLayout';
import { RoleDashboardView, RoleAnalyticsView, RoleReportsView } from '../../components/common/RoleAnalyticsReport';

const StatePanel = ({ standalone = true }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const statusLabel = (s) => {
    if (!isHi) return s;
    if (s === 'Submitted') return 'लंबित';
    if (s === 'In Progress') return 'प्रगति पर';
    if (s === 'Resolved') return 'निस्तारित';
    return s;
  };
  const roleLabel = (r) => {
    if (!isHi) return r?.replace('_', ' ');
    if (r === 'panchayat_admin') return 'ग्राम प्रधान';
    if (r === 'sachiv') return 'ग्राम सचिव';
    if (r === 'ward_member') return 'वार्ड सदस्य';
    if (r === 'district_admin') return 'ज़िला अधिकारी';
    if (r === 'block_admin') return 'ब्लॉक अधिकारी';
    if (r === 'state_admin') return 'राज्य अधिकारी';
    return r?.replace('_', ' ');
  };
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [officer, setOfficer] = useState(null);
  const [needsAssignment, setNeedsAssignment] = useState(false);
  const [stats, setStats] = useState({});
  const [districts, setDistricts] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [publishing, setPublishing] = useState(false);

  const loadState = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/complaints/state-overview');
      setOfficer(res.data?.officer || null);
      setNeedsAssignment(Boolean(res.data?.needsAssignment));
      setStats(res.data?.stats || {});
      setDistricts(res.data?.districts || []);
      setOfficers(res.data?.officers || []);
      setComplaints(res.data?.data || []);
      setNotices(res.data?.notices || []);
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'राज्य पैनल लोड नहीं हो सका' : 'Failed to load State Panel'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = isHi ? 'राज्य नोडल अधिकारी पैनल | ग्राम साथी' : 'State Nodal Panel | GramSathi';
    loadState();
  }, [loadState, isHi]);

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    try {
      setPublishing(true);
      await api.post('/complaints/notices', {
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        state: officer?.state || '',
      });
      toast.success(isHi ? 'राज्य सूचना प्रकाशित हुई!' : 'State notice published!');
      setNoticeTitle('');
      setNoticeContent('');
      loadState();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रकाशन विफल रहा' : 'Publish failed'));
    } finally {
      setPublishing(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: isHi ? 'डैशबोर्ड' : 'Dashboard', count: null, icon: LayoutDashboard },
    { id: 'districts', label: isHi ? 'ज़िला निगरानी' : 'Districts', count: stats.districtCount || 0, icon: Landmark },
    { id: 'complaints', label: isHi ? 'राज्य शिकायतें' : 'Complaints', count: stats.total || 0, icon: MessageSquareWarning },
    { id: 'officers', label: isHi ? 'अधिकारी नेटवर्क' : 'Officers', count: stats.officerCount || 0, icon: Users },
    { id: 'notices', label: isHi ? 'राज्य निर्देश' : 'State Notices', count: notices.length, icon: Megaphone },
    { id: 'analytics', label: isHi ? 'विश्लेषण' : 'Analytics', count: null, icon: BarChart3 },
    { id: 'reports', label: isHi ? 'रिपोर्ट' : 'Reports', count: null, icon: FileSpreadsheet },
  ];

  const embeddedHeader = (
    <div className="bg-card rounded-xl border border-border px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
          <Landmark className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-foreground leading-tight">
            {isHi ? 'राज्य अधिकारी पैनल' : 'State Nodal Console'}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 p-1 bg-muted/50 rounded-lg border border-border overflow-x-auto">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}{tab.count !== null && tab.count !== undefined ? ` (${tab.count})` : ''}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={loadState}
          className="p-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground cursor-pointer"
          title={isHi ? 'ताज़ा करें' : 'Refresh'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );

  const content = (
    <div className="space-y-3">
      {!standalone && embeddedHeader}
      {needsAssignment && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-300">
          {isHi ? 'कृपया पहले अपनी प्रोफ़ाइल में राज्य (State) सेव करें।' : 'Please save your State in Profile first.'}
        </div>
      )}

      {activeTab !== 'dashboard' && activeTab !== 'analytics' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { label: isHi ? 'सक्रिय ज़िले' : 'Active Districts', val: stats.districtCount || 0, icon: Building2, tone: 'bg-sky-500/10 text-sky-600', onClick: () => setActiveTab('districts') },
          { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', val: stats.total || 0, icon: MessageSquareWarning, tone: 'bg-secondary text-foreground', onClick: () => setActiveTab('complaints') },
          { label: isHi ? 'लंबित / प्रगति' : 'Pending / Active', val: (stats.submitted || 0) + (stats.inProgress || 0), icon: Clock, tone: 'bg-amber-500/10 text-amber-600', onClick: () => setActiveTab('complaints') },
          { label: isHi ? 'निस्तारित' : 'Resolved', val: stats.resolved || 0, icon: CheckCircle2, tone: 'bg-emerald-500/10 text-emerald-600', onClick: () => setActiveTab('complaints') },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" onClick={k.onClick} className="bg-card p-2.5 rounded-xl border border-border flex items-center gap-2.5 shadow-xs cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all text-left">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${k.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-muted-foreground uppercase">{k.label}</div>
                <div className="text-lg font-black text-foreground">{k.val}</div>
              </div>
            </button>
          );
        })}
        </div>
      )}

      {activeTab === 'districts' && (
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
          <div className="px-3.5 py-2.5 border-b border-border text-xs font-extrabold text-foreground">
            {isHi ? 'ज़िला-वार शिकायत व निस्तारण रिपोर्ट' : 'District-wise Summary'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/60 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 px-3">{isHi ? 'ज़िला' : 'District'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'कुल' : 'Total'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'लंबित' : 'Pending'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'प्रगति' : 'In Progress'}</th>
                  <th className="py-2 px-3 text-center">{isHi ? 'हल' : 'Resolved'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {districts.length === 0 ? (
                  <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">{isHi ? 'कोई डेटा नहीं मिला।' : 'No district activity yet.'}</td></tr>
                ) : districts.map((d) => (
                  <tr key={d._id || 'unknown'} className="hover:bg-secondary/30">
                    <td className="py-2 px-3 font-bold text-foreground flex items-center gap-1"><MapPin className="w-3 h-3 text-emerald-600" /> {d._id || (isHi ? 'असाइन नहीं' : 'Unassigned')}</td>
                    <td className="py-2 px-3 text-center font-bold">{d.total}</td>
                    <td className="py-2 px-3 text-center text-amber-600 font-bold">{d.submitted}</td>
                    <td className="py-2 px-3 text-center text-sky-600 font-bold">{d.inProgress}</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">{d.resolved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="bg-card rounded-xl border border-border p-3 space-y-2 shadow-xs">
          {complaints.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">{isHi ? 'कोई शिकायत नहीं मिली।' : 'No complaints found.'}</div>
          ) : complaints.map((c) => (
            <div key={c._id} className="p-2.5 rounded-xl border border-border bg-secondary/15 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-foreground">{c.ticketId} · {c.category} ({c.district || c.village})</div>
                <div className="text-[11px] text-muted-foreground">{c.description}</div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-secondary">{statusLabel(c.status)}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'officers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {officers.length === 0 ? (
            <div className="col-span-full bg-card p-6 rounded-xl border border-border text-center text-xs text-muted-foreground">{isHi ? 'कोई अधिकारी नहीं।' : 'No officers assigned.'}</div>
          ) : officers.map((o) => (
            <div key={o._id} className="bg-card p-2.5 rounded-xl border border-border">
              <div className="text-xs font-bold text-foreground">{o.name || o.email}</div>
              <div className="text-[10px] font-extrabold text-emerald-600 uppercase">{roleLabel(o.role)}</div>
              <div className="text-[11px] text-muted-foreground">{[o.village, o.block, o.district].filter(Boolean).join(', ')}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <form onSubmit={handlePublishNotice} className="lg:col-span-5 bg-card rounded-xl border border-border p-3 space-y-2">
            <h3 className="text-xs font-extrabold uppercase text-foreground">{isHi ? 'राज्य निर्देश जारी करें' : 'Publish State Notice'}</h3>
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder={isHi ? 'शीर्षक' : 'Notice title'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <textarea rows={3} value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} placeholder={isHi ? 'विवरण लिखें...' : 'Official directive...'} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background" required />
            <button type="submit" disabled={publishing} className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Send className="w-3.5 h-3.5" /> {publishing ? (isHi ? 'जारी हो रहा...' : 'Publishing...') : (isHi ? 'प्रकाशित करें' : 'Publish')}
            </button>
          </form>
          <div className="lg:col-span-7 space-y-2">
            {notices.map((n) => (
              <div key={n._id} className="bg-card p-2.5 rounded-xl border border-border flex justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-foreground">{n.title}</div>
                  <div className="text-[11px] text-muted-foreground">{n.content}</div>
                </div>
                <button type="button" onClick={async () => { await api.delete(`/complaints/notices/${n._id}`); loadState(); }} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'dashboard' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        return (
          <RoleDashboardView
            title={isHi ? 'राज्य नोडल डैशबोर्ड' : 'State Nodal Dashboard'}
            subtitle={officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
            completionPct={resRate}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'सक्रिय ज़िले' : 'Districts', value: stats.districtCount || districts.length, tone: 'text-sky-600', hint: `${stats.officerCount || officers.length} ${isHi ? 'अधिकारी' : 'officers'}`, onClick: () => setActiveTab('districts') },
            ]}
            recentTitle={isHi ? 'ताज़ा राज्य शिकायतें' : 'Recent State Complaints'}
            recentItems={complaints.slice(0, 5).map((c) => ({
              id: c._id,
              title: `${c.ticketId || c._id} — ${c.district || c.village || (isHi ? 'ज़िला' : 'District')}`,
              meta: `${c.village || '—'} · ${c.category || '—'} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}`,
              badge: statusLabel(c.status),
              onClick: () => setActiveTab('complaints'),
            }))}
            highlights={[
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%` },
              { label: isHi ? 'सक्रिय राज्य निर्देश' : 'Active State Notices', value: notices.length },
              { label: isHi ? 'निगरानी अधीन ज़िले' : 'Monitored Districts', value: stats.districtCount || districts.length },
              { label: isHi ? 'अधिकारी नेटवर्क' : 'Officer Network', value: stats.officerCount || officers.length },
            ]}
            quickActions={[
              { label: isHi ? 'शिकायतें देखें' : 'Complaints', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'विश्लेषण' : 'Analytics', onClick: () => setActiveTab('analytics') },
              { label: isHi ? 'रिपोर्ट डाउनलोड' : 'Reports', onClick: () => setActiveTab('reports') },
            ]}
            extraSections={(
              <div className="bg-card rounded-xl border border-border p-3.5 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    {isHi ? 'ज़िला-वार शिकायत निस्तारण तुलना' : 'District-Wise Performance Comparison'}
                  </h4>
                  <button type="button" onClick={() => setActiveTab('districts')} className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                    {isHi ? 'सभी ज़िले →' : 'All Districts →'}
                  </button>
                </div>
                {districts.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">{isHi ? 'कोई ज़िला डेटा नहीं' : 'No district metrics yet'}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {districts.slice(0, 6).map((d) => {
                      const dTotal = d.total || 0;
                      const dResolved = d.resolved || 0;
                      const dPct = dTotal > 0 ? Math.round((dResolved / dTotal) * 100) : 0;
                      return (
                        <div key={d._id} className="p-2.5 rounded-lg bg-background/60 border border-border/70 space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-foreground truncate">{d._id || (isHi ? 'अनाम' : 'Unassigned')}</span>
                            <span className="text-emerald-600">{dPct}%</span>
                          </div>
                          <div className="text-[10px] text-muted-foreground">{dResolved}/{dTotal} {isHi ? 'निस्तारित' : 'resolved'}</div>
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${dPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          />
        );
      })()}

      {activeTab === 'analytics' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const barData = [...districts]
          .sort((a, b) => (b.total || 0) - (a.total || 0))
          .slice(0, 10)
          .map((d) => ({ name: d._id || (isHi ? 'असाइन नहीं' : 'Unassigned'), value: d.total || 0 }));
        const pieData = [
          { name: isHi ? 'लंबित' : 'Submitted', value: stats.submitted || 0 },
          { name: isHi ? 'प्रगति पर' : 'In Progress', value: stats.inProgress || 0 },
          { name: isHi ? 'निस्तारित' : 'Resolved', value: resolved },
        ];
        return (
          <RoleAnalyticsView
            title={isHi ? 'राज्य विश्लेषण' : 'State Analytics'}
            subtitle={officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'सक्रिय ज़िले' : 'Districts', value: stats.districtCount || districts.length, tone: 'text-sky-600', onClick: () => setActiveTab('districts') },
            ]}
            barData={barData}
            barTitle={isHi ? 'ज़िलावार शिकायतें' : 'Complaints by District'}
            pieData={pieData}
            pieTitle={isHi ? 'शिकायत स्थिति वितरण' : 'Complaint Status Distribution'}
          />
        );
      })()}

      {activeTab === 'reports' && (() => {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const columns = [
          { key: 'ticketId', label: isHi ? 'टिकट आईडी' : 'Ticket ID', accessor: (r) => r.ticketId || r._id },
          { key: 'district', label: isHi ? 'ज़िला' : 'District', accessor: (r) => r.district || '—' },
          { key: 'village', label: isHi ? 'ग्राम पंचायत' : 'Village', accessor: (r) => r.village || '—' },
          { key: 'category', label: isHi ? 'श्रेणी' : 'Category', accessor: (r) => r.category || '—' },
          { key: 'status', label: isHi ? 'स्थिति' : 'Status', accessor: (r) => statusLabel(r.status) },
          { key: 'createdAt', label: isHi ? 'तिथि' : 'Date', accessor: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—') },
        ];
        return (
          <RoleReportsView
            title={isHi ? 'राज्य रिपोर्ट' : 'State Reports'}
            subtitle={officer?.state || (isHi ? 'सभी राज्य (एडमिन व्यू)' : 'All States (Admin View)')}
            filename={`state-report-${(officer?.state || 'all').toLowerCase().replace(/\s+/g, '-')}`}
            kpis={[
              { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', value: total, tone: 'text-foreground', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'निस्तारण दर' : 'Resolution Rate', value: `${resRate}%`, tone: 'text-emerald-600', onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'लंबित शिकायतें' : 'Pending', value: stats.submitted || 0, tone: 'text-amber-600', hint: `${stats.inProgress || 0} ${isHi ? 'प्रगति पर' : 'in progress'}`, onClick: () => setActiveTab('complaints') },
              { label: isHi ? 'सक्रिय ज़िले' : 'Districts', value: stats.districtCount || districts.length, tone: 'text-sky-600', onClick: () => setActiveTab('districts') },
            ]}
            columns={columns}
            rows={complaints}
          />
        );
      })()}
    </div>
  );

  if (!standalone) return content;

  return (
    <ConsoleLayout
      consoleTitle={isHi ? 'राज्य अधिकारी पैनल' : 'State Nodal Console'}
      sectionLabel={isHi ? 'राज्य नियंत्रण' : 'State Control'}
      locationTitle={officer?.state || (isHi ? 'सभी राज्य' : 'All States')}
      locationSub={isHi ? 'राज्य स्तरीय निगरानी' : 'State Monitoring'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={loadState}
      loading={loading}
      extraFooterLink={{ to: '/panchayat', label: isHi ? 'पब्लिक पंचायत पोर्टल' : 'Public Portal' }}
      avatarLetter={officer?.name || 'S'}
    >
      {content}
    </ConsoleLayout>
  );
};

export default StatePanel;
