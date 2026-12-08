import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Check, Trash, Siren, BellOff } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const allNotifRoute = isAdmin ? '/admin/notifications' : '/notifications';

  // ── Fetch on mount ──────────────────────────────────────────────────────
  useEffect(() => {
    if (isAuthenticated) fetchNotifications();
  }, [isAuthenticated]);

  // ── Close on outside click ───────────────────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Socket: new notification ─────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(prev => prev + 1);
    };
    socket.on('newNotification', handler);
    return () => socket.off('newNotification', handler);
  }, [socket]);

  // ── API calls ─────────────────────────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications?limit=20');
      const items = Array.isArray(res.data)
        ? res.data
        : (res.data?.data || res.data?.notifications || []);
      setNotifications(items);
      setUnreadCount(items.filter(n => !n.isRead).length);
    } catch (err) {
      console.error('Failed to fetch notifications:', err.message);
    }
  }, []);

  const markAsRead = useCallback(async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark as read:', err.message);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all read:', err.message);
    }
  }, []);

  const deleteNotification = useCallback(async (e, id) => {
    e.stopPropagation();
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => {
        const next = prev.filter(n => n._id !== id);
        setUnreadCount(next.filter(n => !n.isRead).length);
        return next;
      });
    } catch (err) {
      console.error('Failed to delete notification:', err.message);
    }
  }, []);

  // ── Notification click → mark read + navigate ────────────────────────────
  const handleNotifClick = useCallback(async (notif) => {
    setIsOpen(false);
    // Mark as read (non-blocking — don't await to keep UI responsive)
    if (!notif.isRead) markAsRead(notif._id);
    // Navigate to action link
    if (notif.actionLink) {
      navigate(notif.actionLink);
    }
  }, [markAsRead, navigate]);

  const handleViewAll = useCallback(() => {
    setIsOpen(false);
    navigate(allNotifRoute);
  }, [navigate, allNotifRoute]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(prev => !prev)}
        className="relative p-2 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-background leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700"
            style={{ zIndex: 9999, background: 'var(--dropdown-bg, #ffffff)' }}
          >
            {/* Solid white/dark background wrapper */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <Bell className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-sm font-black text-slate-800 dark:text-slate-100">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 bg-rose-500 text-white text-[10px] font-black rounded-full leading-none">
                      {unreadCount}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400 transition-colors cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    Mark all read
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-[400px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2">
                    <BellOff className="w-8 h-8 text-slate-300" />
                    <p className="text-sm font-medium text-slate-400">No notifications yet</p>
                  </div>
                ) : (
                  <div>
                    {notifications.map((notif) => {
                      const isSOS = notif.type === 'sos';
                      return (
                        <div
                          key={notif._id}
                          onClick={() => handleNotifClick(notif)}
                          className={`flex items-start gap-3 px-4 py-3 cursor-pointer border-b border-slate-100 dark:border-slate-800 transition-colors ${
                            isSOS
                              ? 'bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 border-l-4 border-l-red-500'
                              : !notif.isRead
                              ? 'bg-sky-50 dark:bg-sky-950/20 hover:bg-sky-100 dark:hover:bg-sky-950/30'
                              : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          {/* Icon dot */}
                          <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            isSOS ? 'bg-red-500' : !notif.isRead ? 'bg-sky-500' : 'bg-transparent'
                          }`} />

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 mb-0.5">
                              {isSOS && <Siren className="w-3 h-3 text-red-600 shrink-0" />}
                              <p className={`text-xs font-black truncate ${
                                isSOS ? 'text-red-700 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'
                              }`}>
                                {notif.title}
                              </p>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {notif.message}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                {new Date(notif.createdAt).toLocaleString('en-IN', {
                                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                                })}
                              </span>
                              {notif.actionLink && (
                                <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                                  Click to view →
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Delete button */}
                          <button
                            onClick={(e) => deleteNotification(e, notif._id)}
                            className="shrink-0 p-1 text-slate-300 hover:text-rose-500 transition-colors rounded cursor-pointer"
                            title="Delete"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 text-center">
                <button
                  onClick={handleViewAll}
                  className="text-xs font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400 transition-colors cursor-pointer"
                >
                  View all notifications →
                </button>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationDropdown;
