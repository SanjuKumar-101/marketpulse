import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiMail, FiLock, FiKey, FiBell, FiSliders, FiGlobe, FiSave, FiCamera, FiX, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { classNames } from '../utils/formatters';
import toast from 'react-hot-toast';

const tabs = [
  { id: 'profile', label: 'Profile', icon: FiUser },
  { id: 'account', label: 'Account', icon: FiLock },
  { id: 'notifications', label: 'Notifications', icon: FiBell },
  { id: 'appearance', label: 'Appearance', icon: FiSliders },
];

export function Profile() {
  const { user, updateProfile, changePassword } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    timezone: user?.preferences?.timezone || 'UTC',
    language: user?.preferences?.language || 'en',
    theme: user?.preferences?.theme || 'system',
    emailNotifications: user?.preferences?.emailNotifications ?? true,
    pushNotifications: user?.preferences?.pushNotifications ?? true,
    inAppNotifications: user?.preferences?.inAppNotifications ?? true,
    dealUpdates: true,
    taskReminders: true,
    campaignUpdates: true,
    weeklyDigest: true,
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        bio: formData.bio,
        avatar: avatarPreview,
        preferences: {
          timezone: formData.timezone,
          language: formData.language,
          theme: formData.theme,
          emailNotifications: formData.emailNotifications,
          pushNotifications: formData.pushNotifications,
          inAppNotifications: formData.inAppNotifications,
        },
      });
      toast.success('Profile updated');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordErrors({});
    const errors = {};
    if (!passwordData.currentPassword) errors.currentPassword = 'Current password is required';
    if (!passwordData.newPassword) errors.newPassword = 'New password is required';
    else if (passwordData.newPassword.length < 8) errors.newPassword = 'Password must be at least 8 characters';
    if (passwordData.newPassword !== passwordData.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    if (Object.keys(errors).length > 0) { setPasswordErrors(errors); return; }

    try {
      await changePassword(passwordData.currentPassword, passwordData.newPassword);
      toast.success('Password changed');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be less than 2MB'); return; }
    const reader = new FileReader();
    reader.onload = (event) => setAvatarPreview(event.target.result);
    reader.readAsDataURL(file);
  };

  const removeAvatar = () => {
    setAvatarPreview('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your personal settings</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : <> <FiSave size={18} /> Save Changes </>}
        </button>
      </div>

      <div className="flex gap-6">
        <aside className="w-48 flex-shrink-0">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 text-center sticky top-24">
            <div className="relative inline-block mb-4">
              <div className="avatar avatar-xl mx-auto">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </span>
                )}
              </div>
              <label className="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700 transition-colors">
                <FiCamera size={16} />
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="sr-only" />
              </label>
              {avatarPreview && (
                <button
                  onClick={removeAvatar}
                  className="absolute bottom-0 left-0 bg-danger-600 text-white p-2 rounded-full cursor-pointer hover:bg-danger-700 transition-colors"
                >
                  <FiX size={14} />
                </button>
              )}
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {formData.firstName} {formData.lastName}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{formData.email}</p>
            <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full ${
              user?.role === 'admin' ? 'bg-primary-100 text-primary-700' :
              user?.role === 'sales_manager' || user?.role === 'marketing_manager' ? 'bg-success-100 text-success-700' :
              user?.role === 'sales_rep' ? 'bg-warning-100 text-warning-700' :
              'bg-gray-100 text-gray-700'
            }`}>
              {user?.role?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </span>
          </div>

          <nav className="mt-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-2" aria-label="Profile tabs">
            <ul className="space-y-1">
              {tabs.map(tab => (
                <li key={tab.id}>
                  <button
                    onClick={() => setActiveTab(tab.id)}
                    className={classNames(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      activeTab === tab.id
                        ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700'
                    )}
                  >
                    <tab.icon size={18} className="flex-shrink-0" />
                    {tab.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="flex-1 min-w-0">
          {activeTab === 'profile' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">First Name</label>
                  <input type="text" className="input" value={formData.firstName} onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Last Name</label>
                  <input type="text" className="input" value={formData.lastName} onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Email</label>
                  <input type="email" className="input" value={formData.email} readOnly />
                  <p className="text-xs text-gray-500 mt-1">Email cannot be changed here. Contact admin.</p>
                </div>
                <div>
                  <label className="form-label">Phone</label>
                  <input type="tel" className="input" value={formData.phone} onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))} />
                </div>
                <div className="md:col-span-2">
                  <label className="form-label">Bio</label>
                  <textarea className="input" rows={4} value={formData.bio} onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))} placeholder="Tell us about yourself..." />
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4">Preferences</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="form-label">Timezone</label>
                    <select className="input" value={formData.timezone} onChange={(e) => setFormData(prev => ({ ...prev, timezone: e.target.value }))}>
                      <option value="UTC">UTC</option>
                      <option value="Asia/Kolkata">IST (UTC+5:30)</option>
                      <option value="America/New_York">EST (UTC-5)</option>
                      <option value="Europe/London">GMT (UTC+0)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Language</label>
                    <select className="input" value={formData.language} onChange={(e) => setFormData(prev => ({ ...prev, language: e.target.value }))}>
                      <option value="en">English</option>
                      <option value="hi">Hindi</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Theme</label>
                    <select className="input" value={formData.theme} onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}>
                      <option value="system">System</option>
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Change Password</h2>
              <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                <div>
                  <label className="form-label">Current Password</label>
                  <input type="password" className={classNames('input', passwordErrors.currentPassword && 'input-error')} value={passwordData.currentPassword} onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))} />
                  {passwordErrors.currentPassword && <p className="text-danger-500 text-sm mt-1">{passwordErrors.currentPassword}</p>}
                </div>
                <div>
                  <label className="form-label">New Password</label>
                  <input type="password" className={classNames('input', passwordErrors.newPassword && 'input-error')} value={passwordData.newPassword} onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))} minLength={8} />
                  {passwordErrors.newPassword && <p className="text-danger-500 text-sm mt-1">{passwordErrors.newPassword}</p>}
                  <p className="text-xs text-gray-500 mt-1">Must be at least 8 characters</p>
                </div>
                <div>
                  <label className="form-label">Confirm New Password</label>
                  <input type="password" className={classNames('input', passwordErrors.confirmPassword && 'input-error')} value={passwordData.confirmPassword} onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))} />
                  {passwordErrors.confirmPassword && <p className="text-danger-500 text-sm mt-1">{passwordErrors.confirmPassword}</p>}
                </div>
                <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button type="submit" className="btn btn-primary">Change Password</button>
                </div>
              </form>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4">Active Sessions</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400 rounded-lg">
                        <FiGlobe size={18} />
                      </div>
                      <div>
                        <p className="font-medium">Current Session</p>
                        <p className="text-sm text-gray-500">Chrome on Windows • Active now</p>
                      </div>
                    </div>
                    <span className="badge badge-success">Current</span>
                  </div>
                  <p className="text-sm text-gray-500">No other active sessions</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notification Preferences</h2>
              <div className="space-y-6">
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <h4 className="font-medium mb-4 flex items-center gap-2"><FiMail size={18} /> Email Notifications</h4>
                  <div className="space-y-3">
                    <label className="flex items-center justify-between">
                      <span>All notifications via email</span>
                      <input type="checkbox" className="checkbox" checked={formData.emailNotifications} onChange={(e) => setFormData(prev => ({ ...prev, emailNotifications: e.target.checked }))} />
                    </label>
                    <label className="flex items-center justify-between">
                      <span>Deal updates</span>
                      <input type="checkbox" className="checkbox" checked={formData.dealUpdates} onChange={(e) => setFormData(prev => ({ ...prev, dealUpdates: e.target.checked }))} />
                    </label>
                    <label className="flex items-center justify-between">
                      <span>Task reminders</span>
                      <input type="checkbox" className="checkbox" checked={formData.taskReminders} onChange={(e) => setFormData(prev => ({ ...prev, taskReminders: e.target.checked }))} />
                    </label>
                    <label className="flex items-center justify-between">
                      <span>Campaign updates</span>
                      <input type="checkbox" className="checkbox" checked={formData.campaignUpdates} onChange={(e) => setFormData(prev => ({ ...prev, campaignUpdates: e.target.checked }))} />
                    </label>
                    <label className="flex items-center justify-between">
                      <span>Weekly digest</span>
                      <input type="checkbox" className="checkbox" checked={formData.weeklyDigest} onChange={(e) => setFormData(prev => ({ ...prev, weeklyDigest: e.target.checked }))} />
                    </label>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <h4 className="font-medium mb-4 flex items-center gap-2"><FiBell size={18} /> In-App Notifications</h4>
                  <div className="space-y-3">
                    <label className="flex items-center justify-between">
                      <span>Enable in-app notifications</span>
                      <input type="checkbox" className="checkbox" checked={formData.inAppNotifications} onChange={(e) => setFormData(prev => ({ ...prev, inAppNotifications: e.target.checked }))} />
                    </label>
                    <label className="flex items-center justify-between">
                      <span>Push notifications (browser)</span>
                      <input type="checkbox" className="checkbox" checked={formData.pushNotifications} onChange={(e) => setFormData(prev => ({ ...prev, pushNotifications: e.target.checked }))} />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Appearance</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Theme</label>
                  <select className="input" value={formData.theme} onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}>
                    <option value="system">System Default</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Changes apply immediately</p>
                </div>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.emailNotifications} onChange={(e) => setFormData(prev => ({ ...prev, emailNotifications: e.target.checked }))} />
                    <span>Compact Mode</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.pushNotifications} onChange={(e) => setFormData(prev => ({ ...prev, pushNotifications: e.target.checked }))} />
                    <span>Show Animations</span>
                  </label>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4">Preview</h3>
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="avatar avatar-md">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
                    <div>
                      <p className="font-medium">Sample Card</p>
                      <p className="text-sm text-gray-500">This is how cards will look with your theme settings</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profile;