import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Home, LayoutGrid, Wheat, Bot, User, LayoutDashboard } from 'lucide-react';
import { motion } from 'framer-motion';
import { getRoleHomeRoute } from '../../utils/roleRoutes';

const BottomNavigation = () => {
  const location = useLocation();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector((state) => state.auth);
  const rolePath = getRoleHomeRoute(user?.role);
  const hasConsole = rolePath && rolePath !== '/';

  const navItems = [
    { label: isHi ? 'होम' : 'Home', path: '/', icon: Home },
    { label: isHi ? 'सेवाएं' : 'Services', path: '/services', icon: LayoutGrid },
    { label: isHi ? 'मंडी' : 'Mandi', path: '/mandi', icon: Wheat },
    hasConsole
      ? { label: isHi ? 'पैनल' : 'Panel', path: rolePath, icon: LayoutDashboard }
      : { label: isHi ? 'AI साथी' : 'AI Sathi', path: '/ai-assistant', icon: Bot },
    { label: isHi ? 'प्रोफ़ाइल' : 'Profile', path: '/profile', icon: User },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 w-full bg-card/95 backdrop-blur-xl border-t border-border z-50 pb-safe shadow-[0_-4px_18px_rgba(0,0,0,0.06)]">
      <div className="flex justify-around items-center h-14 px-1">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));

          return (
            <NavLink
              key={idx}
              to={item.path}
              className="relative flex flex-col items-center justify-center w-full h-full gap-0.5 active:scale-95 transition-transform"
            >
              <div className={`px-3 py-1 rounded-full transition-colors ${isActive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                <Icon className="w-4 h-4" strokeWidth={isActive ? 2.4 : 1.9} />
              </div>
              <span className={`text-[10px] leading-none transition-colors ${isActive ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : 'text-muted-foreground font-medium'}`}>
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-indicator"
                  className="absolute top-0 w-8 h-0.5 bg-emerald-600 rounded-b-full"
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                />
              )}
            </NavLink>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNavigation;
