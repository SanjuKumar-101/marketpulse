import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { integrationsApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiLink,
  FiDatabase, FiMail, FiPhone, FiGlobe, FiCpu, FiCloud,
  FiSettings, FiCheckCircle, FiXCircle, FiAlertTriangle,
  FiEdit, FiTrash2, FiEye, FiExternalLink, FiRefreshCcw,
  FiKey, FiLock, FiUnlock, FiActivity
} from 'react-icons/fi';
import { formatRelativeTime, classNames } from '../utils/formatters';
import { INTEGRATION_TYPES, INTEGRATION_STATUSES } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  name: '',
  type: 'crm',
  status: 'pending',
  description: '',
  config: {
    apiKey: '', apiSecret: '', baseUrl: '', webhookUrl: '',
    username: '', password: '', token: '', refreshToken: '',
    domain: '', clientId: '', clientSecret: '', tenantId: '',
  },
  fieldMappings: [],
  syncSettings: {
    autoSync: true, syncFrequency: 'hourly', syncDirection: 'bidirectional',
    conflictResolution: 'source_wins', batchSize: 100,
  },
  tags: [],
};

const typeIcons = {
  crm: FiDatabase, marketing: FiMail, calendar: FiPhone,
  erp: FiCpu, analytics: FiGlobe, communication: FiMessageSquare,
  storage: FiCloud, webhook: FiLink, custom: FiSettings,
};

const statusConfig = {
  active: { color: 'success', icon: FiCheckCircle, label: 'Active' },
  inactive: { color: 'gray', icon: FiXCircle, label: 'Inactive' },
  pending: { color: 'warning', icon: FiAlertTriangle, label: 'Pending Setup' },
  error: { color: 'danger', icon: FiAlertTriangle, label: 'Error' },
  testing: { color: 'primary', icon: FiActivity, label: 'Testing' },
};

