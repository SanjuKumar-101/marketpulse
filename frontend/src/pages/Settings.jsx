import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiSave, FiRefreshCw, FiShield, FiBell, FiSliders, FiGlobe, FiDatabase, FiKey, FiUsers, FiCreditCard, FiTrash2, FiAlertTriangle, FiSettings, FiLink } from 'react-icons/fi';
import { classNames } from '../utils/formatters';
import { ROLES } from '../utils/constants';
import toast from 'react-hot-toast';

const tabs = [
  { id: 'general', label: 'General', icon: FiSettings },
  { id: 'appearance', label: 'Appearance', icon: FiSliders },
  { id: 'notifications', label: 'Notifications', icon: FiBell },
  { id: 'security', label: 'Security', icon: FiShield },
  { id: 'integrations', label: 'Integrations', icon: FiLink },
  { id: 'billing', label: 'Billing', icon: FiCreditCard },
  { id: 'danger', label: 'Danger Zone', icon: FiAlertTriangle },
];

export function Settings() {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    // General
    companyName: '', companyDomain: '', companyTimezone: 'UTC', companyLanguage: 'en',
    dateFormat: 'DD/MM/YYYY', timeFormat: '24h', currency: 'INR', defaultPageSize: 20,
    // Appearance
    theme: 'system', sidebarCollapsed: false, compactMode: false, animationsEnabled: true,
    // Notifications
    emailNotifications: true, pushNotifications: true, inAppNotifications: true,
    dealUpdates: true, taskReminders: true, campaignUpdates: true, weeklyDigest: true,
    // Security
    twoFactorEnabled: false, sessionTimeout: 30, passwordExpiry: 90, loginAlerts: true,
    // Integrations
    apiKey: '', webhookSecret: '', allowedOrigins: '', rateLimit: 1000,
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({ preferences: formData });
      toast.success('Settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset all settings to defaults?')) {
      setFormData({
        companyName: '', companyDomain: '', companyTimezone: 'UTC', companyLanguage: 'en',
        dateFormat: 'DD/MM/YYYY', timeFormat: '24h', currency: 'INR', defaultPageSize: 20,
        theme: 'system', sidebarCollapsed: false, compactMode: false, animationsEnabled: true,
        emailNotifications: true, pushNotifications: true, inAppNotifications: true,
        dealUpdates: true, taskReminders: true, campaignUpdates: true, weeklyDigest: true,
        twoFactorEnabled: false, sessionTimeout: 30, passwordExpiry: 90, loginAlerts: true,
        apiKey: '', webhookSecret: '', allowedOrigins: '', rateLimit: 1000,
      });
      toast.success('Settings reset to defaults');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
          <p className="text-gray-600 dark:text-gray-400">Configure your application preferences</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={handleReset}>Reset to Defaults</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : <> <FiSave size={18} /> Save Changes </>}
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        <aside className="w-48 flex-shrink-0">
          <nav className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-2" aria-label="Settings tabs">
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
          {activeTab === 'general' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">General Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Company Name</label>
                  <input type="text" className="input" value={formData.companyName} onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Company Domain</label>
                  <input type="text" className="input" value={formData.companyDomain} onChange={(e) => setFormData(prev => ({ ...prev, companyDomain: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Timezone</label>
                  <select className="input" value={formData.companyTimezone} onChange={(e) => setFormData(prev => ({ ...prev, companyTimezone: e.target.value }))}>
                    <option value="UTC">UTC</option>
                    <option value="Asia/Kolkata">IST (UTC+5:30)</option>
                    <option value="America/New_York">EST (UTC-5)</option>
                    <option value="Europe/London">GMT (UTC+0)</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Language</label>
                  <select className="input" value={formData.companyLanguage} onChange={(e) => setFormData(prev => ({ ...prev, companyLanguage: e.target.value }))}>
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Date Format</label>
                  <select className="input" value={formData.dateFormat} onChange={(e) => setFormData(prev => ({ ...prev, dateFormat: e.target.value }))}>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Time Format</label>
                  <select className="input" value={formData.timeFormat} onChange={(e) => setFormData(prev => ({ ...prev, timeFormat: e.target.value }))}>
                    <option value="24h">24 Hour</option>
                    <option value="12h">12 Hour</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Default Currency</label>
                  <select className="input" value={formData.currency} onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}>
                    <option value="INR">₹ INR</option>
                    <option value="USD">$ USD</option>
                    <option value="EUR">€ EUR</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Default Page Size</label>
                  <input type="number" className="input" min="10" max="100" value={formData.defaultPageSize} onChange={(e) => setFormData(prev => ({ ...prev, defaultPageSize: parseInt(e.target.value) || 20 }))} />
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
                </div>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.sidebarCollapsed} onChange={(e) => setFormData(prev => ({ ...prev, sidebarCollapsed: e.target.checked }))} />
                    <span>Collapse Sidebar by Default</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.compactMode} onChange={(e) => setFormData(prev => ({ ...prev, compactMode: e.target.checked }))} />
                    <span>Compact Mode</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.animationsEnabled} onChange={(e) => setFormData(prev => ({ ...prev, animationsEnabled: e.target.checked }))} />
                    <span>Enable Animations</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notification Preferences</h2>
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <h4 className="font-medium mb-3">Delivery Channels</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.emailNotifications} onChange={(e) => setFormData(prev => ({ ...prev, emailNotifications: e.target.checked }))} />
                      <span>Email</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.pushNotifications} onChange={(e) => setFormData(prev => ({ ...prev, pushNotifications: e.target.checked }))} />
                      <span>Push</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.inAppNotifications} onChange={(e) => setFormData(prev => ({ ...prev, inAppNotifications: e.target.checked }))} />
                      <span>In-App</span>
                    </label>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <h4 className="font-medium mb-3">Event Notifications</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.dealUpdates} onChange={(e) => setFormData(prev => ({ ...prev, dealUpdates: e.target.checked }))} />
                      <span>Deal Updates</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.taskReminders} onChange={(e) => setFormData(prev => ({ ...prev, taskReminders: e.target.checked }))} />
                      <span>Task Reminders</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.campaignUpdates} onChange={(e) => setFormData(prev => ({ ...prev, campaignUpdates: e.target.checked }))} />
                      <span>Campaign Updates</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox" checked={formData.weeklyDigest} onChange={(e) => setFormData(prev => ({ ...prev, weeklyDigest: e.target.checked }))} />
                      <span>Weekly Digest</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="card p-6 space-y-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Security Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.twoFactorEnabled} onChange={(e) => setFormData(prev => ({ ...prev, twoFactorEnabled: e.target.checked }))} />
                    <span>Enable Two-Factor Authentication</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="checkbox" checked={formData.loginAlerts} onChange={(e) => setFormData(prev => ({ ...prev, loginAlerts: e.target.checked }))} />
                    <span>Login Alerts</span>
                  </label>
                </div>
                <div>
                  <label className="form-label">Session Timeout (minutes)</label>
                  <input type="number" className="input" min="5" max="480" value={formData.sessionTimeout} onChange={(e) => setFormData(prev => ({ ...prev, sessionTimeout: parseInt(e.target.value) || 30 }))} />
                </div>
                <div>
                  <label className="form-label">Password Expiry (days)</label>
                  <input type="number" className="input" min="30" max="365" value={formData.passwordExpiry} onChange={(e) => setFormData(prev => ({ ...prev, passwordExpiry: parseInt(e.target.value) || 90 }))} />
                </div>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h4 className="font-medium mb-4">API Access</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">API Key</label>
                    <input type="text" className="input font-mono" value={formData.apiKey || '••••••••••••••••'} readOnly />
                  </div>
                  <div>
                    <label className="form-label">Webhook Secret</label>
                    <input type="password" className="input font-mono" value={formData.webhookSecret || '••••••••••••••••'} readOnly />
                  </div>
                  <div className="md:col-span-2">
                    <label className="form-label">Allowed Origins (CORS)</label>
                    <input type="text" className="input" value={formData.allowedOrigins} onChange={(e) => setFormData(prev => ({ ...prev, allowedOrigins: e.target.value }))} placeholder="https://example.com, https://app.example.com" />
                  </div>
                  <div>
                    <label className="form-label">Rate Limit (req/min)</label>
                    <input type="number" className="input" min="100" max="10000" value={formData.rateLimit} onChange={(e) => setFormData(prev => ({ ...prev, rateLimit: parseInt(e.target.value) || 1000 }))} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Integrations</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">Manage third-party integrations from the <a href="/integrations" className="text-primary-600 hover:underline">Integrations</a> page.</p>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Billing & Subscription</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">Manage your subscription from the billing portal.</p>
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Current Plan</p>
                      <p className="text-sm text-gray-500">Professional - ₹45,000/month</p>
                    </div>
                    <button className="btn btn-primary">Manage Subscription</button>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <p className="font-medium mb-2">Payment Method</p>
                  <p className="text-sm text-gray-500">Visa ending in 4242</p>
                  <button className="btn btn-secondary btn-sm mt-2">Update Payment Method</button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'danger' && (
            <div className="card p-6 border border-danger-200 dark:border-danger-800">
              <h2 className="text-lg font-semibold text-danger-600 dark:text-danger-400 flex items-center gap-2">
                <FiAlertTriangle size={20} /> Danger Zone
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Irreversible actions. Proceed with caution.</p>
              <div className="space-y-4">
                <div className="p-4 bg-danger-50 dark:bg-danger-900/20 rounded-lg border border-danger-200 dark:border-danger-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-danger-600 dark:text-danger-400">Export All Data</h4>
                      <p className="text-sm text-gray-500">Download a complete backup of your data</p>
                    </div>
                    <button className="btn btn-secondary">Export Data</button>
                  </div>
                </div>
                <div className="p-4 bg-danger-50 dark:bg-danger-900/20 rounded-lg border border-danger-200 dark:border-danger-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-danger-600 dark:text-danger-400">Delete Account</h4>
                      <p className="text-sm text-gray-500">Permanently delete your account and all data</p>
                    </div>
                    <button className="btn btn-danger">Delete Account</button>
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

export default Settings;