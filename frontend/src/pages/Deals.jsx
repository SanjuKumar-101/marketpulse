import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { dealsApi, companiesApi, contactsApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiDollarSign,
  FiArrowLeft, FiArrowRight, FiEye, FiEdit, FiTrash2, FiCalendar,
  FiUser, FiHome, FiFlag, FiClock, FiPlusCircle, FiMinusCircle,
  FiChevronLeft, FiChevronRight
} from 'react-icons/fi';
import { formatCurrency, formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { DEAL_STAGES, ROLES } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  title: '',
  companyId: '',
  contactId: '',
  value: 0,
  stage: 'qualification',
  probability: 25,
  expectedCloseDate: '',
  source: 'inbound',
  description: '',
  tags: [],
  assignedTo: '',
};

const stageOrder = ['qualification', 'discovery', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];

export function Deals() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', stage: '', companyId: '', assignedTo: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [showModal, setShowModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [selectedDeals, setSelectedDeals] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await dealsApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await dealsApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  }, []);

  const fetchRefData = useCallback(async () => {
    try {
      const [comp, cont, usr] = await Promise.all([
        companiesApi.getAll({ limit: 1000, isActive: true }),
        contactsApi.getAll({ limit: 1000 }),
        dealsApi.getUsers(),
      ]);
      setCompanies(comp.data);
      setContacts(cont.data);
      setUsers(usr.data);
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
    if (!formData.title.trim()) errors.title = 'Title is required';
    if (!formData.companyId) errors.companyId = 'Company is required';
    if (!formData.value || formData.value <= 0) errors.value = 'Value must be greater than 0';
    if (!formData.expectedCloseDate) errors.expectedCloseDate = 'Expected close date is required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      if (editingDeal) {
        await dealsApi.update(editingDeal._id, formData);
        toast.success('Deal updated');
      } else {
        await dealsApi.create(formData);
        toast.success('Deal created');
      }
      setShowModal(false);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save deal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this deal?')) return;
    try {
      await dealsApi.delete(id);
      toast.success('Deal deleted');
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error('Failed to delete deal');
    }
  };

  const handleStageChange = async (deal, newStage) => {
    try {
      await dealsApi.updateStage(deal._id, newStage);
      toast.success(`Moved to ${DEAL_STAGES.find(s => s.value === newStage)?.label}`);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error('Failed to update stage');
    }
  };

  const openModal = (deal = null) => {
    if (deal) {
      setEditingDeal(deal);
      setFormData({
        title: deal.title,
        companyId: deal.company?._id || '',
        contactId: deal.contact?._id || '',
        value: deal.value,
        stage: deal.stage,
        probability: deal.probability,
        expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : '',
        source: deal.source,
        description: deal.description || '',
        tags: deal.tags || [],
        assignedTo: deal.assignedTo?._id || '',
      });
    } else {
      setEditingDeal(null);
      setFormData(initialFormData);
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('deals:create');
  const canUpdate = hasPermission('deals:update');
  const canDelete = hasPermission('deals:delete');

  const stageColumns = stageOrder.map(stage => {
    const stageInfo = DEAL_STAGES.find(s => s.value === stage);
    const stageDeals = data.filter(d => d.stage === stage);
    const stageValue = stageDeals.reduce((sum, d) => sum + (d.value * d.probability / 100), 0);
    return (
      <div key={stage} className="bg-gray-50 dark:bg-gray-800/50 rounded-lg flex-1 min-w-[280px] max-h-[600px] flex flex-col">
        <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`badge ${stageInfo.color}`}>{stageInfo.label}</span>
            <span className="text-sm font-mono text-gray-500">{stageDeals.length}</span>
          </div>
          <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(stageValue)}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {stageDeals.map(deal => (
            <div
              key={deal._id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => canUpdate && openModal(deal)}
            >
              <p className="font-medium text-gray-900 dark:text-white truncate">{deal.title}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{deal.company?.name}</p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                <span className="text-lg font-bold text-primary-600">{formatCurrency(deal.value * deal.probability / 100)}</span>
                <span className="text-xs text-gray-500">{formatCurrency(deal.value)}</span>
              </div>
              {deal.expectedCloseDate && (
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <FiCalendar size={12} /> {formatRelativeTime(deal.expectedCloseDate)}
                </p>
              )}
            </div>
          ))}
          {canCreate && (
            <button className="w-full text-center text-gray-500 hover:text-primary-600 py-2" onClick={() => { openModal(); }}>
              <FiPlusCircle size={20} /> Add Deal
            </button>
          )}
        </div>
      </div>
    );
  });

  const listColumns = [
    { key: 'title', label: 'Deal', width: '220px', render: (val, row) => (
      <div>
        <p className="font-medium">{val}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{row.company?.name}</p>
      </div>
    )},
    { key: 'stage', label: 'Stage', width: '140px', type: 'badge', badgeVariant: 'custom', badgeOptions: DEAL_STAGES.map(s => ({ value: s.value, label: s.label, color: s.color })) },
    { key: 'value', label: 'Value', width: '120px', render: (val) => <span className="font-mono font-semibold">{formatCurrency(val)}</span> },
    { key: 'weightedValue', label: 'Weighted', width: '120px', render: (val, row) => <span className="font-mono font-semibold text-primary-600">{formatCurrency(row.value * row.probability / 100)}</span> },
    { key: 'probability', label: 'Prob.', width: '80px', render: (val) => <span className="text-sm">{val}%</span> },
    { key: 'expectedCloseDate', label: 'Close Date', width: '130px', type: 'relative' },
    { key: 'assignedTo', label: 'Owner', width: '150px', render: (val) => val ? (
      <div className="flex items-center gap-2">
        <div className="avatar avatar-sm">{getInitials(val.firstName, val.lastName)}</div>
        <span className="text-sm">{val.firstName} {val.lastName}</span>
      </div>
    ) : '-' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Deals</h1>
          <p className="text-gray-600 dark:text-gray-400">Pipeline management and deal tracking</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FiPlus size={18} /> Add Deal
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total Pipeline</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(stats.pipelineValue || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Weighted Pipeline</p>
          <p className="text-2xl font-bold text-primary-600">{formatCurrency(stats.weightedPipeline || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Open Deals</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.openDeals || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Avg Deal Size</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(stats.avgDealSize || 0)}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Search deals..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.stage} onChange={(e) => setFilters(prev => ({ ...prev, stage: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Stages</option>
              {DEAL_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={filters.companyId} onChange={(e) => setFilters(prev => ({ ...prev, companyId: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Companies</option>
              {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <button className="btn btn-secondary" onClick={fetchData} disabled={loading}><FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} /></button>
          </div>
        </div>

        <div className="card-body p-0 overflow-x-auto">
          <div className="flex gap-4 p-4 min-w-max" role="list" aria-label="Deal Pipeline">
            {stageColumns}
          </div>
        </div>

        <div className="card-footer border-t border-gray-200 dark:border-gray-700 p-4">
          <button className="btn btn-secondary" onClick={() => fetchData()} disabled={loading}>
            <FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} /> Refresh List View
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">List View</h3>
        </div>
        <div className="card-body p-0">
          <DataTable
            data={data}
            columns={listColumns}
            loading={loading}
            pagination={pagination}
            onPageChange={setPagination}
            onSortChange={setSorting}
            sorting={sorting}
            rowKey="_id"
            selectable
            selectedRows={selectedDeals}
            onSelectionChange={setSelectedDeals}
            onRowClick={(deal) => canUpdate && openModal(deal)}
            emptyMessage="No deals found"
            actions={canUpdate || canDelete ? (deal) => (
              <div className="flex items-center gap-2">
                {canUpdate && <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); openModal(deal); }} title="Edit"><FiEdit size={16} /></button>}
                {canDelete && <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(deal._id); }} title="Delete"><FiTrash2 size={16} /></button>}
              </div>
            ) : null}
          />
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingDeal ? 'Edit Deal' : 'Add Deal'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Title *</label>
              <input type="text" className={classNames('input', formErrors.title && 'input-error')} value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} />
              {formErrors.title && <p className="text-danger-500 text-sm mt-1">{formErrors.title}</p>}
            </div>
            <div>
              <label className="form-label">Company *</label>
              <select className={classNames('input', formErrors.companyId && 'input-error')} value={formData.companyId} onChange={(e) => setFormData(prev => ({ ...prev, companyId: e.target.value }))}>
                <option value="">Select Company</option>
                {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              {formErrors.companyId && <p className="text-danger-500 text-sm mt-1">{formErrors.companyId}</p>}
            </div>
            <div>
              <label className="form-label">Contact</label>
              <select className="input" value={formData.contactId} onChange={(e) => setFormData(prev => ({ ...prev, contactId: e.target.value }))}>
                <option value="">Select Contact</option>
                {contacts.map(c => <option key={c._id} value={c._id}>{c.firstName} {c.lastName} - {c.company?.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Assigned To</label>
              <select className="input" value={formData.assignedTo} onChange={(e) => setFormData(prev => ({ ...prev, assignedTo: e.target.value }))}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u._id} value={u._id}>{u.firstName} {u.lastName}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Deal Value *</label>
              <input type="number" className={classNames('input', formErrors.value && 'input-error')} min="0" step="1000" value={formData.value} onChange={(e) => setFormData(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))} />
              {formErrors.value && <p className="text-danger-500 text-sm mt-1">{formErrors.value}</p>}
            </div>
            <div>
              <label className="form-label">Stage</label>
              <select className="input" value={formData.stage} onChange={(e) => setFormData(prev => ({ ...prev, stage: e.target.value, probability: DEAL_STAGES.find(s => s.value === e.target.value)?.probability || 0 }))}>
                {DEAL_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Probability (%)</label>
              <input type="number" className="input" min="0" max="100" value={formData.probability} onChange={(e) => setFormData(prev => ({ ...prev, probability: parseInt(e.target.value) || 0 }))} />
            </div>
            <div>
              <label className="form-label">Expected Close Date *</label>
              <input type="date" className={classNames('input', formErrors.expectedCloseDate && 'input-error')} value={formData.expectedCloseDate} onChange={(e) => setFormData(prev => ({ ...prev, expectedCloseDate: e.target.value }))} />
              {formErrors.expectedCloseDate && <p className="text-danger-500 text-sm mt-1">{formErrors.expectedCloseDate}</p>}
            </div>
            <div>
              <label className="form-label">Source</label>
              <select className="input" value={formData.source} onChange={(e) => setFormData(prev => ({ ...prev, source: e.target.value }))}>
                <option value="inbound">Inbound</option>
                <option value="outbound">Outbound</option>
                <option value="referral">Referral</option>
                <option value="partner">Partner</option>
                <option value="event">Event</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea className="input" rows={3} value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} />
          </div>

          <div>
            <label className="form-label">Tags (comma separated)</label>
            <input type="text" className="input" value={formData.tags.join(', ')} onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))} />
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Deal'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Deals;