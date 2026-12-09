import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { dealsApi } from '../api';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiDollarSign,
  FiArrowLeft, FiArrowRight, FiEye, FiEdit, FiTrash2, FiCalendar,
  FiUser, FiHome, FiFlag, FiClock, FiPlusCircle, FiMinusCircle,
  FiChevronLeft, FiChevronRight, FiBarChart2
} from 'react-icons/fi';
import { formatCurrency, formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { DEAL_STAGES } from '../utils/constants';
import toast from 'react-hot-toast';

const stageOrder = ['qualification', 'discovery', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];

export function Pipeline() {
  const { user, hasPermission } = useAuth();
  const [pipelineData, setPipelineData] = useState({ stages: {}, total: 0, weightedTotal: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ assignedTo: '', companyId: '' });
  const [showModal, setShowModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [formData, setFormData] = useState({
    title: '', companyId: '', contactId: '', value: 0, stage: 'qualification',
    probability: 25, expectedCloseDate: '', source: 'inbound', description: '', tags: [], assignedTo: '',
  });
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [users, setUsers] = useState([]);

  const fetchPipeline = useCallback(async () => {
    setLoading(true);
    try {
      const response = await dealsApi.getPipeline(filters);
      setPipelineData(response.data);
    } catch (error) {
      toast.error('Failed to load pipeline');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchRefData = useCallback(async () => {
    try {
      const [comp, cont, usr] = await Promise.all([
        dealsApi.getCompanies(),
        dealsApi.getContacts(),
        dealsApi.getUsers(),
      ]);
      setCompanies(comp.data);
      setContacts(cont.data);
      setUsers(usr.data);
    } catch (error) {
      console.error('Failed to load reference data');
    }
  }, []);

  useEffect(() => { fetchPipeline(); fetchRefData(); }, [fetchPipeline, fetchRefData]);

  const handleStageChange = async (deal, newStage) => {
    try {
      await dealsApi.updateStage(deal._id, newStage);
      toast.success(`Moved to ${DEAL_STAGES.find(s => s.value === newStage)?.label}`);
      fetchPipeline();
    } catch (error) {
      toast.error('Failed to update stage');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this deal?')) return;
    try {
      await dealsApi.delete(id);
      toast.success('Deal deleted');
      fetchPipeline();
    } catch (error) {
      toast.error('Failed to delete deal');
    }
  };

  const openModal = (deal = null, targetStage = null) => {
    if (deal) {
      setEditingDeal(deal);
      setFormData({
        title: deal.title, companyId: deal.company?._id || '', contactId: deal.contact?._id || '',
        value: deal.value, stage: targetStage || deal.stage, probability: deal.probability,
        expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : '',
        source: deal.source, description: deal.description || '', tags: deal.tags || [],
        assignedTo: deal.assignedTo?._id || '',
      });
    } else {
      setEditingDeal(null);
      setFormData({ title: '', companyId: '', contactId: '', value: 0, stage: targetStage || 'qualification', probability: 25, expectedCloseDate: '', source: 'inbound', description: '', tags: [], assignedTo: '' });
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('deals:create');
  const canUpdate = hasPermission('deals:update');
  const canDelete = hasPermission('deals:delete');

  const renderStageColumn = (stage) => {
    const stageInfo = DEAL_STAGES.find(s => s.value === stage);
    const deals = pipelineData.stages[stage] || [];
    const stageValue = deals.reduce((sum, d) => sum + (d.value * d.probability / 100), 0);
    const dealCount = deals.length;

    return (
      <div key={stage} className="bg-gray-50 dark:bg-gray-800/50 rounded-xl flex-1 min-w-[300px] max-h-[calc(100vh-300px)] flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className={`badge ${stageInfo.color} text-sm`}>{stageInfo.label}</span>
              <span className="text-sm font-mono text-gray-500 bg-white dark:bg-gray-700 px-2 py-0.5 rounded">{dealCount}</span>
            </div>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(stageValue)}</span>
          </div>
          <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-primary-500 transition-all duration-300" style={{ width: `${pipelineData.total > 0 ? (stageValue / pipelineData.total) * 100 : 0}%` }} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3" role="list" aria-label={`${stageInfo.label} deals`}>
          {deals.map(deal => (
            <div
              key={deal._id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-all duration-200"
              onClick={() => canUpdate && openModal(deal)}
              draggable={canUpdate}
              onDragStart={(e) => { e.dataTransfer.setData('dealId', deal._id); e.dataTransfer.setData('fromStage', stage); }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dealId = e.dataTransfer.getData('dealId');
                const fromStage = e.dataTransfer.getData('fromStage');
                if (dealId && fromStage !== stage) handleStageChange({ _id: dealId }, stage);
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{deal.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{deal.company?.name}</p>
                </div>
                {canUpdate && <FiChevronRight className="text-gray-400 flex-shrink-0" size={16} />}
              </div>

              <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <span className="text-lg font-bold text-primary-600">{formatCurrency(deal.value * deal.probability / 100)}</span>
                <span className="text-xs text-gray-500 line-through">{formatCurrency(deal.value)}</span>
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-500 mt-2">
                {deal.expectedCloseDate && (
                  <span className="flex items-center gap-1">
                    <FiCalendar size={12} />
                    {formatRelativeTime(deal.expectedCloseDate)}
                  </span>
                )}
                {deal.probability && <span className="badge badge-secondary badge-sm">{deal.probability}%</span>}
                {deal.assignedTo && (
                  <span className="flex items-center gap-1">
                    <FiUser size={12} />
                    {deal.assignedTo.firstName[0]}.{deal.assignedTo.lastName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 mt-2">
                {DEAL_STAGES.filter(s => stageOrder.indexOf(s.value) > stageOrder.indexOf(stage)).map(nextStage => (
                  <button
                    key={nextStage.value}
                    className="p-1 text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                    onClick={(e) => { e.stopPropagation(); handleStageChange(deal, nextStage.value); }}
                    title={`Move to ${nextStage.label}`}
                  >
                    <FiArrowRight size={14} />
                  </button>
                ))}
              </div>
            </div>
          ))}

          {canCreate && (
            <button className="w-full text-center text-gray-500 hover:text-primary-600 py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg" onClick={() => openModal(null, stage)}>
              <FiPlusCircle size={24} className="mx-auto mb-1" />
              <div className="text-sm">Add Deal</div>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Deal Pipeline</h1>
          <p className="text-gray-600 dark:text-gray-400">Drag and drop deals between stages</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <select value={filters.assignedTo} onChange={(e) => setFilters(prev => ({ ...prev, assignedTo: e.target.value }))} className="input pl-10 w-auto">
              <option value="">All Owners</option>
              {users.map(u => <option key={u._id} value={u._id}>{u.firstName} {u.lastName}</option>)}
            </select>
          </div>
          <button className="btn btn-secondary" onClick={fetchPipeline} disabled={loading}>
            <FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total Pipeline</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(pipelineData.total || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Weighted Value</p>
          <p className="text-2xl font-bold text-primary-600">{formatCurrency(pipelineData.weightedTotal || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total Deals</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{Object.values(pipelineData.stages).flat().length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Avg Probability</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {Object.values(pipelineData.stages).flat().length > 0
              ? Math.round(Object.values(pipelineData.stages).flat().reduce((sum, d) => sum + d.probability, 0) / Object.values(pipelineData.stages).flat().length)
              : 0}%
          </p>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4" role="list" aria-label="Pipeline Stages">
        {stageOrder.map(renderStageColumn)}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingDeal ? 'Edit Deal' : 'Add Deal'} size="lg">
        <form onSubmit={(e) => { e.preventDefault(); }} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Title *</label>
              <input type="text" className="input" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} required />
            </div>
            <div>
              <label className="form-label">Company *</label>
              <select className="input" value={formData.companyId} onChange={(e) => setFormData(prev => ({ ...prev, companyId: e.target.value }))} required>
                <option value="">Select Company</option>
                {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Contact</label>
              <select className="input" value={formData.contactId} onChange={(e) => setFormData(prev => ({ ...prev, contactId: e.target.value }))}>
                <option value="">Select Contact</option>
                {contacts.map(c => <option key={c._id} value={c._id}>{c.firstName} {c.lastName}</option>)}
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
              <input type="number" className="input" min="0" step="1000" value={formData.value} onChange={(e) => setFormData(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))} required />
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
              <input type="date" className="input" value={formData.expectedCloseDate} onChange={(e) => setFormData(prev => ({ ...prev, expectedCloseDate: e.target.value }))} required />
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
            <button type="button" className="btn btn-primary" onClick={async () => {
              try {
                if (editingDeal) {
                  await dealsApi.update(editingDeal._id, formData);
                  toast.success('Deal updated');
                } else {
                  await dealsApi.create(formData);
                  toast.success('Deal created');
                }
                setShowModal(false);
                fetchPipeline();
              } catch (error) {
                toast.error('Failed to save deal');
              }
            }}>Save Deal</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Pipeline;