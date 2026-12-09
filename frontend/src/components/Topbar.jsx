import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { FiBell, FiSun, FiMoon, FiMenu, FiX, FiUser, FiSettings, FiLogOut, FiHelpCircle, FiShield } from 'react-icons/fi';
import { Modal } from './Modal';
import { classNames, formatRelativeTime, getInitials } from '../utils/formatters';
import { ROLE_LABELS } from '../utils/constants';

export function Topbar({ onMenuClick, sidebarCollapsed }) {
  const { user, logout, hasRole } = useAuth();
  const { notifications, unreadCount, markNotificationRead, clearNotifications } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const notificationsRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) {
      setDarkMode(saved === 'true');
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
  }, [darkMode]);

  const handleClickOutside = (e) => {
    if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
      setShowNotifications(false);
    }
    if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
      setShowProfileMenu(false);
    }
  };

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    clearNotifications();
  };

  return (
    <header
      className={classNames(
        'fixed top-0 right-0 z-30 h-16 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 sm:px-6 transition-all duration-300',
        sidebarCollapsed ? 'left-16' : 'left-64'
      )}
      role="banner"
    >
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          aria-label="Toggle menu"
        >
          <FiMenu size={24} />
        </button>

        <div className="hidden sm:flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-2">
          <FiShield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">MarketPulse</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <FiSun size={20} /> : <FiMoon size={20} />}
        </button>

        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={classNames(
              'relative p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors',
              unreadCount > 0 && 'text-primary-600'
            )}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          >
            <FiBell size={22} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-danger-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-96 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50 animate-slide-down">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white">Notifications</h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-sm text-primary-600 hover:text-primary-700">Mark all read</button>
                  )}
                  <button onClick={() => setShowNotifications(false)} className="p-1 text-gray-400 hover:text-gray-600">
                    <FiX size={18} />
                  </button>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No notifications yet
                  </div>
                ) : (
                  notifications.slice(0, 20).map((notification) => (
                    <button
                      key={notification.id}
                      onClick={() => {
                        markNotificationRead(notification.id);
                        if (notification.actionUrl) {
                          window.location.href = notification.actionUrl;
                        }
                        setShowNotifications(false);
                      }}
                      className={classNames(
                        'w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border-b border-gray-100 dark:border-gray-700',
                        !notification.isRead && 'bg-primary-50/50 dark:bg-primary-900/10'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={classNames(
                          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                          notification.category === 'success' && 'bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400',
                          notification.category === 'warning' && 'bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400',
                          notification.category === 'error' && 'bg-danger-100 text-danger-600 dark:bg-danger-900/30 dark:text-danger-400',
                          notification.category === 'urgent' && 'bg-danger-100 text-danger-600 dark:bg-danger-900/30 dark:text-danger-400 animate-pulse',
                          notification.category === 'info' && 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400'
                        )}>
                          <FiBell size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={classNames('text-sm font-medium', !notification.isRead && 'font-semibold')} >{notification.title}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5 line-clamp-2">{notification.message}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{formatRelativeTime(notification.createdAt)}</p>
                        </div>
                        {!notification.isRead && (
                          <div className="w-2 h-2 bg-primary-500 rounded-full mt-2 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
              {notifications.length > 20 && (
                <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 text-center">
                  <a href="/notifications" className="text-sm text-primary-600 hover:text-primary-700">View all notifications</a>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative" ref={profileMenuRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="User menu"
            aria-expanded={showProfileMenu}
          >
            <div className="avatar avatar-sm">{getInitials(user?.firstName, user?.lastName)}</div>
            {!sidebarCollapsed && (
              <>
                <span className="text-sm font-medium text-gray-900 dark:text-white hidden md:block">{user?.firstName}</span>
                <FiMenu className="w-4 h-4 text-gray-400 hidden md:block" />
              </>
            )}
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 py-1 z-50 animate-slide-down">
              <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <p className="font-medium text-gray-900 dark:text-white">{user?.firstName} {user?.lastName}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300 rounded-full">
                  {ROLE_LABELS[user?.role] || user?.role}
                </span>
              </div>
              <NavLink
                to="/profile"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <FiUser size={18} />
                Profile
              </NavLink>
              <NavLink
                to="/settings"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <FiSettings size={18} />
                Settings
              </NavLink>
              <NavLink
                to="/help"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <FiHelpCircle size={18} />
                Help & Docs
              </NavLink>
              <hr className="my-1 border-gray-200 dark:border-gray-700" />
              <button
                onClick={() => { logout(); setShowProfileMenu(false); }}
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20"
              >
                <FiLogOut size={18} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

import { NavLink } from 'react-router-dom';

export default Topbar;