export function Integrations() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', type: '', status: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [showModal, setShowModal] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(null);
  const [syncing, setSyncing] = useState(null);
  const [selectedIntegrations, setSelectedIntegrations] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await integrationsApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load integrations');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Name is required';
    if (!formData.type) errors.type = 'Type is required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      if (editingIntegration) {
        await integrationsApi.update(editingIntegration._id, formData);
        toast.success('Integration updated');
      } else {
        await integrationsApi.create(formData);
        toast.success('Integration created');
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save integration');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this integration?')) return;
    try {
      await integrationsApi.delete(id);
      toast.success('Integration deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete integration');
    }
  };

  const handleTest = async (id) => {
    setTesting(id);
    try {
      await integrationsApi.test(id);
      toast.success('Connection test passed');
      fetchData();
    } catch (error) {
      toast.error('Connection test failed');
    } finally {
      setTesting(null);
    }
  };

  const handleSync = async (id) => {
    setSyncing(id);
    try {
      await integrationsApi.sync(id);
      toast.success('Sync initiated');
      fetchData();
    } catch (error) {
      toast.error('Sync failed');
    } finally {
      setSyncing(null);
    }
  };

  const handleStatusChange = async (integration, newStatus) => {
    try {
      await integrationsApi.updateStatus(integration._id, newStatus);
      toast.success(`Status changed to ${statusConfig[newStatus]?.label}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const openModal = (integration = null) => {
    if (integration) {
      setEditingIntegration(integration);
      setFormData({
        name: integration.name, type: integration.type, status: integration.status,
        description: integration.description || '', config: integration.config || {},
        fieldMappings: integration.fieldMappings || [],
        syncSettings: integration.syncSettings || initialFormData.syncSettings,
        tags: integration.tags || [],
      });
    } else {
      setEditingIntegration(null);
      setFormData(initialFormData);
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('integrations:create');
  const canUpdate = hasPermission('integrations:update');
  const canDelete = hasPermission('integrations:delete');

  const getTypeIcon = (type) => typeIcons[type] || FiSettings;

const columns = [
    { key: 'name', label: 'Integration', width: '200px', render: (val, row) => {
      const TypeIcon = getTypeIcon(row.type);
      return (
        <div className="flex items-center gap-3">
          <div className={classNames('p-2 rounded-lg', `bg-${statusConfig[row.status]?.color}-100 text-${statusConfig[row.status]?.color}-600 dark:bg-${statusConfig[row.status]?.color}-900/30 dark:text-${statusConfig[row.status]?.color}-400`)}>
            <TypeIcon size={20} />
          </div>
          <div>
            <p className="font-medium">{val}</p>
            <p className="text-xs text-gray-500">{INTEGRATION_TYPES.find(t => t.value === row.type)?.label}</p>
          </div>
        </div>
      );
    }},
    { key: 'status', label: 'Status', width: '140px', render: (val) => {
      const config = statusConfig[val] || { color: 'gray', icon: FiXCircle, label: val };
      const Icon = config.icon;
      return <span className={`badge badge-${config.color} flex items-center gap-1`}><Icon size={12} /> {config.label}</span>;
    }},
    { key: 'lastSyncAt', label: 'Last Sync', width: '150px', type: 'relative' },
    { key: 'syncStatus', label: 'Sync Status', width: '130px', render: (val) => {
      if (val === 'success') return <FiCheckCircle className="text-success-500" size={18} />;
      if (val === 'error') return <FiXCircle className="text-danger-500" size={18} />;
      if (val === 'pending') return <FiRefreshCcw className="text-warning-500 animate-spin" size={18} />;
      return <FiXCircle className="text-gray-400" size={18} />;
    }},
    { key: 'recordsSynced', label: 'Records', width: '100px', render: (val) => <span className="font-mono">{val?.toLocaleString() || '0'}</span> },
    { key: 'createdAt', label: 'Created', width: '140px', type: 'relative' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Integrations</h1>
          <p className="text-gray-600 dark:text-gray-400">Third-party system connections</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FiPlus size={18} /> Add Integration
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Search integrations..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.type} onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Types</option>
              {INTEGRATION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select value={filters.status} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Statuses</option>
              {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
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
            selectable
            selectedRows={selectedIntegrations}
            onSelectionChange={setSelectedIntegrations}
            onRowClick={(integration) => canUpdate && openModal(integration)}
            emptyMessage="No integrations found"
            actions={canUpdate || canDelete ? (integration) => (
              <div className="flex items-center gap-1">
                {integration.status !== 'active' && canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-success-600" onClick={(e) => { e.stopPropagation(); handleStatusChange(integration, 'active'); }} title="Activate"><FiCheckCircle size={16} /></button>
                )}
                {integration.status === 'active' && canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-gray-600" onClick={(e) => { e.stopPropagation(); handleStatusChange(integration, 'inactive'); }} title="Deactivate"><FiXCircle size={16} /></button>
                )}
                <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); handleTest(integration._id); }} title="Test Connection" disabled={testing === integration._id}>
                  {testing === integration._id ? <FiRefreshCcw className="animate-spin" size={16} /> : <FiTestTube size={16} />}
                </button>
                <button className="p-1 text-gray-500 hover:text-secondary-600" onClick={(e) => { e.stopPropagation(); handleSync(integration._id); }} title="Sync Now" disabled={syncing === integration._id}>
                  {syncing === integration._id ? <FiRefreshCcw className="animate-spin" size={16} /> : <FiRefreshCcw size={16} />}
                </button>
                {canUpdate && <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); openModal(integration); }} title="Edit"><FiEdit size={16} /></button>}
                {canDelete && <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(integration._id); }} title="Delete"><FiTrash2 size={16} /></button>}
              </div>
            ) : null}
          />
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingIntegration ? 'Edit Integration' : 'Add Integration'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Name *</label>
              <input type="text" className={classNames('input', formErrors.name && 'input-error')} value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} />
              {formErrors.name && <p className="text-danger-500 text-sm mt-1">{formErrors.name}</p>}
            </div>
            <div>
              <label className="form-label">Type *</label>
              <select className={classNames('input', formErrors.type && 'input-error')} value={formData.type} onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}>
                {INTEGRATION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              {formErrors.type && <p className="text-danger-500 text-sm mt-1">{formErrors.type}</p>}
            </div>
            <div>
              <label className="form-label">Status</label>
              <select className="input" value={formData.status} onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}>
                {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Description</label>
              <textarea className="input" rows={2} value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} />
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(formData.config).map(([key, value]) => (
                <div key={key}>
                  <label className="form-label">{key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}</label>
                  <input
                    type={key.includes('secret') || key.includes('password') || key.includes('key') ? 'password' : 'text'}
                    className="input"
                    value={value}
                    onChange={(e) => setFormData(prev => ({ ...prev, config: { ...prev.config, [key]: e.target.value } }))}
                    placeholder={`Enter ${key}`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Sync Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="autoSync" className="checkbox" checked={formData.syncSettings.autoSync} onChange={(e) => setFormData(prev => ({ ...prev, syncSettings: { ...prev.syncSettings, autoSync: e.target.checked } }))} />
                <label htmlFor="autoSync" className="text-sm">Auto Sync</label>
              </div>
              <div>
                <label className="form-label">Sync Frequency</label>
                <select className="input" value={formData.syncSettings.syncFrequency} onChange={(e) => setFormData(prev => ({ ...prev, syncSettings: { ...prev.syncSettings, syncFrequency: e.target.value } }))}>
                  <option value="realtime">Real-time</option>
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <div>
                <label className="form-label">Sync Direction</label>
                <select className="input" value={formData.syncSettings.syncDirection} onChange={(e) => setFormData(prev => ({ ...prev, syncSettings: { ...prev.syncSettings, syncDirection: e.target.value } }))}>
                  <option value="bidirectional">Bidirectional</option>
                  <option value="source_to_target">Source → Target</option>
                  <option value="target_to_source">Target → Source</option>
                </select>
              </div>
              <div>
                <label className="form-label">Conflict Resolution</label>
                <select className="input" value={formData.syncSettings.conflictResolution} onChange={(e) => setFormData(prev => ({ ...prev, syncSettings: { ...prev.syncSettings, conflictResolution: e.target.value } }))}>
                  <option value="source_wins">Source Wins</option>
                  <option value="target_wins">Target Wins</option>
                  <option value="manual">Manual Review</option>
                </select>
              </div>
              <div>
                <label className="form-label">Batch Size</label>
                <input type="number" className="input" min="1" max="1000" value={formData.syncSettings.batchSize} onChange={(e) => setFormData(prev => ({ ...prev, syncSettings: { ...prev.syncSettings, batchSize: parseInt(e.target.value) || 100 } }))} />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Integration'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Integrations;