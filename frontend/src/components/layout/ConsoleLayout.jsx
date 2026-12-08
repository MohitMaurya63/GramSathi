import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  Menu, X, Sun, Moon, RefreshCw, LogOut, User, Home, ExternalLink
} from 'lucide-react';
import { useTheme } from '../ThemeProvider';
import { logout } from '../../redux/authSlice';
import NotificationDropdown from '../common/NotificationDropdown';

const ConsoleLayout = ({
  consoleTitle,
  sectionLabel,
  locationTitle,
  locationSub,
  navItems = [],
  activeTab,
  onTabChange,
  onRefresh,
  loading = false,
  headerActions = null,
  extraFooterLink = null,
  avatarLetter = 'G',
  children
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { theme, setTheme } = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeNav = navItems.find((n) => n.id === activeTab) || navItems[0] || { label: '' };

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-card border-r border-border flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-12 px-3.5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs">
                G
              </div>
              <div>
                <div className="text-xs font-extrabold text-foreground leading-tight">GramSathi</div>
                <div className="text-[10px] font-semibold text-emerald-600 truncate max-w-[140px]">
                  {consoleTitle}
                </div>
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          {locationTitle && (
            <div className="mx-2.5 mt-2.5 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px]">
              <div className="font-extrabold text-emerald-800 dark:text-emerald-300 truncate">{locationTitle}</div>
              {locationSub && (
                <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400 truncate">{locationSub}</div>
              )}
            </div>
          )}

          <div className="p-2 space-y-0.5 mt-1">
            {sectionLabel && (
              <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {sectionLabel}
              </div>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== null && item.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? 'bg-white/20 text-white' : 'bg-secondary text-foreground'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-2 border-t border-border space-y-0.5">
          {extraFooterLink && (
            <button
              type="button"
              onClick={() => navigate(extraFooterLink.to)}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" /> {extraFooterLink.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" /> {isHi ? 'मुख्य वेबसाइट' : 'View Live Site'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer"
          >
            <User className="w-3.5 h-3.5" /> {isHi ? 'मेरी प्रोफ़ाइल' : 'My Profile'}
          </button>
          <button
            type="button"
            onClick={() => {
              dispatch(logout());
              navigate('/login');
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> {isHi ? 'लॉग आउट' : 'Logout'}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-12 bg-card border-b border-border px-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-secondary text-foreground"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-muted-foreground truncate">
              {consoleTitle} <span className="mx-1">/</span>
              <span className="text-foreground font-extrabold">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {headerActions}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                title={isHi ? 'रीफ्रेश करें' : 'Refresh'}
                className="p-1.5 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-emerald-600 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => i18n.changeLanguage(isHi ? 'en' : 'hi')}
              className="px-2 py-1 rounded-lg border border-border text-[11px] font-extrabold text-foreground hover:bg-secondary cursor-pointer"
            >
              {isHi ? 'EN' : 'हिन्दी'}
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <NotificationDropdown />
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center cursor-pointer"
            >
              {String(avatarLetter || 'G').charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-2.5 sm:p-3 pb-18 lg:pb-3 space-y-2.5">{children}</main>

        {/* Native App Bottom Tab Bar on Mobile (< lg) */}
        {navItems.length > 0 && (
          <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border pb-safe shadow-[0_-4px_18px_rgba(0,0,0,0.06)]">
            <div className="flex justify-around items-center h-14 px-1">
              {navItems.slice(0, 5).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className="relative flex flex-col items-center justify-center flex-1 h-full gap-0.5 active:scale-95 transition-transform cursor-pointer"
                  >
                    <div className={`px-2.5 py-1 rounded-full transition-colors ${active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                      <Icon className="w-4 h-4" strokeWidth={active ? 2.4 : 1.9} />
                    </div>
                    <span className={`text-[9.5px] leading-none truncate max-w-[64px] ${active ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : 'text-muted-foreground font-medium'}`}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
};

export default ConsoleLayout;
