import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiUsers, FiUserPlus, FiTrendingUp, FiDollarSign, FiTarget, FiActivity,
  FiClock, FiArrowUpRight, FiArrowDownRight, FiMinus, FiExternalLink,
  FiHome, FiUser, FiTag, FiCalendar, FiCheckCircle, FiXCircle
} from 'react-icons/fi';
import { formatCurrency, formatNumber, formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { ACCOUNT_TIERS, DEAL_STAGES, INTENT_GRADES } from '../utils/constants';
import toast from 'react-hot-toast';

const StatCard = ({ title, value, change, trend, icon: Icon, iconColor, loading }) => {
  if (loading) {
    return (
      <div className="stat-card animate-pulse">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mt-2" />
      </div>
    );
  }

  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="stat-label">{title}</p>
          <p className="stat-value">{value}</p>
        </div>
        <div className={classNames('w-10 h-10 rounded-lg flex items-center justify-center', iconColor)}>
          <Icon size={22} />
        </div>
      </div>
      {change !== undefined && (
        <div className={classNames('stat-trend', trend === 'up' ? 'stat-trend-up' : trend === 'down' ? 'stat-trend-down' : '')}>
          {trend === 'up' && <FiArrowUpRight size={14} />}
          {trend === 'down' && <FiArrowDownRight size={14} />}
          {trend === 'neutral' && <FiMinus size={14} />}
          <span>{change > 0 ? '+' : ''}{change}%</span>
          <span className="text-gray-500 dark:text-gray-400">vs last period</span>
        </div>
      )}
    </div>
  );
};

