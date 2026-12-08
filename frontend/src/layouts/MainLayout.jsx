import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useTheme } from '../components/ThemeProvider';
import {
  Moon, Sun, Menu, X, LogOut, WifiOff, Sprout,
  Bot, Stethoscope, FileCheck2, Store, Wheat,
  Tractor, Briefcase, ShoppingBag, Newspaper, ShieldAlert, Search, Calculator
} from 'lucide-react';
import BottomNavigation from '../components/navigation/BottomNavigation';
import Button from '../components/ui/Button';
import NotificationDropdown from '../components/common/NotificationDropdown';
import { logout } from '../redux/authSlice';
import { usePWA } from '../context/PWAContext';
import { useTranslation } from 'react-i18next';
import SOSButton from '../components/common/SOSButton';
import GramSathiLogo from '../components/common/GramSathiLogo';

const MainLayout = () => {
  const { theme, setTheme } = useTheme();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isOffline } = usePWA();
  const { t, i18n } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    dispatch(logout());
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    const nextLng = i18n.language?.startsWith('hi') ? 'en' : 'hi';
    i18n.changeLanguage(nextLng);
  };

  const isHi = i18n.language?.startsWith('hi');

  const navLinks = [
    { to: '/', label: t('nav.home', 'Home') },
    { to: '/services', label: t('nav.services', 'Services') },
    { to: '/mandi', label: isHi ? 'मंडी भाव' : 'Mandi' },
    { to: '/ai-assistant', label: isHi ? 'AI साथी' : 'AI Sathi', accent: 'text-sky-600 dark:text-sky-400 font-semibold' },
    { to: '/crop-doctor', label: isHi ? 'फसल डॉक्टर' : 'Crop Doctor', accent: 'text-emerald-600 dark:text-emerald-400 font-semibold' },
    { to: '/kisan-tools', label: isHi ? 'खाद व खाता' : 'Khad & Khata' },
    { to: '/panchayat', label: isHi ? 'पंचायत' : 'Panchayat' },
    { to: '/scheme-checker', label: isHi ? 'योजनाएं' : 'Schemes' },
    { to: '/marketplace', label: isHi ? 'ग्राम बाज़ार' : 'Gram Bazaar' },
    { to: '/help', label: isHi ? 'मदद' : 'Help' },
  ];

  const drawerLinks = [
    { to: '/services', label: isHi ? 'सेवाएं बुक करें' : 'Book Services', sub: isHi ? 'ट्रैक्टर, जेसीबी, मजदूर' : 'Tractor, JCB, Labour', icon: Tractor, color: 'text-amber-600 bg-amber-500/10' },
    { to: '/mandi', label: isHi ? 'मंडी भाव' : 'Mandi Bhav', sub: isHi ? 'आज के ताज़ा भाव' : 'Live crop rates', icon: Wheat, color: 'text-emerald-600 bg-emerald-500/10' },
    { to: '/ai-assistant', label: isHi ? 'AI ग्राम साथी' : 'AI Gram Sathi', sub: isHi ? 'हिंदी में पूछें' : 'Ask in Hindi', icon: Bot, color: 'text-sky-600 bg-sky-500/10' },
    { to: '/crop-doctor', label: isHi ? 'फसल डॉक्टर' : 'Crop Doctor', sub: isHi ? 'पत्ती रोग जांच' : 'Leaf disease scan', icon: Stethoscope, color: 'text-teal-600 bg-teal-500/10' },
    { to: '/kisan-tools', label: isHi ? 'खाद व खाता' : 'Khad & Khata', sub: isHi ? 'कैलकुलेटर व हिसाब' : 'Calc & crop ledger', icon: Calculator, color: 'text-lime-600 bg-lime-500/10' },
    { to: '/panchayat', label: isHi ? 'ग्राम पंचायत' : 'Gram Panchayat', sub: isHi ? 'सूचना व शिकायत' : 'Notices & complaints', icon: FileCheck2, color: 'text-indigo-600 bg-indigo-500/10' },
    { to: '/scheme-checker', label: isHi ? 'सरकारी योजनाएं' : 'Govt Schemes', sub: isHi ? 'पात्रता जांचें' : 'Check eligibility', icon: FileCheck2, color: 'text-violet-600 bg-violet-500/10' },
    { to: '/village-directory', label: isHi ? 'गाँव डायरेक्टरी' : 'Village Directory', sub: isHi ? 'दुकानें व डॉक्टर' : 'Shops & doctors', icon: Store, color: 'text-orange-600 bg-orange-500/10' },
    { to: '/marketplace', label: isHi ? 'कृषि बाज़ार' : 'Krishi Market', sub: isHi ? 'खरीदें व बेचें' : 'Buy & sell local', icon: ShoppingBag, color: 'text-pink-600 bg-pink-500/10' },
    { to: '/jobs', label: isHi ? 'स्थानीय रोज़गार' : 'Local Jobs', sub: isHi ? 'गाँव की नौकरियाँ' : 'Rural vacancies', icon: Briefcase, color: 'text-indigo-600 bg-indigo-500/10' },
    { to: '/news', label: isHi ? 'ज़िला समाचार' : 'District News', sub: isHi ? 'ताज़ा स्थानीय खबरें' : 'Local headlines', icon: Newspaper, color: 'text-blue-600 bg-blue-500/10' },
    { to: '/emergency', label: isHi ? 'आपातकालीन मदद' : 'Emergency', sub: '112, 108, SOS', icon: ShieldAlert, color: 'text-rose-600 bg-rose-500/10' },
    { to: '/lost-found', label: isHi ? 'खोया-पाया' : 'Lost & Found', sub: isHi ? 'गाँव सूचना बोर्ड' : 'Village board', icon: Search, color: 'text-slate-600 bg-slate-500/10' },
    { to: '/livestock-marketplace', label: isHi ? 'पशु बाज़ार' : 'Pashu Bazaar', sub: isHi ? 'गाय व भैंस' : 'Cows & buffaloes', icon: Sprout, color: 'text-lime-600 bg-lime-500/10' },
  ];

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-background text-foreground flex flex-col font-sans transition-colors duration-200">
      {/* Compact Sticky Navbar */}
      <nav className="bg-background/90 backdrop-blur-xl border-b border-border/80 px-2 md:px-3 h-12 flex justify-between items-center sticky top-0 z-50">
        <Link to="/" className="flex items-center gap-2 group">
          <GramSathiLogo className="w-8 h-8 shrink-0 shadow-xs rounded-xl group-hover:scale-105 transition-transform" />
          <div className="leading-none">
            <span className="text-base font-extrabold text-foreground tracking-tight font-heading">
              Gram<span className="text-emerald-600 dark:text-emerald-400">Sathi</span>
            </span>
            <span className="hidden sm:block text-[9px] font-semibold text-muted-foreground tracking-wide">
              ग्रामीण सेवा मंच
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${isActive(link.to)
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                : link.accent || 'text-muted-foreground hover:text-foreground hover:bg-accent/60'
                }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-1.5">
          <SOSButton />
          <button
            onClick={toggleLanguage}
            className="px-2 py-1 text-[11px] font-bold bg-secondary hover:bg-accent text-foreground rounded-lg transition-colors cursor-pointer border border-border"
            title="Switch Language / भाषा बदलें"
          >
            {i18n.language?.startsWith('hi') ? 'EN' : 'हिन्दी'}
          </button>

          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            aria-label="Toggle Dark Mode"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {isAuthenticated ? (
            <>
              <NotificationDropdown />
              {user?.role === 'admin' || user?.role === 'super_admin' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-sky-500/40 text-sky-600 dark:text-sky-400">
                  <Link to="/admin/dashboard">{t('nav.adminPanel', 'Admin')}</Link>
                </Button>
              ) : user?.role === 'panchayat_admin' || user?.role === 'sachiv' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                  <Link to="/panchayat-panel">{i18n.language?.startsWith('hi') ? 'ग्राम प्रधान पैनल' : 'Pradhan Panel'}</Link>
                </Button>
              ) : user?.role === 'ward_member' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-violet-500/40 text-violet-700 dark:text-violet-400">
                  <Link to="/ward-panel">{i18n.language?.startsWith('hi') ? 'वार्ड पैनल' : 'Ward Panel'}</Link>
                </Button>
              ) : user?.role === 'state_admin' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-sky-500/40 text-sky-700 dark:text-sky-400">
                  <Link to="/state-panel">{i18n.language?.startsWith('hi') ? 'राज्य पैनल' : 'State Panel'}</Link>
                </Button>
              ) : user?.role === 'district_admin' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-sky-500/40 text-sky-700 dark:text-sky-400">
                  <Link to="/district-panel">{i18n.language?.startsWith('hi') ? 'ज़िला पैनल' : 'District Panel'}</Link>
                </Button>
              ) : user?.role === 'block_admin' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                  <Link to="/block-panel">{i18n.language?.startsWith('hi') ? 'ब्लॉक पैनल' : 'Block Panel'}</Link>
                </Button>
              ) : user?.role === 'lekhpal' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-amber-500/40 text-amber-700 dark:text-amber-400">
                  <Link to="/lekhpal-panel">{i18n.language?.startsWith('hi') ? 'लेखपाल पैनल' : 'Lekhpal Panel'}</Link>
                </Button>
              ) : user?.role === 'csc_operator' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-sky-500/40 text-sky-700 dark:text-sky-400">
                  <Link to="/csc-panel">{i18n.language?.startsWith('hi') ? 'CSC पैनल' : 'CSC Panel'}</Link>
                </Button>
              ) : user?.role === 'krishi_expert' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                  <Link to="/krishi-panel">{i18n.language?.startsWith('hi') ? 'कृषि पैनल' : 'Krishi Panel'}</Link>
                </Button>
              ) : user?.role === 'health_worker' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-rose-500/40 text-rose-700 dark:text-rose-400">
                  <Link to="/health-panel">{i18n.language?.startsWith('hi') ? 'स्वास्थ्य पैनल' : 'Health Panel'}</Link>
                </Button>
              ) : user?.role === 'provider' ? (
                <Button variant="secondary" size="sm" asChild className="h-7 px-2.5 text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                  <Link to="/provider/dashboard">{i18n.language?.startsWith('hi') ? 'डैशबोर्ड' : 'Dashboard'}</Link>
                </Button>
              ) : null}
              <Button variant="primary" size="sm" asChild className="h-7 px-2.5 text-[11px]">
                <Link to="/profile">{i18n.language?.startsWith('hi') ? 'प्रोफ़ाइल' : 'Profile'}</Link>
              </Button>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-muted-foreground hover:text-rose-600 transition-colors cursor-pointer"
                aria-label="Logout"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Button variant="primary" size="sm" asChild className="h-7 px-3 text-[11px]">
              <Link to="/login">{t('nav.login', 'Log in')}</Link>
            </Button>
          )}
        </div>

        {/* Mobile Header Actions */}
        <div className="flex md:hidden items-center gap-1.5">
          <SOSButton />
          <button
            onClick={toggleLanguage}
            className="px-2 py-1 text-[10px] font-bold bg-secondary text-foreground rounded-md border border-border cursor-pointer"
          >
            {i18n.language?.startsWith('hi') ? 'EN' : 'हि'}
          </button>
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-1.5 rounded-lg hover:bg-accent text-foreground transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Working Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-13 bottom-14 z-40 bg-background/95 backdrop-blur-xl border-b border-border overflow-y-auto p-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="grid grid-cols-2 gap-2">
            {drawerLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-card border border-border/80 hover:border-primary/40 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">{item.label}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{item.sub}</div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to={user?.role === 'provider' ? '/provider/dashboard' : user?.role === 'admin' || user?.role === 'super_admin' ? '/admin/dashboard' : '/bookings'}
                  className="flex-1 text-center py-2 text-xs font-bold bg-primary text-primary-foreground rounded-xl"
                >
                  {user?.role === 'provider' ? 'Provider Dashboard' : user?.role === 'admin' || user?.role === 'super_admin' ? 'Admin Panel' : 'My Bookings'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-3 py-2 text-xs font-bold bg-rose-500/10 text-rose-600 rounded-xl flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="w-full text-center py-2 text-xs font-bold bg-primary text-primary-foreground rounded-xl">
                {t('nav.login', 'Log in')} / Register
              </Link>
            )}
          </div>
        </div>
      )}

      {isOffline && (
        <div className="bg-amber-500 text-white text-[11px] font-bold text-center py-1.5 sticky top-13 z-40 flex items-center justify-center gap-1.5 shadow-xs">
          <WifiOff className="w-3.5 h-3.5" />
          <span>{isHi ? 'ऑफ़लाइन मोड — सहेजा गया गाँव डेटा दिख रहा है।' : 'Offline mode — showing cached village data.'}</span>
        </div>
      )}

      <main className="flex-1 w-full px-[2px] py-1 pb-16 md:pb-2">
        <Outlet />
      </main>

      {/* Clean Compact Footer */}
      <footer className="hidden md:block bg-card border-t border-border py-5 text-xs mt-auto text-muted-foreground">
        <div className="w-full px-3 grid grid-cols-2 md:grid-cols-4 gap-5 text-left">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Sprout className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-foreground font-heading">
                {isHi ? 'ग्राम साथी (GramSathi)' : 'GramSathi'}
              </h3>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {isHi
                ? 'ग्रामीण भारत के लिए ट्रैक्टर बुकिंग, लाइव मंडी भाव, मौसम सलाह, AI फसल डॉक्टर और सरकारी योजनाओं की एकीकृत सेवा।'
                : 'Empowering rural India with instant farm machinery booking, live mandi rates, weather alerts, crop advisory, and government scheme access.'}
            </p>
          </div>
          <div className="space-y-1.5">
            <h4 className="font-bold text-foreground text-xs">{isHi ? 'प्रमुख सेवाएं' : 'Services'}</h4>
            <div className="flex flex-col space-y-1 text-[11px]">
              <Link to="/tractors" className="hover:text-primary transition-colors">{isHi ? 'ट्रैक्टर व जेसीबी बुकिंग' : 'Tractor & JCB Booking'}</Link>
              <Link to="/mandi" className="hover:text-primary transition-colors">{isHi ? 'लाइव मंडी भाव' : 'Live Mandi Bhav'}</Link>
              <Link to="/crop-doctor" className="hover:text-primary transition-colors">{isHi ? 'AI फसल डॉक्टर' : 'AI Crop Doctor'}</Link>
              <Link to="/scheme-checker" className="hover:text-primary transition-colors">{isHi ? 'सरकारी योजनाएं' : 'Govt. Schemes'}</Link>
            </div>
          </div>
          <div className="space-y-1.5">
            <h4 className="font-bold text-foreground text-xs">{isHi ? 'सहायता व नियम' : 'Support & Legal'}</h4>
            <div className="flex flex-col space-y-1 text-[11px]">
              <Link to="/help" className="hover:text-primary transition-colors">{isHi ? 'जानकारी, सवाल-जवाब व मदद' : 'About, FAQ & Support'}</Link>
              <Link to="/privacy" className="hover:text-primary transition-colors">{isHi ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link>
              <Link to="/terms" className="hover:text-primary transition-colors">{isHi ? 'उपयोग की शर्तें' : 'Terms of Use'}</Link>
            </div>
          </div>
          <div className="space-y-1.5">
            <h4 className="font-bold text-foreground text-xs">{isHi ? 'किसान सहायता' : 'Kisan Support'}</h4>
            <div className="text-[11px] space-y-1">
              <p>{isHi ? 'किसान हेल्पलाइन: 1551 / 1800-180-1551' : 'Kisan Helpline: 1551 / 1800-180-1551'}</p>
              <p>{isHi ? 'आपातकालीन SOS: 112 (24x7)' : 'Emergency SOS: 112 (24x7)'}</p>
              <p>{isHi ? 'ईमेल: support@gramsathi.in' : 'Email: support@gramsathi.in'}</p>
            </div>
          </div>
        </div>
        <div className="w-full px-3 border-t border-border/60 mt-4 pt-3 flex justify-between items-center text-[11px] text-muted-foreground">
          <span>&copy; {new Date().getFullYear()} {isHi ? 'ग्राम साथी — ग्रामीण सेवा मंच।' : 'GramSathi — Rural Village Services Platform.'}</span>
          <span>{isHi ? 'ग्रामीण भारत के लिए निर्मित' : 'Made for Rural India'}</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
};

export default MainLayout;
