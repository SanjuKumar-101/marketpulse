import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { campaignsApi, companiesApi, contactsApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiMail,
  FiSend, FiActivity, FiDollarSign, FiUsers, FiTarget, FiBarChart2,
  FiEye, FiEdit, FiTrash2, FiCalendar, FiClock, FiCheckCircle,
  FiXCircle, FiPauseCircle, FiPlayCircle, FiCopy, FiShare2
} from 'react-icons/fi';
import { formatCurrency, formatNumber, formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { CAMPAIGN_TYPES, CAMPAIGN_STATUSES } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  name: '',
  type: 'email',
  status: 'draft',
  description: '',
  targetAudience: 'all',
  companyIds: [],
  contactIds: [],
  startDate: '',
  endDate: '',
  budget: 0,
  spent: 0,
  goal: '',
  tags: [],
  settings: {
    subject: '',
    fromName: '',
    fromEmail: '',
    replyTo: '',
    templateId: '',
    abTest: false,
    abTestVariant: '',
  },
};

export function Campaigns() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', status: '', type: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selectedCampaigns, setSelectedCampaigns] = useState([]);
  const [stats, setStats] = useState({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await campaignsApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await campaignsApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Campaign name is required';
    if (!formData.startDate) errors.startDate = 'Start date is required';
    if (formData.budget < 0) errors.budget = 'Budget cannot be negative';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      if (editingCampaign) {
        await campaignsApi.update(editingCampaign._id, formData);
        toast.success('Campaign updated');
      } else {
        await campaignsApi.create(formData);
        toast.success('Campaign created');
      }
      setShowModal(false);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save campaign');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this campaign?')) return;
    try {
      await campaignsApi.delete(id);
      toast.success('Campaign deleted');
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error('Failed to delete campaign');
    }
  };

  const handleStatusChange = async (campaign, newStatus) => {
    try {
      await campaignsApi.updateStatus(campaign._id, newStatus);
      toast.success(`Status changed to ${CAMPAIGN_STATUSES.find(s => s.value === newStatus)?.label}`);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDuplicate = async (campaign) => {
    try {
      await campaignsApi.duplicate(campaign._id);
      toast.success('Campaign duplicated');
      fetchData();
    } catch (error) {
      toast.error('Failed to duplicate campaign');
    }
  };

  const openModal = (campaign = null) => {
    if (campaign) {
      setEditingCampaign(campaign);
      setFormData({
        name: campaign.name, type: campaign.type, status: campaign.status,
        description: campaign.description || '', targetAudience: campaign.targetAudience || 'all',
        companyIds: campaign.companyIds || [], contactIds: campaign.contactIds || [],
        startDate: campaign.startDate ? campaign.startDate.split('T')[0] : '',
        endDate: campaign.endDate ? campaign.endDate.split('T')[0] : '',
        budget: campaign.budget || 0, spent: campaign.spent || 0,
        goal: campaign.goal || '', tags: campaign.tags || [],
        settings: campaign.settings || initialFormData.settings,
      });
    } else {
      setEditingCampaign(null);
      setFormData(initialFormData);
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('campaigns:create');
  const canUpdate = hasPermission('campaigns:update');
  const canDelete = hasPermission('campaigns:delete');

  const columns = [
    { key: 'name', label: 'Campaign', width: '220px', render: (val, row) => (
      <div>
        <p className="font-medium">{val}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{row.type} • {CAMPAIGN_TYPES.find(t => t.value === row.type)?.label}</p>
      </div>
    )},
    { key: 'status', label: 'Status', width: '130px', type: 'badge', badgeVariant: 'custom', badgeOptions: CAMPAIGN_STATUSES.map(s => ({ value: s.value, label: s.label, color: s.color })) },
    { key: 'type', label: 'Type', width: '120px', type: 'badge', badgeVariant: 'custom', badgeOptions: CAMPAIGN_TYPES.map(t => ({ value: t.value, label: t.label })) },
    { key: 'budget', label: 'Budget', width: '120px', render: (val) => <span className="font-mono">{formatCurrency(val)}</span> },
    { key: 'spent', label: 'Spent', width: '120px', render: (val, row) => <span className="font-mono text-primary-600">{formatCurrency(val)}</span> },
    { key: 'roi', label: 'ROI', width: '100px', render: (val, row) => {
      const roi = row.budget > 0 ? ((row.revenue || 0) - row.spent) / row.spent * 100 : 0;
      return <span className={classNames('font-mono font-semibold', roi >= 0 ? 'text-success-600' : 'text-danger-600')}>{roi >= 0 ? '+' : ''}{roi.toFixed(1)}%</span>;
    }},
    { key: 'metrics', label: 'Metrics', width: '200px', render: (val) => (
      <div className="flex items-center gap-4 text-sm">
        <span><FiSend size={14} /> {formatNumber(val?.sent || 0)}</span>
        <span><FiActivity size={14} /> {formatNumber(val?.opens || 0)}</span>
        <span><FiTarget size={14} /> {formatNumber(val?.clicks || 0)}</span>
        <span><FiDollarSign size={14} /> {formatNumber(val?.conversions || 0)}</span>
      </div>
    )},
    { key: 'startDate', label: 'Start Date', width: '130px', type: 'relative' },
    { key: 'endDate', label: 'End Date', width: '130px', type: 'relative' },
  ];

  const statCards = [
    { title: 'Active Campaigns', value: stats.activeCampaigns || 0, icon: FiActivity, color: 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' },
    { title: 'Total Sent', value: formatNumber(stats.totalSent || 0), icon: FiSend, color: 'bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400' },
    { title: 'Total Revenue', value: formatCurrency(stats.totalRevenue || 0), icon: FiDollarSign, color: 'bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400' },
    { title: 'Avg ROI', value: `${(stats.avgROI || 0).toFixed(1)}%`, icon: FiBarChart2, color: 'bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Campaigns</h1>
          <p className="text-gray-600 dark:text-gray-400">Multi-channel marketing campaigns</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FiPlus size={18} /> Create Campaign
          </button>
        )}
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
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Search campaigns..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.status} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Statuses</option>
              {CAMPAIGN_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={filters.type} onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Types</option>
              {CAMPAIGN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
              <FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} />
            </button>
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
            selectedRows={selectedCampaigns}
            onSelectionChange={setSelectedCampaigns}
            onRowClick={(campaign) => canUpdate && openModal(campaign)}
            emptyMessage="No campaigns found"
            actions={canUpdate || canDelete ? (campaign) => (
              <div className="flex items-center gap-1">
                {canUpdate && <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); openModal(campaign); }} title="Edit"><FiEdit size={16} /></button>}
                {campaign.status === 'draft' && canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-success-600" onClick={(e) => { e.stopPropagation(); handleStatusChange(campaign, 'scheduled'); }} title="Schedule"><FiPlayCircle size={16} /></button>
                )}
                {campaign.status === 'scheduled' && canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-warning-600" onClick={(e) => { e.stopPropagation(); handleStatusChange(campaign, 'running'); }} title="Launch"><FiSend size={16} /></button>
                )}
                {['running', 'paused'].includes(campaign.status) && canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-secondary-600" onClick={(e) => { e.stopPropagation(); handleStatusChange(campaign, campaign.status === 'running' ? 'paused' : 'running'); }} title={campaign.status === 'running' ? 'Pause' : 'Resume'}>
                    {campaign.status === 'running' ? <FiPauseCircle size={16} /> : <FiPlayCircle size={16} />}
                  </button>
                )}
                {canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-secondary-600" onClick={(e) => { e.stopPropagation(); handleDuplicate(campaign); }} title="Duplicate"><FiCopy size={16} /></button>
                )}
                {canDelete && <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(campaign._id); }} title="Delete"><FiTrash2 size={16} /></button>}
              </div>
            ) : null}
          />
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingCampaign ? 'Edit Campaign' : 'Create Campaign'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Campaign Name *</label>
              <input type="text" className={classNames('input', formErrors.name && 'input-error')} value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} />
              {formErrors.name && <p className="text-danger-500 text-sm mt-1">{formErrors.name}</p>}
            </div>
            <div>
              <label className="form-label">Type</label>
              <select className="input" value={formData.type} onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}>
                {CAMPAIGN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Status</label>
              <select className="input" value={formData.status} onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}>
                {CAMPAIGN_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Target Audience</label>
              <select className="input" value={formData.targetAudience} onChange={(e) => setFormData(prev => ({ ...prev, targetAudience: e.target.value }))}>
                <option value="all">All Contacts</option>
                <option value="companies">Specific Companies</option>
                <option value="contacts">Specific Contacts</option>
                <option value="segment">Segment</option>
              </select>
            </div>
            <div>
              <label className="form-label">Start Date *</label>
              <input type="date" className={classNames('input', formErrors.startDate && 'input-error')} value={formData.startDate} onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))} />
              {formErrors.startDate && <p className="text-danger-500 text-sm mt-1">{formErrors.startDate}</p>}
            </div>
            <div>
              <label className="form-label">End Date</label>
              <input type="date" className="input" value={formData.endDate} onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Budget</label>
              <input type="number" className={classNames('input', formErrors.budget && 'input-error')} min="0" step="1000" value={formData.budget} onChange={(e) => setFormData(prev => ({ ...prev, budget: parseFloat(e.target.value) || 0 }))} />
              {formErrors.budget && <p className="text-danger-500 text-sm mt-1">{formErrors.budget}</p>}
            </div>
            <div>
              <label className="form-label">Spent</label>
              <input type="number" className="input" min="0" step="1000" value={formData.spent} onChange={(e) => setFormData(prev => ({ ...prev, spent: parseFloat(e.target.value) || 0 }))} />
            </div>
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea className="input" rows={3} value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} />
          </div>

          <div>
            <label className="form-label">Goal</label>
            <textarea className="input" rows={2} value={formData.goal} onChange={(e) => setFormData(prev => ({ ...prev, goal: e.target.value }))} />
          </div>

          {formData.targetAudience === 'companies' && (
            <div>
              <label className="form-label">Target Companies</label>
              <select className="input" multiple value={formData.companyIds} onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions).map(o => o.value);
                setFormData(prev => ({ ...prev, companyIds: selected }));
              }}>
                {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          )}

          {formData.targetAudience === 'contacts' && (
            <div>
              <label className="form-label">Target Contacts</label>
              <select className="input" multiple value={formData.contactIds} onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions).map(o => o.value);
                setFormData(prev => ({ ...prev, contactIds: selected }));
              }}>
                {contacts.map(c => <option key={c._id} value={c._id}>{c.firstName} {c.lastName} - {c.company?.name}</option>)}
              </select>
            </div>
          )}

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Email Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Subject Line</label>
                <input type="text" className="input" value={formData.settings.subject} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, subject: e.target.value } }))} />
              </div>
              <div>
                <label className="form-label">From Name</label>
                <input type="text" className="input" value={formData.settings.fromName} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, fromName: e.target.value } }))} />
              </div>
              <div>
                <label className="form-label">From Email</label>
                <input type="email" className="input" value={formData.settings.fromEmail} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, fromEmail: e.target.value } }))} />
              </div>
              <div>
                <label className="form-label">Reply-To Email</label>
                <input type="email" className="input" value={formData.settings.replyTo} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, replyTo: e.target.value } }))} />
              </div>
              <div className="md:col-span-2">
                <label className="form-label">Template ID</label>
                <input type="text" className="input" value={formData.settings.templateId} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, templateId: e.target.value } }))} />
              </div>
              <div className="md:col-span-2 flex items-center gap-2">
                <input type="checkbox" id="abTest" className="checkbox" checked={formData.settings.abTest} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, abTest: e.target.checked } }))} />
                <label htmlFor="abTest" className="text-sm">Enable A/B Test</label>
              </div>
              {formData.settings.abTest && (
                <div className="md:col-span-2">
                  <label className="form-label">Variant B Subject</label>
                  <input type="text" className="input" value={formData.settings.abTestVariant} onChange={(e) => setFormData(prev => ({ ...prev, settings: { ...prev.settings, abTestVariant: e.target.value } }))} />
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Campaign'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Campaigns;