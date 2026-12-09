import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { companiesApi, intentScoresApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiTrendingUp,
  FiHome, FiMapPin, FiPhone, FiMail, FiGlobe, FiTag, FiDollarSign,
  FiUsers, FiActivity, FiEye, FiEdit, FiTrash2
} from 'react-icons/fi';
import { formatCurrency, formatNumber, formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { ACCOUNT_TIERS, INDUSTRIES, COMPANY_SIZES, ANNUAL_REVENUES } from '../utils/constants';
import toast from 'react-hot-toast';

const initialFormData = {
  name: '',
  domain: '',
  industry: '',
  companySize: '',
  annualRevenue: '',
  phone: '',
  website: '',
  linkedinUrl: '',
  description: '',
  tags: '',
  headquarters: { city: '', state: '', country: 'India', postalCode: '' },
};

export function Companies() {
  const { hasRole } = useAuth();
  const [data, setData] = useState({ companies: [], pagination: {} });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    search: '',
    industry: '',
    accountTier: '',
    companySize: '',
  });
  const [showModal, setShowModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [detailTabs, setDetailTabs] = useState('overview');

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await companiesApi.getAll(filters);
      setData(response.data);
    } catch (error) {
      toast.error('Failed to load companies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        headquarters: formData.headquarters,
      };
      if (editingCompany) {
        await companiesApi.update(editingCompany._id, payload);
        toast.success('Company updated');
      } else {
        await companiesApi.create(payload);
        toast.success('Company created');
      }
      setShowModal(false);
      setEditingCompany(null);
      setFormData(initialFormData);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save company');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (company) => {
    setEditingCompany(company);
    setFormData({
      ...initialFormData,
      name: company.name,
      domain: company.domain,
      industry: company.industry,
      companySize: company.companySize,
      annualRevenue: company.annualRevenue,
      phone: company.phone,
      website: company.website,
      linkedinUrl: company.linkedinUrl,
      description: company.description,
      tags: company.tags?.join(', ') || '',
      headquarters: company.headquarters || initialFormData.headquarters,
    });
    setShowModal(true);
  };

  const handleDelete = async (company) => {
    if (window.confirm(`Delete ${company.name}?`)) {
      try {
        await companiesApi.delete(company._id);
        toast.success('Company deleted');
        fetchData();
      } catch (error) {
        toast.error('Failed to delete company');
      }
    }
  };

  const handleViewDetail = async (company) => {
    try {
      const [companyRes, intentRes] = await Promise.all([
        companiesApi.getById(company._id),
        intentScoresApi.getByCompany(company._id),
      ]);
      setSelectedCompany({ ...companyRes.data.data.company, intentScore: intentRes.data.data.intentScore });
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Failed to load company details');
    }
  };

  const handleRecalculateScore = async (companyId) => {
    try {
      await companiesApi.recalculateScore(companyId);
      toast.success('Intent score recalculated');
      fetchData();
      if (selectedCompany?._id === companyId) {
        handleViewDetail({ _id: companyId });
      }
    } catch (error) {
      toast.error('Failed to recalculate score');
    }
  };

  const columns = [
    { key: 'name', label: 'Company', width: '250px', render: (val, row) => (
      <div className="flex items-center gap-3">
        <div className="avatar avatar-sm bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
          <FiHome size={16} />
        </div>
        <div>
          <p className="font-medium">{val}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{row.domain || 'No domain'}</p>
        </div>
      </div>
    )},
    { key: 'industry', label: 'Industry', width: '150px', render: (val) => (
      <span className="text-sm">{INDUSTRIES.find(i => i.value === val)?.label || val}</span>
    )},
    { key: 'companySize', label: 'Size', width: '100px', type: 'badge', badgeVariant: 'custom', badgeOptions: COMPANY_SIZES.map(s => ({ value: s.value, label: s.value })) },
    { key: 'accountTier', label: 'Tier', width: '120px', type: 'badge', badgeVariant: 'accountTier' },
    { key: 'intentScore.current', label: 'Intent', width: '100px', render: (val, row) => {
      const grade = INTENT_GRADES.find(g => val >= g.min);
      const trend = row.intentScore?.trend;
      return (
        <div className="flex items-center gap-2">
          <span className={`badge ${grade?.color === 'success' ? 'badge-success' : grade?.color === 'primary' ? 'badge-primary' : grade?.color === 'warning' ? 'badge-warning' : 'badge-danger'}`}>
            {val}
          </span>
          {trend === 'rising' && <FiTrendingUp className="text-success-500" size={14} />}
          {trend === 'declining' && <FiTrendingUp className="text-danger-500 rotate-180" size={14} />}
        </div>
      );
    }},
    { key: 'owner', label: 'Owner', width: '150px', render: (val) => val ? `${val.firstName} ${val.lastName}` : '-' },
    { key: 'actions', label: 'Actions', width: '120px', type: 'actions', actions: [
      { label: 'View', icon: <FiEye size={16} />, onClick: handleViewDetail },
      { label: 'Edit', icon: <FiEdit size={16} />, onClick: handleEdit },
      { label: 'Delete', icon: <FiTrash2 size={16} />, variant: 'danger', onClick: handleDelete },
    ]},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Companies</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage target accounts and track engagement</p>
        </div>
        {hasRole(['admin', 'sales_manager', 'marketing_manager', 'sales_rep']) && (
          <button onClick={() => { setEditingCompany(null); setFormData(initialFormData); setShowModal(true); }} className="btn btn-primary">
            <FiPlus size={18} /> Add Company
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search companies..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
                className="input pl-10"
              />
            </div>
            <select
              value={filters.industry}
              onChange={(e) => setFilters(prev => ({ ...prev, industry: e.target.value, page: 1 }))}
              className="input w-auto"
            >
              <option value="">All Industries</option>
              {INDUSTRIES.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
            </select>
            <select
              value={filters.accountTier}
              onChange={(e) => setFilters(prev => ({ ...prev, accountTier: e.target.value, page: 1 }))}
              className="input w-auto"
            >
              <option value="">All Tiers</option>
              {ACCOUNT_TIERS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select
              value={filters.companySize}
              onChange={(e) => setFilters(prev => ({ ...prev, companySize: e.target.value, page: 1 }))}
              className="input w-auto"
            >
              <option value="">All Sizes</option>
              {COMPANY_SIZES.map(s => <option key={s.value} value={s.value}>{s.value}</option>)}
            </select>
          </div>
        </div>
        <div className="p-0">
          <DataTable
            data={data.companies}
            columns={columns}
            loading={loading}
            pagination={data.pagination}
            onPageChange={(page) => setFilters(prev => ({ ...prev, page }))}
          />
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditingCompany(null); setFormData(initialFormData); }} title={editingCompany ? 'Edit Company' : 'Add Company'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="label">Company Name *</label>
              <input id="name" name="name" type="text" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} className="input" required />
            </div>
            <div>
              <label htmlFor="domain" className="label">Domain</label>
              <input id="domain" name="domain" type="text" value={formData.domain} onChange={(e) => setFormData(prev => ({ ...prev, domain: e.target.value }))} className="input" placeholder="example.com" />
            </div>
            <div>
              <label htmlFor="industry" className="label">Industry</label>
              <select id="industry" name="industry" value={formData.industry} onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))} className="input">
                <option value="">Select Industry</option>
                {INDUSTRIES.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="companySize" className="label">Company Size</label>
              <select id="companySize" name="companySize" value={formData.companySize} onChange={(e) => setFormData(prev => ({ ...prev, companySize: e.target.value }))} className="input">
                <option value="">Select Size</option>
                {COMPANY_SIZES.map(s => <option key={s.value} value={s.value}>{s.value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="annualRevenue" className="label">Annual Revenue</label>
              <select id="annualRevenue" name="annualRevenue" value={formData.annualRevenue} onChange={(e) => setFormData(prev => ({ ...prev, annualRevenue: e.target.value }))} className="input">
                <option value="">Select Revenue</option>
                {ANNUAL_REVENUES.map(r => <option key={r.value} value={r.value}>{r.value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="phone" className="label">Phone</label>
              <input id="phone" name="phone" type="tel" value={formData.phone} onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))} className="input" />
            </div>
            <div>
              <label htmlFor="website" className="label">Website</label>
              <input id="website" name="website" type="url" value={formData.website} onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))} className="input" placeholder="https://" />
            </div>
            <div>
              <label htmlFor="linkedinUrl" className="label">LinkedIn URL</label>
              <input id="linkedinUrl" name="linkedinUrl" type="url" value={formData.linkedinUrl} onChange={(e) => setFormData(prev => ({ ...prev, linkedinUrl: e.target.value }))} className="input" placeholder="https://linkedin.com/company/" />
            </div>
          </div>

          <div>
            <label className="label">Headquarters</label>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <input placeholder="City" value={formData.headquarters.city} onChange={(e) => setFormData(prev => ({ ...prev, headquarters: { ...prev.headquarters, city: e.target.value } }))} className="input" />
              <input placeholder="State" value={formData.headquarters.state} onChange={(e) => setFormData(prev => ({ ...prev, headquarters: { ...prev.headquarters, state: e.target.value } }))} className="input" />
              <input placeholder="Country" value={formData.headquarters.country} onChange={(e) => setFormData(prev => ({ ...prev, headquarters: { ...prev.headquarters, country: e.target.value } }))} className="input" />
              <input placeholder="Postal Code" value={formData.headquarters.postalCode} onChange={(e) => setFormData(prev => ({ ...prev, headquarters: { ...prev.headquarters, postalCode: e.target.value } }))} className="input" />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="label">Description</label>
            <textarea id="description" name="description" value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} className="input min-h-[100px]" rows={4} />
          </div>

          <div>
            <label htmlFor="tags" className="label">Tags (comma separated)</label>
            <input id="tags" name="tags" type="text" value={formData.tags} onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))} className="input" placeholder="diamond, gold, manufacturing, export" />
          </div>

          <div className="modal-footer">
            <button type="button" onClick={() => { setShowModal(false); setEditingCompany(null); setFormData(initialFormData); }} className="btn btn-outline">Cancel</button>
            <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Saving...' : (editingCompany ? 'Update' : 'Create')}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title={selectedCompany?.name} size="xl">
        {selectedCompany && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-4">
              <div className="flex items-center gap-4">
                <div className="avatar avatar-lg bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                  <FiBuilding size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedCompany.name}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {selectedCompany.domain && <span className="flex items-center gap-1"><FiGlobe size={14} /> {selectedCompany.domain}</span>}
                    {selectedCompany.industry && <span><FiTag size={14} /> {INDUSTRIES.find(i => i.value === selectedCompany.industry)?.label}</span>}
                    {selectedCompany.companySize && <span><FiUsers size={14} /> {selectedCompany.companySize}</span>}
                    {selectedCompany.annualRevenue && <span><FiDollarSign size={14} /> {selectedCompany.annualRevenue}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${ACCOUNT_TIERS.find(t => t.value === selectedCompany.accountTier)?.color === 'gray' ? 'badge-gray' : 'badge-primary'}`}>
                  {ACCOUNT_TIERS.find(t => t.value === selectedCompany.accountTier)?.label}
                </span>
                {selectedCompany.intentScore && (
                  <span className="badge badge-primary">{selectedCompany.intentScore.score} Intent</span>
                )}
              </div>
            </div>

            <div className="border-b border-gray-200 dark:border-gray-700">
              <nav className="flex gap-4" aria-label="Detail tabs">
                {['overview', 'contacts', 'activities', 'deals', 'intent'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setDetailTabs(tab)}
                    className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                      detailTabs === tab
                        ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </nav>
            </div>

            <div className="p-4">
              {detailTabs === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Contact Info</h4>
                    <div className="space-y-2">
                      {selectedCompany.phone && <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400"><FiPhone size={16} /> {selectedCompany.phone}</div>}
                      {selectedCompany.website && <a href={selectedCompany.website} target="_blank" rel="noopener" className="flex items-center gap-2 text-primary-600 hover:underline"><FiGlobe size={16} /> {selectedCompany.website}</a>}
                      {selectedCompany.linkedinUrl && <a href={selectedCompany.linkedinUrl} target="_blank" rel="noopener" className="flex items-center gap-2 text-primary-600 hover:underline"><FiGlobe size={16} /> LinkedIn</a>}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Address</h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      {selectedCompany.headquarters?.city}, {selectedCompany.headquarters?.state}, {selectedCompany.headquarters?.country}
                    </p>
                  </div>
                  {selectedCompany.description && (
                    <div className="md:col-span-2">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Description</h4>
                      <p className="text-gray-600 dark:text-gray-400">{selectedCompany.description}</p>
                    </div>
                  )}
                  {selectedCompany.tags?.length && (
                    <div className="md:col-span-2">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Tags</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedCompany.tags.map(tag => (
                          <span key={tag} className="badge badge-gray">{tag}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detailTabs === 'intent' && selectedCompany.intentScore && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center p-6 bg-primary-50 dark:bg-primary-900/20 rounded-xl">
                      <p className="text-5xl font-bold text-primary-600 dark:text-primary-400">{selectedCompany.intentScore.score}</p>
                      <p className="text-gray-600 dark:text-gray-400">Intent Score</p>
                      <span className={`badge ${INTENT_GRADES.find(g => selectedCompany.intentScore.score >= g.min)?.color === 'success' ? 'badge-success' : 'badge-primary'} mt-2`}>
                        Grade {INTENT_GRADES.find(g => selectedCompany.intentScore.score >= g.min)?.value}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-3">Breakdown</h4>
                      <div className="space-y-2">
                        {Object.entries(selectedCompany.intentScore.breakdown || {}).map(([key, val]) => (
                          <div key={key} className="flex justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                            <span className="font-medium">{val.count || val.points || val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-3">Signals</h4>
                      <div className="space-y-2">
                        {(selectedCompany.intentScore.signals || []).slice(0, 5).map((signal, i) => (
                          <div key={i} className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                            <p className="font-medium capitalize">{signal.type.replace('_', ' ')}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{signal.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-3">Top Pages</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-gray-500 dark:text-gray-400">
                            <th className="pb-2">Page</th>
                            <th className="pb-2">Views</th>
                            <th className="pb-2">Avg Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(selectedCompany.intentScore.topPages || []).map((page, i) => (
                            <tr key={i} className="border-t border-gray-200 dark:border-gray-700">
                              <td className="py-2">{page.title}</td>
                              <td className="py-2">{page.views}</td>
                              <td className="py-2">{Math.round(page.totalTime / 60)}m</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {detailTabs === 'contacts' && (
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Contacts tab - implement with contacts API</p>
                </div>
              )}

              {detailTabs === 'activities' && (
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Activities tab - implement with activities API</p>
                </div>
              )}

              {detailTabs === 'deals' && (
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Deals tab - implement with deals API</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Companies;