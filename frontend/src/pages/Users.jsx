import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiUsers,
  FiUser, FiUserPlus, FiUserMinus, FiUserCheck, FiUserX, FiShield,
  FiEdit, FiTrash2, FiEye, FiMail, FiLock, FiUnlock, FiKey,
  FiActivity, FiClock, FiCalendar
} from 'react-icons/fi';
import { formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { ROLES, ROLE_LABELS, ROLE_PERMISSIONS } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'sales_rep',
  phone: '',
  avatar: '',
  isActive: true,
  preferences: {
    theme: 'system', language: 'en', timezone: 'UTC',
    emailNotifications: true, pushNotifications: true, inAppNotifications: true,
    digestFrequency: 'daily', compactMode: false,
  },
};

export function Users() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', role: '', isActive: '' });
  const [sorting, setSorting] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPasswordFor, setChangingPasswordFor] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await usersApi.getAll(params);
      setData(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = 'Invalid email format';
    if (!editingUser && !formData.password) errors.password = 'Password is required for new users';
    if (formData.password && formData.password.length < 8) errors.password = 'Password must be at least 8 characters';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      const payload = { ...formData };
      if (!editingUser || payload.password) {
        // Password only sent for new users or when changed
      } else {
        delete payload.password;
      }
      if (editingUser) {
        await usersApi.update(editingUser._id, payload);
        toast.success('User updated');
      } else {
        await usersApi.create(payload);
        toast.success('User created');
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await usersApi.delete(id);
      toast.success('User deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete user');
    }
  };

  const handleToggleActive = async (targetUser) => {
    try {
      await usersApi.update(targetUser._id, { isActive: !targetUser.isActive });
      toast.success(`User ${targetUser.isActive ? 'deactivated' : 'activated'}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update user status');
    }
  };

  const handleRoleChange = async (targetUser, newRole) => {
    try {
      await usersApi.updateRole(targetUser._id, newRole);
      toast.success(`Role changed to ${ROLE_LABELS[newRole]}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update role');
    }
  };

  const openPasswordModal = (targetUser) => {
    setChangingPasswordFor(targetUser);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setShowPasswordModal(true);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords do not match'); return;
    }
    if (passwordData.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters'); return;
    }
    try {
      await usersApi.changePassword(changingPasswordFor._id, passwordData.newPassword);
      toast.success('Password changed');
      setShowPasswordModal(false);
    } catch (error) {
      toast.error('Failed to change password');
    }
  };

  const openModal = (targetUser = null) => {
    if (targetUser) {
      setEditingUser(targetUser);
      setFormData({
        firstName: targetUser.firstName, lastName: targetUser.lastName,
        email: targetUser.email, password: '', role: targetUser.role,
        phone: targetUser.phone || '', avatar: targetUser.avatar || '',
        isActive: targetUser.isActive, preferences: targetUser.preferences || initialFormData.preferences,
      });
    } else {
      setEditingUser(null);
      setFormData(initialFormData);
    }
    setShowModal(true);
  };

  const canCreate = hasPermission('users:create');
  const canUpdate = hasPermission('users:update');
  const canDelete = hasPermission('users:delete');
  const canManageRoles = hasPermission('users:manage_roles');

  const columns = [
    { key: 'name', label: 'User', width: '200px', render: (val, row) => (
      <div className="flex items-center gap-3">
        <div className="avatar avatar-sm">{getInitials(row.firstName, row.lastName)}</div>
        <div>
          <p className={classNames('font-medium', !row.isActive && 'text-gray-400 line-through')}>{row.firstName} {row.lastName}</p>
          <p className="text-xs text-gray-500">{row.email}</p>
        </div>
      </div>
    )},
    { key: 'role', label: 'Role', width: '150px', render: (val) => (
      <span className={`badge badge-${['admin', 'sales_manager', 'marketing_manager'].includes(val) ? 'primary' : val === 'sales_rep' ? 'success' : val === 'marketing_analyst' ? 'warning' : 'secondary'}`}>
        {ROLE_LABELS[val] || val}
      </span>
    )},
    { key: 'isActive', label: 'Status', width: '100px', render: (val) => (
      <span className={classNames('flex items-center gap-1', val ? 'text-success-600' : 'text-danger-600')}>
        {val ? <FiUserCheck size={14} /> : <FiUserX size={14} />}
        {val ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'lastLoginAt', label: 'Last Login', width: '150px', type: 'relative' },
    { key: 'createdAt', label: 'Created', width: '140px', type: 'relative' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Users</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage team members and access</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FiUserPlus size={18} /> Add User
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Search users..." value={filters.search} onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} className="input pl-10" />
            </div>
            <select value={filters.role} onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Roles</option>
              {Object.entries(ROLES).map(([k, v]) => <option key={k} value={v}>{ROLE_LABELS[v]}</option>)}
            </select>
            <select value={filters.isActive} onChange={(e) => setFilters(prev => ({ ...prev, isActive: e.target.value, page: 1 }))} className="input w-auto">
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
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
            selectedRows={selectedUsers}
            onSelectionChange={setSelectedUsers}
            onRowClick={(targetUser) => canUpdate && openModal(targetUser)}
            emptyMessage="No users found"
            actions={canUpdate || canDelete ? (targetUser) => (
              <div className="flex items-center gap-1">
                {canManageRoles && targetUser._id !== user._id && (
                  <select className="input input-sm py-1 px-2 text-xs" value={targetUser.role} onChange={(e) => { e.stopPropagation(); handleRoleChange(targetUser, e.target.value); }}>
                    {Object.entries(ROLES).map(([k, v]) => <option key={k} value={v}>{ROLE_LABELS[v]}</option>)}
                  </select>
                )}
                {targetUser._id !== user._id && (
                  <button className="p-1 text-gray-500 hover:text-success-600" onClick={(e) => { e.stopPropagation(); handleToggleActive(targetUser); }} title={targetUser.isActive ? 'Deactivate' : 'Activate'}>
                    {targetUser.isActive ? <FiUserCheck size={16} /> : <FiUserX size={16} />}
                  </button>
                )}
                {canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-primary-600" onClick={(e) => { e.stopPropagation(); openModal(targetUser); }} title="Edit"><FiEdit size={16} /></button>
                )}
                {canUpdate && (
                  <button className="p-1 text-gray-500 hover:text-secondary-600" onClick={(e) => { e.stopPropagation(); openPasswordModal(targetUser); }} title="Reset Password"><FiKey size={16} /></button>
                )}
                {canDelete && targetUser._id !== user._id && (
                  <button className="p-1 text-gray-500 hover:text-danger-600" onClick={(e) => { e.stopPropagation(); handleDelete(targetUser._id); }} title="Delete"><FiTrash2 size={16} /></button>
                )}
              </div>
            ) : null}
          />
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingUser ? 'Edit User' : 'Add User'} size="lg">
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
              <label className="form-label">{editingUser ? 'New Password' : 'Password'} *</label>
              <input type="password" className={classNames('input', formErrors.password && 'input-error')} value={formData.password} onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))} />
              {formErrors.password && <p className="text-danger-500 text-sm mt-1">{formErrors.password}</p>}
              {editingUser && <p className="text-xs text-gray-500 mt-1">Leave blank to keep current password</p>}
            </div>
            <div>
              <label className="form-label">Role *</label>
              <select className="input" value={formData.role} onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={v}>{ROLE_LABELS[v]}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input type="tel" className="input" value={formData.phone} onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isActive" className="checkbox" checked={formData.isActive} onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))} />
              <label htmlFor="isActive" className="text-sm">Active</label>
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Preferences</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="form-label">Theme</label>
                <select className="input" value={formData.preferences.theme} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, theme: e.target.value } }))}>
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div>
                <label className="form-label">Language</label>
                <select className="input" value={formData.preferences.language} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, language: e.target.value } }))}>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
              <div>
                <label className="form-label">Timezone</label>
                <select className="input" value={formData.preferences.timezone} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, timezone: e.target.value } }))}>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Kolkata">IST (UTC+5:30)</option>
                  <option value="America/New_York">EST (UTC-5)</option>
                  <option value="Europe/London">GMT (UTC+0)</option>
                </select>
              </div>
              <div className="md:col-span-3 space-y-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="checkbox" checked={formData.preferences.emailNotifications} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, emailNotifications: e.target.checked } }))} />
                  <span>Email Notifications</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="checkbox" checked={formData.preferences.pushNotifications} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, pushNotifications: e.target.checked } }))} />
                  <span>Push Notifications</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="checkbox" checked={formData.preferences.inAppNotifications} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, inAppNotifications: e.target.checked } }))} />
                  <span>In-App Notifications</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="checkbox" checked={formData.preferences.compactMode} onChange={(e) => setFormData(prev => ({ ...prev, preferences: { ...prev.preferences, compactMode: e.target.checked } }))} />
                  <span>Compact Mode</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save User'}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)} title="Change Password" size="md">
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {changingPasswordFor && (
            <p className="text-sm text-gray-600 dark:text-gray-400">Changing password for <strong>{changingPasswordFor.firstName} {changingPasswordFor.lastName}</strong></p>
          )}
          <div>
            <label className="form-label">New Password *</label>
            <input type="password" className="input" value={passwordData.newPassword} onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))} required minLength={8} />
          </div>
          <div>
            <label className="form-label">Confirm Password *</label>
            <input type="password" className="input" value={passwordData.confirmPassword} onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))} required />
          </div>
          <div className="flex justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setShowPasswordModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Change Password</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Users;