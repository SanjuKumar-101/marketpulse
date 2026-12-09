import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { tasksApi, companiesApi, contactsApi, dealsApi, usersApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiCheckSquare,
  FiClock, FiCalendar, FiFlag, FiUser, FiHome, FiDollarSign,
  FiEye, FiEdit, FiTrash2, FiCheckCircle, FiXCircle, FiAlertTriangle,
  FiRepeat, FiStar, FiMoreVertical
} from 'react-icons/fi';
import { formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { TASK_STATUSES, TASK_PRIORITIES, TASK_TYPES } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  title: '',
  description: '',
  type: 'call',
  status: 'pending',
  priority: 'medium',
  dueDate: '',
  dueTime: '',
  companyId: '',
  contactId: '',
  dealId: '',
  assignedTo: '',
  remindAt: '',
  isRecurring: false,
  recurrenceRule: '',
};

export function Tasks() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', type: '', assignedTo: '', companyId: '' });
  const [sorting, setSorting] = useState({ sortBy: 'dueDate', sortOrder: 'asc' });
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [deals, setDeals] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [viewMode, setViewMode] = useState('list');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await tasksApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await tasksApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats');
    }
  }, []);

  const fetchRefData = useCallback(async () => {
    try {
      const [comp, cont, dl, usr] = await Promise.all([
        companiesApi.getAll({ limit: 1000, isActive: true }),
        contactsApi.getAll({ limit: 1000 }),
        dealsApi.getAll({ limit: 1000, stage: { $nin: ['closed_won', 'closed_lost'] } }),
        usersApi.getAll({ limit: 100, isActive: true }),
      ]);
      setCompanies(comp.data);
      setContacts(cont.data);
      setDeals(dl.data);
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
    if (!formData.dueDate) errors.dueDate = 'Due date is required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        dueDate: formData.dueTime ? `${formData.dueDate}T${formData.dueTime}:00` : formData.dueDate,
      };
      if (editingTask) {
        await tasksApi.update(editingTask._id, payload);
        toast.success('Task updated');
      } else {
        await tasksApi.create(payload);
        toast.success('Task created');
      }
      setShowModal(false);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await tasksApi.delete(id);
      toast.success('Task deleted');
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const handleStatusChange = async (task, newStatus) => {
    try {
      await tasksApi.updateStatus(task._id, newStatus);
      toast.success(`Marked as ${TASK_STATUSES.find(s => s.value === newStatus)?.label}`);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const openModal = (task = null) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        title: task.title,
        description: task.description || '',
        type: task.type,
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
        dueTime: task.dueDate ? task.dueDate.split('T')[1]?.slice(0, 5) : '',
        companyId: task.company?._id || '',
        contactId: task.contact?._id || '',
        dealId: task.deal?._id || '',
        assignedTo: task.assignedTo?._id || '',
        remindAt: task.remindAt ? task.remindAt.split('T')[0] : '',
        isRecurring: task.isRecurring,
        recurrenceRule: task.recurrenceRule || '',
      });
    } else {
      setEditingTask(null);
      setFormData(initialFormData);
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('tasks:create');
  const canUpdate = hasPermission('tasks:update');
  const canDelete = hasPermission('tasks:delete');

  const isOverdue = (task) => task.status !== 'completed' && new Date(task.dueDate) < new Date();

  const listColumns = [
    { key: 'title', label: 'Task', width: '250px', render: (val, row) => (
      <div>
        <p className={classNames('font-medium', row.isRecurring && 'text-primary-600')}>
          {row.isRecurring && <FiRepeat className="inline mr-1" size={14} />}
          {val}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {row.company?.name && <span><FiHome size={12} className="inline mr-1" />{row.company.name}</span>}
          {row.contact && <span className="ml-2"><FiUser size={12} className="inline mr-1" />{row.contact.firstName} {row.contact.lastName}</span>}
          {row.deal && <span className="ml-2"><FiDollarSign size={12} className="inline mr-1" />{row.deal.title}</span>}
        </p>
      </div>
    )},
    { key: 'type', label: 'Type', width: '120px', type: 'badge', badgeVariant: 'custom', badgeOptions: TASK_TYPES.map(t => ({ value: t.value, label: t.label })) },
    { key: 'status', label: 'Status', width: '130px', type: 'badge', badgeVariant: 'custom', badgeOptions: TASK_STATUSES.map(s => ({ value: s.value, label: s.label, color: s.color })) },
    { key: 'priority', label: 'Priority', width: '110px', type: 'badge', badgeVariant: 'custom', badgeOptions: TASK_PRIORITIES.map(p => ({ value: p.value, label: p.label, color: p.color })) },
    { key: 'dueDate', label: 'Due', width: '150px', render: (val, row) => (
      <span className={classNames('font-mono', isOverdue(row) && 'text-danger-600', row.status === 'completed' && 'text-success-600')}>
        {formatRelativeTime(val)}
        {row.dueTime && <span className="ml-1 text-xs text-gray-500">{row.dueTime}</span>}
      </span>
    )},
    { key: 'assignedTo', label: 'Assignee', width: '150px', render: (val) => val ? (
      <div className="flex items-center gap-2">
        <div className="avatar avatar-sm">{getInitials(val.firstName, val.lastName)}</div>
        <span className="text-sm">{val.firstName} {val.lastName}</span>
      </div>
    ) : <span className="text-gray-400">Unassigned</span> },
  ];

  const statCards = [
    { title: 'Overdue', value: stats.overdue || 0, icon: FiAlertTriangle, color: 'bg-danger-100 text-danger-600 dark:bg-danger-900/30 dark:text-danger-400' },
    { title: 'Due Today', value: stats.dueToday || 0, icon: FiCalendar, color: 'bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400' },
    { title: 'Pending', value: stats.pending || 0, icon: FiClock, color: 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' },
    { title: 'Completed', value: stats.completed || 0, icon: FiCheckCircle, color: 'bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tasks</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage tasks, reminders, and follow-ups</p>
        </div>
        <div className="flex gap-2">
          {canCreate && <button className="btn btn-primary" onClick={() => openModal()}><FiPlus size={18} /> Add Task</button>}
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}><FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} /></button>
        </div>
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
              <input type="text" placeholder="Search tasks..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.status} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Statuses</option>
              {TASK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={filters.priority} onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Priorities</option>
              {TASK_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <select value={filters.type} onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Types</option>
              {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select value={filters.assignedTo} onChange={(e) => setFilters(prev => ({ ...prev, assignedTo: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Assignees</option>
              {users.map(u => <option key={u._id} value={u._id}>{u.firstName} {u.lastName}</option>)}
            </select>
          </div>
        </div>

        <div className="card-body p-0">
          {viewMode === 'list' ? (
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
              selectedRows={selectedTasks}
              onSelectionChange={setSelectedTasks}
              onRowClick={(task) => canUpdate && openModal(task)}
              emptyMessage="No tasks found"
              actions={canUpdate || canDelete ? (task) => (
                <div className="flex items-center gap-1">
                  {task.status !== 'completed' && (
                    <button className="p-1 text-gray-500 hover:text-success-600" onClick={(e) => { e.stopPropagation(); handleStatusChange(task, 'completed'); }} title="Complete"><FiCheckCircle size={16} /></button>
                  )}
                  {canUpdate && <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); openModal(task); }} title="Edit"><FiEdit size={16} /></button>}
                  {canDelete && <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(task._id); }} title="Delete"><FiTrash2 size={16} /></button>}
                </div>
              ) : null}
            />
          ) : (
            <div className="p-4">Kanban view coming soon</div>
          )}
        </div>

        <div className="card-footer border-t border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between">
          <div className="flex gap-2">
            <button className={classNames('btn btn-sm', viewMode === 'list' ? 'btn-primary' : 'btn-secondary')} onClick={() => setViewMode('list')}>List</button>
            <button className={classNames('btn btn-sm', viewMode === 'kanban' ? 'btn-primary' : 'btn-secondary')} onClick={() => setViewMode('kanban')}>Kanban</button>
            <button className={classNames('btn btn-sm', viewMode === 'calendar' ? 'btn-primary' : 'btn-secondary')} onClick={() => setViewMode('calendar')}>Calendar</button>
          </div>
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingTask ? 'Edit Task' : 'Create Task'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="form-label">Title *</label>
              <input type="text" className={classNames('input', formErrors.title && 'input-error')} value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} />
              {formErrors.title && <p className="text-danger-500 text-sm mt-1">{formErrors.title}</p>}
            </div>
            <div>
              <label className="form-label">Type</label>
              <select className="input" value={formData.type} onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}>
                {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Priority</label>
              <select className="input" value={formData.priority} onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}>
                {TASK_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Status</label>
              <select className="input" value={formData.status} onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}>
                {TASK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Due Date *</label>
              <input type="date" className={classNames('input', formErrors.dueDate && 'input-error')} value={formData.dueDate} onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))} />
              {formErrors.dueDate && <p className="text-danger-500 text-sm mt-1">{formErrors.dueDate}</p>}
            </div>
            <div>
              <label className="form-label">Due Time</label>
              <input type="time" className="input" value={formData.dueTime} onChange={(e) => setFormData(prev => ({ ...prev, dueTime: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Company</label>
              <select className="input" value={formData.companyId} onChange={(e) => setFormData(prev => ({ ...prev, companyId: e.target.value }))}>
                <option value="">None</option>
                {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Contact</label>
              <select className="input" value={formData.contactId} onChange={(e) => setFormData(prev => ({ ...prev, contactId: e.target.value }))}>
                <option value="">None</option>
                {contacts.map(c => <option key={c._id} value={c._id}>{c.firstName} {c.lastName}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Deal</label>
              <select className="input" value={formData.dealId} onChange={(e) => setFormData(prev => ({ ...prev, dealId: e.target.value }))}>
                <option value="">None</option>
                {deals.map(d => <option key={d._id} value={d._id}>{d.title}</option>)}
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
              <label className="form-label">Remind At</label>
              <input type="date" className="input" value={formData.remindAt} onChange={(e) => setFormData(prev => ({ ...prev, remindAt: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea className="input" rows={3} value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="checkbox" checked={formData.isRecurring} onChange={(e) => setFormData(prev => ({ ...prev, isRecurring: e.target.checked }))} />
              <span className="text-sm">Recurring Task</span>
            </label>
            {formData.isRecurring && (
              <div className="flex-1">
                <label className="form-label">Recurrence Rule (RRULE)</label>
                <input type="text" className="input" placeholder="e.g., FREQ=WEEKLY;BYDAY=MO,WE,FR" value={formData.recurrenceRule} onChange={(e) => setFormData(prev => ({ ...prev, recurrenceRule: e.target.value }))} />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Task'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Tasks;