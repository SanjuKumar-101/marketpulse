import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { contactsApi, companiesApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiUser,
  FiMail, FiPhone, FiMapPin, FiTag, FiDollarSign, FiActivity,
  FiEye, FiEdit, FiTrash2, FiUserCheck, FiUserX, FiMoreVertical,
  FiStar, FiAward, FiTarget, FiTrendingUp
} from 'react-icons/fi';
import { formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { LEAD_STATUSES, LEAD_SOURCES, ROLES } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  title: '',
  companyId: '',
  leadStatus: 'new',
  leadSource: 'website',
  leadScore: 0,
  linkedinUrl: '',
  twitterUrl: '',
  address: '',
  city: '',
  state: '',
  country: '',
  postalCode: '',
  notes: '',
  tags: [],
  isPrimary: false,
  isDecisionMaker: false,
};

const columns = [
  { key: 'name', label: 'Contact', width: '220px', render: (val, row) => (
    <div className="flex items-center gap-3">
      <div className="avatar avatar-sm bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
        {getInitials(row.firstName, row.lastName)}
      </div>
      <div>
        <p className="font-medium">{row.firstName} {row.lastName}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{row.title || 'No title'}</p>
      </div>
    </div>
  )},
  { key: 'email', label: 'Email', width: '200px', render: (val) => val ? <a href={`mailto:${val}`} className="text-primary-600 hover:underline">{val}</a> : '-' },
  { key: 'phone', label: 'Phone', width: '150px', render: (val) => val ? <a href={`tel:${val}`} className="text-gray-600 dark:text-gray-400">{val}</a> : '-' },
  { key: 'company', label: 'Company', width: '180px', render: (val) => val ? <span className="font-medium">{val.name}</span> : '-' },
  { key: 'leadStatus', label: 'Status', width: '130px', type: 'badge', badgeVariant: 'custom', badgeOptions: LEAD_STATUSES.map(s => ({ value: s.value, label: s.label, color: s.color })) },
  { key: 'leadScore', label: 'Score', width: '80px', render: (val) => (
    <div className="flex items-center gap-2">
      <span className={`font-mono font-semibold ${val >= 70 ? 'text-success-600' : val >= 40 ? 'text-warning-600' : 'text-danger-600'}`}>{val}</span>
      <FiStar className="text-yellow-500" size={14} />
    </div>
  )},
  { key: 'isDecisionMaker', label: 'Decision Maker', width: '120px', render: (val) => val ? <FiUserCheck className="text-success-500" size={18} /> : <FiUserX className="text-gray-400" size={18} /> },
  { key: 'lastActivityAt', label: 'Last Activity', width: '140px', type: 'relative' },
];