export function DashboardOverview() {
  const { user, hasRole } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await dashboardApi.getOverview();
        setData(response.data.data);
      } catch (error) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const stats = data?.overview || {};
  const charts = data?.charts || {};
  const lists = data?.lists || {};

  const canViewSales = hasRole(['admin', 'sales_manager', 'sales_rep']);
  const canViewDeals = hasRole(['admin', 'sales_manager', 'sales_rep', 'marketing_manager']);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <StatCard key={i} title="Loading" value="..." loading icon={FiUsers} iconColor="bg-primary-100 dark:bg-primary-900/30" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="card animate-pulse h-96" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Overview of your sales and marketing performance</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Companies"
          value={formatNumber(stats.totalCompanies || 0)}
          icon={FiHome}
          iconColor="bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400"
        />
        <StatCard
          title="Total Contacts"
          value={formatNumber(stats.totalContacts || 0)}
          icon={FiUser}
          iconColor="bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400"
        />
        <StatCard
          title="Active Deals"
          value={formatNumber(stats.totalDeals || 0)}
          icon={FiDollarSign}
          iconColor="bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400"
        />
        <StatCard
          title="Pipeline Value"
          value={formatCurrency(stats.pipelineValue || 0)}
          icon={FiTrendingUp}
          iconColor="bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 dark:text-white">Recent Activities</h3>
          </div>
          <div className="card-body p-0">
            <DataTable
              data={lists.recentActivities || []}
              columns={[
                { key: 'type', label: 'Type', width: '120px', render: (val) => (
                  <span className="badge badge-primary">{val?.replace('_', ' ')}</span>
                )},
                { key: 'company', label: 'Company', width: '200px', render: (val) => (
                  val ? <span className="font-medium">{val.name}</span> : '-'
                )},
                { key: 'contact', label: 'Contact', width: '180px', render: (val) => (
                  val ? (
                    <div className="flex items-center gap-2">
                      <div className="avatar avatar-sm">{getInitials(val.firstName, val.lastName)}</div>
                      <span className="text-sm">{val.firstName} {val.lastName}</span>
                    </div>
                  ) : '-'
                )},
                { key: 'createdAt', label: 'Time', type: 'relative', width: '120px' },
              ]}
              onRowClick={(activity) => {
                setSelectedActivity(activity);
                setShowActivityModal(true);
              }}
              emptyMessage="No recent activities"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 dark:text-white">Top High-Intent Companies</h3>
          </div>
          <div className="card-body p-0">
            <DataTable
              data={lists.topCompaniesByIntent || []}
              columns={[
                { key: 'company', label: 'Company', render: (val) => (
                  val ? (
                    <div>
                      <p className="font-medium">{val.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{val.domain}</p>
                    </div>
                  ) : '-'
                )},
                { key: 'score', label: 'Score', type: 'badge', badgeVariant: 'custom', render: (val) => {
                  const grade = INTENT_GRADES.find(g => val >= g.min);
                  return <span className={`badge ${grade?.color === 'success' ? 'badge-success' : grade?.color === 'primary' ? 'badge-primary' : grade?.color === 'warning' ? 'badge-warning' : 'badge-danger'}`}>{val}</span>;
                }},
                { key: 'company.accountTier', label: 'Tier', type: 'badge', badgeVariant: 'accountTier' },
              ]}
              emptyMessage="No high-intent companies"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 dark:text-white">Deals by Stage</h3>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {(charts.dealsByStage || []).map((stage) => {
                const stageInfo = DEAL_STAGES.find(s => s.value === stage._id);
                return (
                  <div key={stage._id} className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-gray-600 dark:text-gray-400">
                      {stageInfo?.label || stage._id}
                    </div>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-600 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((stage.count / Math.max(1, ...charts.dealsByStage.map(s => s.count))) * 100, 100)}%` }}
                      />
                    </div>
                    <div className="w-24 text-right text-sm font-medium text-gray-900 dark:text-white">
                      {stage.count}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 dark:text-white">Companies by Tier</h3>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              {(charts.companiesByTier || []).map((tier) => {
                const tierInfo = ACCOUNT_TIERS.find(t => t.value === tier._id);
                return (
                  <div key={tier._id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`badge ${tierInfo?.color === 'gray' ? 'badge-gray' : tierInfo?.color === 'blue' ? 'badge-primary' : tierInfo?.color === 'purple' ? 'badge bg-purple-100 text-purple-800' : tierInfo?.color === 'orange' ? 'badge-warning' : tierInfo?.color === 'green' ? 'badge-success' : 'badge-danger'}`}>
                        {tierInfo?.label || tier._id}
                      </span>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white">{tier.count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 dark:text-white">Recent Deals</h3>
            <Link to="/deals" className="text-sm text-primary-600 hover:text-primary-700">View all</Link>
          </div>
          <div className="card-body p-0">
            <DataTable
              data={lists.recentDeals || []}
              columns={[
                { key: 'name', label: 'Deal' },
                { key: 'company', label: 'Company', render: (val) => val?.name || '-' },
                { key: 'stage', label: 'Stage', type: 'badge', badgeVariant: 'dealStage' },
                { key: 'value.amount', label: 'Value', type: 'currency' },
                { key: 'owner', label: 'Owner', render: (val) => val ? `${val.firstName} ${val.lastName}` : '-' },
              ]}
              emptyMessage="No recent deals"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 dark:text-white">Intent Score Distribution</h3>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              {(charts.intentScoreDistribution || []).map((bucket) => {
                const label = bucket._id === 'Other' ? '100+' : `${bucket._id}-${bucket._id + 9}`;
                return (
                  <div key={bucket._id} className="flex items-center gap-3">
                    <div className="w-20 text-sm text-gray-600 dark:text-gray-400">{label}</div>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-600 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((bucket.count / Math.max(1, ...charts.intentScoreDistribution.map(s => s.count))) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-sm font-medium text-gray-900 dark:text-white">{bucket.count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showActivityModal}
        onClose={() => { setShowActivityModal(false); setSelectedActivity(null); }}
        title="Activity Details"
        size="md"
      >
        {selectedActivity && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Type</p>
                <p className="font-medium capitalize">{selectedActivity.type?.replace('_', ' ')}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Time</p>
                <p className="font-medium">{formatRelativeTime(selectedActivity.createdAt)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Company</p>
                <p className="font-medium">{selectedActivity.company?.name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Contact</p>
                <p className="font-medium">
                  {selectedActivity.contact ? `${selectedActivity.contact.firstName} ${selectedActivity.contact.lastName}` : 'Anonymous'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">Page</p>
                <p className="font-medium text-primary-600 dark:text-primary-400">{selectedActivity.pageTitle || selectedActivity.pagePath}</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">URL</p>
                <a href={selectedActivity.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
                  {selectedActivity.url}
                  <FiExternalLink size={14} />
                </a>
              </div>
              {selectedActivity.duration && (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Duration</p>
                  <p className="font-medium">{Math.round(selectedActivity.duration / 60)} min {selectedActivity.duration % 60} sec</p>
                </div>
              )}
              {selectedActivity.scrollDepth && (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Scroll Depth</p>
                  <p className="font-medium">{selectedActivity.scrollDepth}%</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default DashboardOverview;