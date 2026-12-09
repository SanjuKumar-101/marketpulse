import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { activitiesApi, companiesApi, contactsApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiSearch, FiFilter, FiDownload, FiRefreshCw, FiActivity, FiEye,
  FiEdit, FiTrash2, FiMousePointer, FiDownload as FiDownloadIcon,
  FiMail, FiFileText, FiGlobe, FiPhone, FiCalendar, FiClock,
  FiArrowUpRight, FiArrowDownRight, FiTag, FiUser, FiHome
} from 'react-icons/fi';
import { formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { ACTIVITY_TYPES } from '../utils/constants';
import toast from 'react-hot-toast';

const typeIcons = {
  page_view: FiGlobe, scroll: FiMousePointer, click: FiMousePointer,
  download: FiDownloadIcon, form_submit: FiFileText, form_start: FiFileText,
  pricing_view: FiArrowUpRight, demo_request: FiCalendar, email_open: FiMail,
  email_click: FiMail, linkedin_visit: FiGlobe, call: FiPhone, meeting: FiCalendar,
};

export function Activities() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', type: '', companyId: '', contactId: '', dateFrom: '', dateTo: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [stats, setStats] = useState({});
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await activitiesApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load activities');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await activitiesApi.getStats(filters);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  }, [filters]);

  const fetchRefData = useCallback(async () => {
    try {
      const [comp, cont] = await Promise.all([
        companiesApi.getAll({ limit: 1000, isActive: true }),
        contactsApi.getAll({ limit: 1000 }),
      ]);
      setCompanies(comp.data);
      setContacts(cont.data);
    } catch (error) {
      console.error('Failed to load reference data');
    }
  }, []);

  useEffect(() => { fetchData(); fetchStats(); }, [fetchData, fetchStats]);
  useEffect(() => { fetchRefData(); }, [fetchRefData]);

  const columns = [
    { key: 'type', label: 'Type', width: '140px', render: (val) => {
      const Icon = typeIcons[val] || FiActivity;
      const typeInfo = ACTIVITY_TYPES.find(t => t.value === val);
      return (
        <span className="badge badge-primary flex items-center gap-1">
          <Icon size={12} /> {typeInfo?.label || val}
        </span>
      );
    }},
    { key: 'company', label: 'Company', width: '180px', render: (val) => val ? (
      <div className="flex items-center gap-2">
        <div className="avatar avatar-sm bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
          <FiHome size={12} />
        </div>
        <span className="font-medium">{val.name}</span>
      </div>
    ) : '-' },
    { key: 'contact', label: 'Contact', width: '180px', render: (val) => val ? (
      <div className="flex items-center gap-2">
        <div className="avatar avatar-sm">{getInitials(val.firstName, val.lastName)}</div>
        <span className="text-sm">{val.firstName} {val.lastName}</span>
      </div>
    ) : '-' },
    { key: 'sessionId', label: 'Session', width: '140px', render: (val) => val ? <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{val.slice(0, 12)}...</code> : '-' },
    { key: 'pageUrl', label: 'Page / Detail', width: '250px', render: (val, row) => (
      <div className="text-sm">
        {row.pageTitle && <p className="font-medium">{row.pageTitle}</p>}
        {val && <a href={val} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline truncate block">{val}</a>}
        {row.metadata && Object.keys(row.metadata).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(row.metadata).map(([k, v]) => <span key={k} className="badge badge-secondary badge-sm">{k}: {v}</span>)}
          </div>
        )}
      </div>
    )},
    { key: 'duration', label: 'Duration', width: '100px', render: (val) => val ? `${val}s` : '-' },
    { key: 'source', label: 'Source', width: '120px', render: (val) => val ? <span className="badge badge-secondary">{val}</span> : '-' },
    { key: 'createdAt', label: 'Time', width: '140px', type: 'relative' },
  ];

  const statCards = [
    { title: 'Total Activities', value: stats.total || 0, icon: FiActivity, color: 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' },
    { title: 'Unique Visitors', value: stats.uniqueVisitors || 0, icon: FiUser, color: 'bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400' },
    { title: 'Page Views', value: stats.pageViews || 0, icon: FiGlobe, color: 'bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400' },
    { title: 'Conversions', value: stats.conversions || 0, icon: FiArrowUpRight, color: 'bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Activities</h1>
          <p className="text-gray-600 dark:text-gray-400">Real-time visitor and engagement tracking</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
          <FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className="card p-4">
            <div className="flex items-center gap-3">
              <div className={classNames('p-3 rounded-xl', stat.color)}>
                <stat.icon size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Search activities..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.type} onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Types</option>
              {ACTIVITY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select value={filters.companyId} onChange={(e) => setFilters(prev => ({ ...prev, companyId: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Companies</option>
              {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <input type="date" className="input w-auto" value={filters.dateFrom} onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value, page: 1 }))} placeholder="From" />
            <input type="date" className="input w-auto" value={filters.dateTo} onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value, page: 1 }))} placeholder="To" />
            <button className="btn btn-secondary" onClick={fetchData} disabled={loading}><FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} /></button>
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
            onRowClick={(activity) => { setSelectedActivity(activity); setShowDetailModal(true); }}
            emptyMessage="No activities found"
          />
        </div>
      </div>

      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Activity Details" size="lg">
        {selectedActivity && (
          <>
          {(() => {
            const Icon = typeIcons[selectedActivity.type] || FiActivity;
            const typeInfo = ACTIVITY_TYPES.find(t => t.value === selectedActivity.type);
            return (
              <div className="space-y-6">
                <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <div className="p-3 bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 rounded-xl">
                    <Icon size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{typeInfo?.label || selectedActivity.type}</h3>
                    <p className="text-sm text-gray-500">{formatRelativeTime(selectedActivity.createdAt)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Session ID</p>
                    <p className="font-mono text-sm bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded">{selectedActivity.sessionId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">IP Address</p>
                    <p className="font-mono text-sm">{selectedActivity.ipAddress || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">User Agent</p>
                    <p className="text-xs text-gray-600 truncate">{selectedActivity.userAgent || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Duration</p>
                    <p className="font-medium">{selectedActivity.duration ? `${selectedActivity.duration}s` : 'N/A'}</p>
                  </div>
                </div>

                {selectedActivity.company && (
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Company</h4>
                    <div className="flex items-center gap-3">
                      <div className="avatar avatar-md bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                        <FiHome size={20} />
                      </div>
                      <div>
                        <p className="font-medium">{selectedActivity.company.name}</p>
                        <p className="text-sm text-gray-500">{selectedActivity.company.domain}</p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedActivity.contact && (
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Contact</h4>
                    <div className="flex items-center gap-3">
                      <div className="avatar avatar-md">{getInitials(selectedActivity.contact.firstName, selectedActivity.contact.lastName)}</div>
                      <div>
                        <p className="font-medium">{selectedActivity.contact.firstName} {selectedActivity.contact.lastName}</p>
                        <p className="text-sm text-gray-500">{selectedActivity.contact.email}</p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedActivity.metadata && Object.keys(selectedActivity.metadata).length > 0 && (
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Metadata</h4>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(selectedActivity.metadata).map(([k, v]) => (
                        <span key={k} className="badge badge-secondary">{k}: {v}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
          </>
        )}
      </Modal>
    </div>
  );
}

export default Activities;