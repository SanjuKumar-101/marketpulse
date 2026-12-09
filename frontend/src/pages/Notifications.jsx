import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { notificationsApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiSearch, FiFilter, FiDownload, FiRefreshCw, FiBell, FiMail,
  FiMessageSquare, FiCheckCircle, FiXCircle, FiClock, FiCalendar,
  FiAlertTriangle, FiInfo, FiStar, FiTrash2, FiEye, FiEdit,
  FiArrowLeft, FiArrowRight, FiHome
} from 'react-icons/fi';
import { formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { NOTIFICATION_TYPES, NOTIFICATION_CHANNELS } from '../utils/constants';
import toast from 'react-hot-toast';

const typeIcons = {
  info: FiInfo, warning: FiAlertTriangle, success: FiCheckCircle,
  error: FiXCircle, deal: FiStar, task: FiCalendar, activity: FiClock,
  system: FiInfo, mention: FiMessageSquare, reminder: FiBell,
};

const channelIcons = {
  in_app: FiBell, email: FiMail, push: FiMessageSquare, sms: FiMessageSquare,
};

export function Notifications() {
  const { user, hasPermission } = useAuth();
  const { socket, notifications: realtimeNotifications } = useSocket();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 30, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', type: '', channel: '', read: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [stats, setStats] = useState({ unread: 0, total: 0 });
  const [selectedNotifications, setSelectedNotifications] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await notificationsApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await notificationsApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  }, []);

  useEffect(() => { fetchData(); fetchStats(); }, [fetchData, fetchStats]);

  useEffect(() => {
    if (realtimeNotifications.length > 0) {
      const newNotifs = realtimeNotifications.filter(n => !data.some(d => d._id === n._id));
      if (newNotifs.length > 0) {
        setData(prev => [...newNotifs, ...prev].slice(0, pagination.limit));
        fetchStats();
      }
    }
  }, [realtimeNotifications, data, pagination.limit, fetchStats]);

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setData(prev => prev.map(n => n._id === id ? { ...n, read: true, readAt: new Date().toISOString() } : n));
      fetchStats();
    } catch (error) {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setData(prev => prev.map(n => ({ ...n, read: true, readAt: new Date().toISOString() })));
      fetchStats();
      toast.success('All marked as read');
    } catch (error) {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this notification?')) return;
    try {
      await notificationsApi.delete(id);
      setData(prev => prev.filter(n => n._id !== id));
      fetchStats();
      toast.success('Notification deleted');
    } catch (error) {
      toast.error('Failed to delete notification');
    }
  };

  const handleActionClick = async (notification) => {
    if (!notification.read) await handleMarkRead(notification._id);
    if (notification.actionUrl) window.open(notification.actionUrl, '_blank');
  };

  const getChannelIcon = (channel) => channelIcons[channel] || FiBell;

  const columns = [
    { key: 'read', label: '', width: '50px', render: (val, row) => (
      <input type="checkbox" checked={val} onChange={() => !val && handleMarkRead(row._id)} className="checkbox" />
    )},
    { key: 'type', label: 'Type', width: '120px', render: (val) => {
      const Icon = typeIcons[val] || FiBell;
      return <span className="badge badge-primary flex items-center gap-1"><Icon size={12} /> {val}</span>;
    }},
    { key: 'title', label: 'Notification', width: '350px', render: (val, row) => (
      <div className={classNames(!row.read && 'font-semibold')}>
        <p className="truncate">{val}</p>
        {row.message && <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{row.message}</p>}
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
          {row.channels?.map(c => {
            const ChannelIcon = getChannelIcon(c);
            return <span key={c} className="flex items-center gap-1"><ChannelIcon size={10} className="inline" /> {c}</span>;
          })}
        </div>
      </div>
    )},
    { key: 'relatedEntity', label: 'Related', width: '180px', render: (val) => val ? (
      <div className="flex items-center gap-2">
        {val.type === 'company' && <FiHome className="text-primary-500" size={14} />}
        {val.type === 'contact' && <FiUser className="text-success-500" size={14} />}
        {val.type === 'deal' && <FiStar className="text-warning-500" size={14} />}
        {val.type === 'task' && <FiCalendar className="text-secondary-500" size={14} />}
        <span className="text-sm">{val.name}</span>
      </div>
    ) : '-' },
    { key: 'priority', label: 'Priority', width: '100px', type: 'badge', badgeVariant: 'custom', badgeOptions: [
      { value: 'low', label: 'Low', color: 'gray' },
      { value: 'normal', label: 'Normal', color: 'blue' },
      { value: 'high', label: 'High', color: 'orange' },
      { value: 'urgent', label: 'Urgent', color: 'red' },
    ]},
    { key: 'createdAt', label: 'Time', width: '140px', type: 'relative' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          <p className="text-gray-600 dark:text-gray-400">Real-time alerts and updates</p>
        </div>
        <div className="flex gap-2">
          {stats.unread > 0 && (
            <button className="btn btn-primary" onClick={handleMarkAllRead}>
              <FiCheckCircle size={18} /> Mark All Read ({stats.unread})
            </button>
          )}
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
            <FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-4 border-l-4 border-danger-500">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-danger-100 text-danger-600 dark:bg-danger-900/30 dark:text-danger-400 rounded-xl">
              <FiBell size={20} />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Unread</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.unread}</p>
            </div>
          </div>
        </div>
        <div className="card p-4 border-l-4 border-primary-500">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400 rounded-xl">
              <FiMail size={20} />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Email Sent</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.emailSent || 0}</p>
            </div>
          </div>
        </div>
        <div className="card p-4 border-l-4 border-success-500">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400 rounded-xl">
              <FiCheckCircle size={20} />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Read Rate</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.total > 0 ? `${Math.round((stats.read / stats.total) * 100)}%` : '0%'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Search notifications..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.type} onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Types</option>
              {Object.keys(typeIcons).map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filters.channel} onChange={(e) => setFilters(prev => ({ ...prev, channel: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Channels</option>
              {Object.keys(channelIcons).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filters.read} onChange={(e) => setFilters(prev => ({ ...prev, read: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All</option>
              <option value="true">Read</option>
              <option value="false">Unread</option>
            </select>
          </div>
        </div>

        <div className="card-body p-0">
          <DataTable
            data={data}
            columns={columns}
            loading={loading}
            pagination={pagination}
            onPageChange={setPagination}
            onSortChange={setSorting}
            sorting={sorting}
            rowKey="_id"
            selectable
            selectedRows={selectedNotifications}
            onSelectionChange={setSelectedNotifications}
            onRowClick={(notification) => handleActionClick(notification)}
            emptyMessage="No notifications"
            actions={(notification) => (
              <div className="flex items-center gap-1">
                {!notification.read && (
                  <button className="p-1 text-gray-500 hover:text-success-600" onClick={(e) => { e.stopPropagation(); handleMarkRead(notification._id); }} title="Mark Read"><FiCheckCircle size={16} /></button>
                )}
                <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(notification._id); }} title="Delete"><FiTrash2 size={16} /></button>
              </div>
            )}
          />
        </div>
      </div>
    </div>
  );
}

export default Notifications;