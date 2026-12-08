import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  LayoutDashboard, Users, CalendarRange, Tractor, Truck, HardHat, Zap, Droplets,
  Menu, FileText, AlertTriangle, Bell, BarChart, LogOut, X, User, Sun, Moon,
  Briefcase, Settings, ShieldCheck, Terminal, PhoneCall, Search, Layers,
  ChevronDown, ChevronRight, ExternalLink, Building2, Landmark, Inbox
} from 'lucide-react';
import { logout } from '../redux/authSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../components/ThemeProvider';
import NotificationDropdown from '../components/common/NotificationDropdown';
import { useTranslation } from 'react-i18next';

const MENU_GROUPS = [
  {
    label: 'Overview',
    items: [
      { text: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard' },
      { text: 'Analytics', icon: BarChart, path: '/admin/analytics' },
    ]
  },
  {
    label: 'Users & Access',
    items: [
      { text: 'Users', icon: Users, path: '/admin/users' },
      { text: 'Providers', icon: Briefcase, path: '/admin/providers' },
      { text: 'Verifications', icon: ShieldCheck, path: '/admin/verifications' },
      { text: 'Role Management', icon: ShieldCheck, path: '/admin/roles', superAdminOnly: true },
    ]
  },
  {
    label: 'Operations',
    items: [
      { text: 'Bookings', icon: CalendarRange, path: '/admin/bookings' },
      { text: 'Services', icon: Layers, path: '/admin/services' },
      { text: 'State Monitor', icon: Landmark, path: '/admin/state-monitor' },
      { text: 'District Monitor', icon: Landmark, path: '/admin/district-panchayats' },
      { text: 'Block Monitor', icon: Building2, path: '/admin/block-monitor' },
      { text: 'Gram Panchayat', icon: Building2, path: '/admin/panchayat' },
      { text: 'Ward Monitor', icon: Building2, path: '/admin/ward-monitor' },
      { text: 'Lekhpal Desk', icon: FileText, path: '/admin/lekhpal' },
      { text: 'CSC / Jan Seva', icon: Terminal, path: '/admin/csc' },
      { text: 'Krishi Expert', icon: Tractor, path: '/admin/krishi' },
      { text: 'Health / ASHA', icon: ShieldCheck, path: '/admin/health' },
    ],
  },
  {
    label: 'Content & Safety',
    items: [
      { text: 'Gov. Schemes', icon: FileText, path: '/admin/schemes' },
      { text: 'CMS Pages', icon: FileText, path: '/admin/cms' },
      { text: 'Lost & Found', icon: Search, path: '/admin/lost-found' },
      { text: 'Emergency', icon: PhoneCall, path: '/admin/emergency' },
      { text: 'Notifications', icon: Bell, path: '/admin/notifications' },
      { text: 'Support Inbox', icon: Inbox, path: '/admin/support' },
    ]
  },
  {
    label: 'System',
    items: [
      { text: 'System Logs', icon: Terminal, path: '/admin/logs', superAdminOnly: true },
      { text: 'Settings', icon: Settings, path: '/admin/settings' },
    ]
  }
];

const ITEM_TITLE_HI = {
  'Overview': 'ओवरव्यू',
  'Dashboard': 'डैशबोर्ड',
  'Analytics': 'एनालिटिक्स',
  'Users': 'उपयोगकर्ता',
  'Providers': 'सेवा प्रदाता',
  'Verifications': 'सत्यापन (KYC)',
  'Role Management': 'रोल प्रबंधन',
  'Bookings': 'बुकिंग',
  'Services': 'सेवाएं',
  'State Monitor': 'राज्य निगरानी',
  'District Monitor': 'ज़िला निगरानी',
  'Block Monitor': 'ब्लॉक निगरानी',
  'Gram Panchayat': 'ग्राम पंचायत',
  'Ward Monitor': 'वार्ड निगरानी',
  'Lekhpal Desk': 'लेखपाल / राजस्व',
  'CSC / Jan Seva': 'CSC / जन सेवा',
  'Krishi Expert': 'कृषि विशेषज्ञ',
  'Health / ASHA': 'स्वास्थ्य / आशा',
  'Gov. Schemes': 'सरकारी योजनाएं',
  'CMS Pages': 'CMS पेज',
  'Lost & Found': 'खोया-पाया',
  'Emergency': 'आपातकाल (SOS)',
  'Notifications': 'सूचनाएं',
  'Support Inbox': 'सहायता इनबॉक्स',
  'System Logs': 'सिस्टम लॉग्स',
  'Settings': 'सेटिंग्स',
  'Profile': 'प्रोफ़ाइल'
};

const ALL_ITEMS = MENU_GROUPS.flatMap(g => [
  ...g.items,
  ...(g.collapsible ? g.collapsible.children : [])
]);

const AdminLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const isServiceRoute = ['/admin/services', '/admin/tractors', '/admin/jcb', '/admin/labour', '/admin/electricians', '/admin/plumbers'].includes(location.pathname);
  const [servicesOpen, setServicesOpen] = useState(isServiceRoute);

  const handleLogout = () => {
    dispatch(logout());
    setUserMenuOpen(false);
    navigate('/login');
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');
  const toggleLanguage = () => i18n.changeLanguage(i18n.language?.startsWith('hi') ? 'en' : 'hi');

  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-md text-center border border-rose-200 dark:border-rose-900 max-w-sm w-full mx-4">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Access Denied</h2>
          <p className="text-xs text-slate-500 mb-4">Admin privileges are required to view this area.</p>
          <button onClick={() => navigate('/')} className="w-full px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors">
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <button onClick={() => navigate('/admin/dashboard')} className="flex items-center gap-2 text-left">
          <div className="w-7 h-7 bg-emerald-600 rounded-lg flex items-center justify-center shadow-xs">
            <span className="text-white text-xs font-black">G</span>
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white block leading-none">GramSathi</span>
            <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              {isHi ? 'एडमिन कंसोल' : 'Admin Console'}
            </span>
          </div>
        </button>
        <button className="md:hidden text-slate-400 hover:text-slate-600" onClick={() => setMobileOpen(false)}>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
        {MENU_GROUPS.map((group) => {
          const visibleItems = group.items.filter(item => !item.superAdminOnly || user?.role === 'super_admin');
          if (visibleItems.length === 0 && !group.collapsible) return null;

          return (
            <div key={group.label}>
              <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2.5 mb-1">
                {isHi ? ({
                  'Overview': 'ओवरव्यू',
                  'Users & Access': 'यूज़र्स व एक्सेस',
                  'Operations': 'संचालन',
                  'Content & Safety': 'सामग्री व सुरक्षा',
                  'System': 'सिस्टम'
                }[group.label] || group.label) : group.label}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <button
                      key={item.path}
                      onClick={() => { navigate(item.path); setMobileOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors ${isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`} />
                      <span className="truncate">
                        {isHi ? (ITEM_TITLE_HI[item.text] || item.text) : item.text}
                      </span>
                    </button>
                  );
                })}

                {group.collapsible && (
                  <div>
                    <button
                      onClick={() => setServicesOpen(prev => !prev)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${isServiceRoute
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <group.collapsible.icon className={`w-3.5 h-3.5 shrink-0 ${isServiceRoute ? 'text-emerald-600' : 'text-slate-400'}`} />
                        {group.collapsible.text}
                      </span>
                      {servicesOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                    </button>

                    {servicesOpen && (
                      <div className="mt-0.5 ml-3 pl-2.5 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                        {group.collapsible.children.map((child) => {
                          const ChildIcon = child.icon;
                          const isChildActive = location.pathname === child.path;
                          return (
                            <button
                              key={child.path}
                              onClick={() => { navigate(child.path); setMobileOpen(false); }}
                              className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${isChildActive
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                                  : 'text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                              <ChildIcon className={`w-3.5 h-3.5 shrink-0 ${isChildActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`} />
                              <span className="truncate">{child.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Quick Links */}
      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-0.5">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 w-full px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          {isHi ? 'लाइव वेबसाइट देखें' : 'View Live Site'}
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          {isHi ? 'लॉग आउट' : 'Logout'}
        </button>
      </div>
    </div>
  );

  const activeTitle = location.pathname === '/admin/profile'
    ? 'Profile'
    : (ALL_ITEMS.find(m => m.path === location.pathname)?.text || 'Overview');

  return (
    <div className="flex min-h-screen bg-slate-50/70 dark:bg-slate-950 font-sans transition-colors duration-200">
      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/50 z-40 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
              className="fixed inset-y-0 left-0 w-60 shadow-xl z-50 md:hidden border-r border-slate-200 dark:border-slate-800"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-56 flex-col fixed inset-y-0 z-20 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800">
        <SidebarContent />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:pl-56 min-h-screen">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between px-4 h-14">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="text-xs font-medium text-slate-500 flex items-center">
                {isHi ? 'एडमिन' : 'Admin'} <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span>
                <span className="text-slate-900 dark:text-white font-semibold">{isHi ? (ITEM_TITLE_HI[activeTitle] || activeTitle) : activeTitle}</span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleLanguage}
                className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md transition-colors border border-slate-200 dark:border-slate-700"
                title="Switch Language"
              >
                {i18n.language?.startsWith('hi') ? 'English' : 'हिन्दी'}
              </button>

              <button
                onClick={toggleTheme}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                aria-label="Toggle Dark Mode"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <NotificationDropdown />

              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors border border-emerald-200 dark:border-emerald-800"
                >
                  <User className="w-4 h-4" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.12 }}
                        className="absolute right-0 mt-2 w-44 rounded-xl bg-white dark:bg-slate-900 shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden z-50"
                      >
                        <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user.name || 'Admin'}</p>
                          <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                        </div>
                        <div className="py-1">
                          <button onClick={() => { setUserMenuOpen(false); navigate('/admin/profile'); }} className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            {isHi ? 'मेरी प्रोफ़ाइल' : 'My Profile'}
                          </button>
                          <button onClick={() => { setUserMenuOpen(false); navigate('/'); }} className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                            View Live Site
                          </button>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0 p-3 sm:p-4 overflow-x-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
