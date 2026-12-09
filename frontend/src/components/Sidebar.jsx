import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiGrid,
  FiUsers,
  FiUser,
  FiTrendingUp,
  FiTarget,
  FiMail,
  FiDollarSign,
  FiCalendar,
  FiBell,
  FiCheckSquare,
  FiSettings,
  FiLink,
  FiActivity,
  FiStar,
  FiBarChart2,
  FiZap,
  FiChevronLeft,
  FiChevronRight,
  FiLogOut,
  FiUserPlus,
  FiShield,
} from 'react-icons/fi';
import { classNames } from '../utils/formatters';
import { ROLES, ROLE_LABELS } from '../utils/constants';

const navigation = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: FiGrid,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_ANALYST, ROLES.VIEWER],
    children: [
      { key: 'overview', label: 'Overview', path: '/dashboard' },
      { key: 'sales', label: 'Sales', path: '/dashboard/sales', roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP] },
      { key: 'marketing', label: 'Marketing', path: '/dashboard/marketing', roles: [ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.MARKETING_ANALYST] },
      { key: 'intent', label: 'Intent Intelligence', path: '/dashboard/intent', roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.MARKETING_ANALYST] },
    ],
  },
  {
    key: 'companies',
    label: 'Companies',
    icon: FiUsers,
    path: '/companies',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_ANALYST, ROLES.VIEWER],
  },
  {
    key: 'contacts',
    label: 'Contacts',
    icon: FiUser,
    path: '/contacts',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_ANALYST, ROLES.VIEWER],
  },
  {
    key: 'intent-scores',
    label: 'Intent Scores',
    icon: FiTrendingUp,
    path: '/intent-scores',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.MARKETING_ANALYST, ROLES.SALES_REP],
  },
  {
    key: 'deals',
    label: 'Deals',
    icon: FiDollarSign,
    path: '/deals',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
    children: [
      { key: 'pipeline', label: 'Pipeline', path: '/deals/pipeline' },
      { key: 'list', label: 'All Deals', path: '/deals' },
    ],
  },
  {
    key: 'campaigns',
    label: 'Campaigns',
    icon: FiMail,
    path: '/campaigns',
    roles: [ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.MARKETING_ANALYST, ROLES.SALES_MANAGER],
  },
  {
    key: 'activities',
    label: 'Activities',
    icon: FiActivity,
    path: '/activities',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.MARKETING_ANALYST],
  },
  {
    key: 'tasks',
    label: 'Tasks',
    icon: FiCheckSquare,
    path: '/tasks',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_ANALYST],
  },
  {
    key: 'notifications',
    label: 'Notifications',
    icon: FiBell,
    path: '/notifications',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_ANALYST, ROLES.VIEWER],
  },
  {
    key: 'integrations',
    label: 'Integrations',
    icon: FiLink,
    path: '/integrations',
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.MARKETING_MANAGER],
  },
  {
    key: 'users',
    label: 'Users',
    icon: FiUserPlus,
    path: '/users',
    roles: [ROLES.ADMIN],
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: FiSettings,
    path: '/settings',
    roles: [ROLES.ADMIN],
  },
];

export function Sidebar({ collapsed, onToggleCollapse }) {
  const { user, hasRole } = useAuth();
  const location = useLocation();
  const [expandedItems, setExpandedItems] = useState(['dashboard', 'deals']);

  const filteredNav = navigation.filter(item => hasRole(item.roles));

  const isActive = (path) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path + '/'));

  const hasActiveChild = (item) => {
    if (!item.children) return false;
    return item.children.some(child => hasRole(child.roles) && isActive(child.path));
  };

  const toggleExpand = (key) => {
    setExpandedItems(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  return (
    <aside
      className={classNames(
        'fixed left-0 top-0 z-40 h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 transition-all duration-300 flex flex-col',
        collapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Main navigation"
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
        {!collapsed && (
          <NavLink to="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <FiZap className="text-white" size={20} />
            </div>
            <span className="font-bold text-xl text-gray-900 dark:text-white">MarketPulse</span>
          </NavLink>
        )}
        <button
          onClick={onToggleCollapse}
          className={classNames(
            'p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors',
            collapsed && 'ml-auto'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <FiChevronRight size={20} /> : <FiChevronLeft size={20} />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1" role="navigation" aria-label="Sidebar navigation">
        {filteredNav.map((item) => {
          const hasChildren = item.children && item.children.some(child => hasRole(child.roles));
          const isExpanded = expandedItems.includes(item.key);
          const isItemActive = isActive(item.path) || hasActiveChild(item);

          if (hasChildren) {
            return (
              <div key={item.key} className="group">
                <button
                  onClick={() => toggleExpand(item.key)}
                  className={classNames(
                    'sidebar-link w-full group',
                    isItemActive && 'sidebar-link-active',
                    collapsed && 'justify-center px-3'
                  )}
                  aria-expanded={isExpanded}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" size={20} aria-hidden="true" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left">{item.label}</span>
                      <FiChevronRight
                        className={classNames(
                          'w-4 h-4 transition-transform',
                          isExpanded && 'rotate-90'
                        )}
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
                {!collapsed && isExpanded && (
                  <div className="mt-1 ml-10 space-y-1 animate-slide-down" role="group" aria-label={`${item.label} submenu`}>
                    {item.children
                      .filter(child => hasRole(child.roles))
                      .map((child) => (
                        <NavLink
                          key={child.key}
                          to={child.path}
                          className={({ isActive }) => classNames(
                            'sidebar-link px-3 py-2 text-sm',
                            isActive && 'sidebar-link-active'
                          )}
                        >
                          {child.label}
                        </NavLink>
                      ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.key}
              to={item.path}
              className={({ isActive }) => classNames(
                'sidebar-link',
                isActive && 'sidebar-link-active',
                collapsed && 'justify-center px-3'
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" size={20} aria-hidden="true" />
              {!collapsed && <span className="flex-1 text-left">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-200 dark:border-gray-700">
        {!collapsed ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <div className="avatar avatar-sm">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{ROLE_LABELS[user?.role] || user?.role}</p>
              </div>
            </div>
            <NavLink
              to="/profile"
              className="sidebar-link text-sm"
            >
              <FiUser className="w-4 h-4" size={18} />
              <span>Profile</span>
            </NavLink>
            <button className="sidebar-link text-sm text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20" onClick={() => {}}>
              <FiLogOut className="w-4 h-4" size={18} />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="avatar avatar-md" title={`${user?.firstName} ${user?.lastName}`}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <button className="p-2 rounded-lg text-gray-500 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20 transition-colors" title="Logout">
              <FiLogOut size={20} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;