export function Contacts() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', leadStatus: '', companyId: '', leadSource: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        sortBy: sorting.sortBy,
        sortOrder: sorting.sortOrder,
        ...filters,
      };
      const response = await contactsApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchCompanies = useCallback(async () => {
    try {
      const response = await companiesApi.getAll({ limit: 1000, isActive: true });
      setCompanies(response.data);
    } catch (error) {
      console.error('Failed to load companies');
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetchCompanies(); }, [fetchCompanies]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = 'Invalid email format';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      if (editingContact) {
        await contactsApi.update(editingContact._id, formData);
        toast.success('Contact updated');
      } else {
        await contactsApi.create(formData);
        toast.success('Contact created');
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save contact');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await contactsApi.delete(id);
      toast.success('Contact deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete contact');
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedContacts.length === 0) return;
    try {
      await contactsApi.bulkUpdate({ ids: selectedContacts, action });
      toast.success(`${action} applied to ${selectedContacts.length} contacts`);
      setSelectedContacts([]);
      fetchData();
    } catch (error) {
      toast.error('Bulk action failed');
    }
  };

  const openModal = (contact = null) => {
    if (contact) {
      setEditingContact(contact);
      setFormData({
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone || '',
        title: contact.title || '',
        companyId: contact.company?._id || '',
        leadStatus: contact.leadStatus,
        leadSource: contact.leadSource,
        leadScore: contact.leadScore || 0,
        linkedinUrl: contact.linkedinUrl || '',
        twitterUrl: contact.twitterUrl || '',
        address: contact.address || '',
        city: contact.city || '',
        state: contact.state || '',
        country: contact.country || '',
        postalCode: contact.postalCode || '',
        notes: contact.notes || '',
        tags: contact.tags || [],
        isPrimary: contact.isPrimary,
        isDecisionMaker: contact.isDecisionMaker,
      });
    } else {
      setEditingContact(null);
      setFormData(initialFormData);
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('contacts:create');
  const canUpdate = hasPermission('contacts:update');
  const canDelete = hasPermission('contacts:delete');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Contacts</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage leads and decision makers</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FiPlus size={18} /> Add Contact
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search contacts..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
                className="input pl-10"
              />
            </div>
            <select value={filters.leadStatus} onChange={(e) => setFilters(prev => ({ ...prev, leadStatus: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Statuses</option>
              {LEAD_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={filters.companyId} onChange={(e) => setFilters(prev => ({ ...prev, companyId: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Companies</option>
              {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select value={filters.leadSource} onChange={(e) => setFilters(prev => ({ ...prev, leadSource: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Sources</option>
              {LEAD_SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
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
            selectedRows={selectedContacts}
            onSelectionChange={setSelectedContacts}
            onRowClick={(contact) => canUpdate && openModal(contact)}
            emptyMessage="No contacts found"
            actions={canUpdate || canDelete ? (contact) => (
              <div className="flex items-center gap-2">
                {canUpdate && <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); openModal(contact); }} title="Edit"><FiEdit size={16} /></button>}
                {canDelete && <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(contact._id); }} title="Delete"><FiTrash2 size={16} /></button>}
              </div>
            ) : null}
          />
        </div>

        {selectedContacts.length > 0 && canUpdate && (
          <div className="card-footer border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
            <span className="text-sm text-gray-600 dark:text-gray-400 mr-4">{selectedContacts.length} selected</span>
            <select className="input w-auto" onChange={(e) => { handleBulkAction(e.target.value); e.target.value = ''; }}>
              <option value="">Bulk Action</option>
              <option value="updateStatus">Update Status</option>
              <option value="updateSource">Update Source</option>
              <option value="assignOwner">Assign Owner</option>
              <option value="delete">Delete</option>
            </select>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingContact ? 'Edit Contact' : 'Add Contact'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">First Name *</label>
              <input type="text" className={classNames('input', formErrors.firstName && 'input-error')} value={formData.firstName} onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))} />
              {formErrors.firstName && <p className="text-danger-500 text-sm mt-1">{formErrors.firstName}</p>}
            </div>
            <div>
              <label className="form-label">Last Name *</label>
              <input type="text" className={classNames('input', formErrors.lastName && 'input-error')} value={formData.lastName} onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))} />
              {formErrors.lastName && <p className="text-danger-500 text-sm mt-1">{formErrors.lastName}</p>}
            </div>
            <div>
              <label className="form-label">Email *</label>
              <input type="email" className={classNames('input', formErrors.email && 'input-error')} value={formData.email} onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))} />
              {formErrors.email && <p className="text-danger-500 text-sm mt-1">{formErrors.email}</p>}
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input type="tel" className="input" value={formData.phone} onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Title</label>
              <input type="text" className="input" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Company</label>
              <select className="input" value={formData.companyId} onChange={(e) => setFormData(prev => ({ ...prev, companyId: e.target.value }))}>
                <option value="">Select Company</option>
                {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Lead Status</label>
              <select className="input" value={formData.leadStatus} onChange={(e) => setFormData(prev => ({ ...prev, leadStatus: e.target.value }))}>
                {LEAD_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Lead Source</label>
              <select className="input" value={formData.leadSource} onChange={(e) => setFormData(prev => ({ ...prev, leadSource: e.target.value }))}>
                {LEAD_SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Lead Score</label>
              <input type="number" className="input" min="0" max="100" value={formData.leadScore} onChange={(e) => setFormData(prev => ({ ...prev, leadScore: parseInt(e.target.value) || 0 }))} />
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Social & Web</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">LinkedIn URL</label>
                <input type="url" className="input" value={formData.linkedinUrl} onChange={(e) => setFormData(prev => ({ ...prev, linkedinUrl: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Twitter URL</label>
                <input type="url" className="input" value={formData.twitterUrl} onChange={(e) => setFormData(prev => ({ ...prev, twitterUrl: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Address</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="form-label">Street Address</label>
                <input type="text" className="input" value={formData.address} onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">City</label>
                <input type="text" className="input" value={formData.city} onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">State</label>
                <input type="text" className="input" value={formData.state} onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Country</label>
                <input type="text" className="input" value={formData.country} onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Postal Code</label>
                <input type="text" className="input" value={formData.postalCode} onChange={(e) => setFormData(prev => ({ ...prev, postalCode: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Notes & Tags</h3>
            <div className="space-y-4">
              <div>
                <label className="form-label">Notes</label>
                <textarea className="input" rows={3} value={formData.notes} onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Tags (comma separated)</label>
                <input type="text" className="input" value={formData.tags.join(', ')} onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))} />
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData.isPrimary} onChange={(e) => setFormData(prev => ({ ...prev, isPrimary: e.target.checked }))} className="checkbox" />
                  <span className="text-sm">Primary Contact</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData.isDecisionMaker} onChange={(e) => setFormData(prev => ({ ...prev, isDecisionMaker: e.target.checked }))} className="checkbox" />
                  <span className="text-sm">Decision Maker</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Contact'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Contacts;