import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { intentScoresApi, companiesApi } from '../api';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import {
  FiPlus, FiSearch, FiFilter, FiDownload, FiRefreshCw, FiTrendingUp,
  FiTrendingDown, FiMinus, FiTarget, FiActivity, FiAward, FiBarChart2,
  FiPieChart, FiAlertTriangle, FiCheckCircle, FiXCircle, FiClock,
  FiArrowUpRight, FiArrowDownRight, FiExternalLink, FiHome
} from 'react-icons/fi';
import { formatNumber, formatRelativeTime, classNames, getInitials } from '../utils/formatters';
import { INTENT_GRADES, ACCOUNT_TIERS } from '../utils/constants';
import toast from 'react-hot-toast';

const gradeColors = {
  A: 'badge-success', B: 'badge-primary', C: 'badge-warning', D: 'badge-danger', F: 'badge-gray',
};

export function IntentScores() {
  const { user, hasPermission } = useAuth();
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', grade: '', minScore: '', maxScore: '', trend: '' });
  const [sorting, setSorting] = useState({ sortBy: 'score', sortOrder: 'desc' });
  const [distribution, setDistribution] = useState({ A: 0, B: 0, C: 0, D: 0, F: 0 });
  const [trending, setTrending] = useState([]);
  const [highIntent, setHighIntent] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [recalculating, setRecalculating] = useState(false);

  const fetchScores = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy: sorting.sortBy, sortOrder: sorting.sortOrder, ...filters };
      const response = await intentScoresApi.getAll(params);
      setScores(response.data);
      setPagination(prev => ({ ...prev, total: response.total, totalPages: response.totalPages }));
    } catch (error) {
      toast.error('Failed to load intent scores');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, sorting, filters]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const [dist, trend, high] = await Promise.all([
        intentScoresApi.getDistribution(),
        intentScoresApi.getTrending(),
        intentScoresApi.getHighIntent(),
      ]);
      setDistribution(dist.data);
      setTrending(trend.data);
      setHighIntent(high.data);
    } catch (error) {
      console.error('Failed to load analytics');
    }
  }, []);

  useEffect(() => { fetchScores(); fetchAnalytics(); }, [fetchScores, fetchAnalytics]);

  const handleRecalculate = async (companyId) => {
    setRecalculating(true);
    try {
      await intentScoresApi.recalculate(companyId);
      toast.success('Score recalculated');
      fetchScores();
      fetchAnalytics();
    } catch (error) {
      toast.error('Recalculation failed');
    } finally {
      setRecalculating(false);
    }
  };

  const handleRecalculateAll = async () => {
    if (!window.confirm('Recalculate ALL company scores? This may take a while.')) return;
    setRecalculating(true);
    try {
      await intentScoresApi.recalculateAll();
      toast.success('All scores recalculated');
      fetchScores();
      fetchAnalytics();
    } catch (error) {
      toast.error('Bulk recalculation failed');
    } finally {
      setRecalculating(false);
    }
  };

  const getGrade = (score) => INTENT_GRADES.find(g => score >= g.min) || INTENT_GRADES[INTENT_GRADES.length - 1];

  const columns = [
    { key: 'company', label: 'Company', width: '250px', render: (val) => val ? (
      <div>
        <p className="font-medium">{val.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{val.domain}</p>
      </div>
    ) : '-' },
    { key: 'score', label: 'Score', width: '100px', render: (val) => {
      const grade = getGrade(val);
      return (
        <div className="flex items-center gap-2">
          <span className={`badge ${gradeColors[grade.grade]} font-mono text-lg`}>{val}</span>
          <span className="text-xs font-medium">{grade.grade}</span>
        </div>
      );
    }},
    { key: 'trend', label: 'Trend', width: '120px', render: (val) => {
      if (val === 'rising') return <FiTrendingUp className="text-success-500" size={20} title="Rising" />;
      if (val === 'declining') return <FiTrendingDown className="text-danger-500" size={20} title="Declining" />;
      return <FiMinus className="text-gray-400" size={20} title="Stable" />;
    }},
    { key: 'signals', label: 'Signals', width: '200px', render: (val) => (
      <div className="flex flex-wrap gap-1">
        {val?.map(s => <span key={s} className="badge badge-secondary badge-sm">{s}</span>)}
      </div>
    )},
    { key: 'engagementVelocity', label: 'Velocity', width: '100px', render: (val) => (
      <span className={classNames('font-mono', val > 0 ? 'text-success-600' : val < 0 ? 'text-danger-600' : 'text-gray-600')}>
        {val > 0 ? '+' : ''}{val.toFixed(1)}/day
      </span>
    )},
    { key: 'lastActivityAt', label: 'Last Activity', width: '140px', type: 'relative' },
  ];

  const statCards = [
    { title: 'Grade A', value: distribution.A, icon: FiAward, color: 'bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400' },
    { title: 'Grade B', value: distribution.B, icon: FiTarget, color: 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' },
    { title: 'Grade C', value: distribution.C, icon: FiActivity, color: 'bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400' },
    { title: 'Grade D/F', value: distribution.D + distribution.F, icon: FiAlertTriangle, color: 'bg-danger-100 text-danger-600 dark:bg-danger-900/30 dark:text-danger-400' },
    { title: 'Trending Up', value: trending.filter(t => t.trend === 'rising').length, icon: FiTrendingUp, color: 'bg-success-100 text-success-600 dark:bg-success-900/30 dark:text-success-400' },
    { title: 'High Intent', value: highIntent.length, icon: FiAlertTriangle, color: 'bg-warning-100 text-warning-600 dark:bg-warning-900/30 dark:text-warning-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Intent Scores</h1>
          <p className="text-gray-600 dark:text-gray-400">AI-powered buying intent intelligence</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={fetchAnalytics} disabled={loading}>
            <FiRefreshCw className={classNames(loading && 'animate-spin')} size={18} /> Refresh
          </button>
          {hasPermission('intent-scores:recalculate') && (
            <button className="btn btn-primary" onClick={handleRecalculateAll} disabled={recalculating}>
              {recalculating ? 'Recalculating...' : 'Recalculate All'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className="card p-4">
            <div className="flex items-center gap-3">
              <div className={classNames('p-3 rounded-xl', stat.color)}>
                <stat.icon size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatNumber(stat.value)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 dark:text-white">All Intent Scores</h3>
          </div>
          <div className="card-body p-0">
            <DataTable
              data={scores}
              columns={columns}
              loading={loading}
              pagination={pagination}
              onPageChange={setPagination}
              onSortChange={setSorting}
              sorting={sorting}
              rowKey="company._id"
              onRowClick={(score) => { setSelectedCompany(score); setShowDetailModal(true); }}
              emptyMessage="No scores found"
              footer={
                <div className="flex items-center gap-4 p-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <FiAward className="text-success-500" size={14} /> A: {distribution.A}
                    <FiTarget className="text-primary-500" size={14} /> B: {distribution.B}
                    <FiActivity className="text-warning-500" size={14} /> C: {distribution.C}
                    <FiAlertTriangle className="text-danger-500" size={14} /> D/F: {distribution.D + distribution.F}
                  </div>
                </div>
              }
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-gray-900 dark:text-white">Trending Companies</h3>
            </div>
            <div className="card-body p-0">
              <DataTable
                data={trending}
                columns={[
                  { key: 'company', label: 'Company', render: (val) => val ? <span className="font-medium">{val.name}</span> : '-' },
                  { key: 'score', label: 'Score', type: 'badge', badgeVariant: 'custom', render: (val) => {
                    const grade = getGrade(val);
                    return <span className={`badge ${gradeColors[grade.grade]}`}>{val}</span>;
                  }},
                  { key: 'trend', label: 'Trend', render: (val) => val === 'rising' ? <FiTrendingUp className="text-success-500" /> : <FiTrendingDown className="text-danger-500" /> },
                ]}
                emptyMessage="No trending data"
              />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-gray-900 dark:text-white">High Intent (≥85)</h3>
            </div>
            <div className="card-body p-0">
              <DataTable
                data={highIntent}
                columns={[
                  { key: 'company', label: 'Company', render: (val) => val ? <span className="font-medium">{val.name}</span> : '-' },
                  { key: 'score', label: 'Score', type: 'badge', badgeVariant: 'custom', render: (val) => <span className="badge badge-success">{val}</span> },
                ]}
                emptyMessage="No high-intent companies"
              />
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Intent Score Details" size="lg">
        {selectedCompany && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedCompany.company?.name}</h3>
                <p className="text-gray-500 dark:text-gray-400">{selectedCompany.company?.domain}</p>
              </div>
              <div className="text-right">
                <span className={`badge ${gradeColors[getGrade(selectedCompany.score).grade]} text-2xl px-4 py-2`}>{selectedCompany.score}</span>
                <p className="text-sm text-gray-500 mt-1">{getGrade(selectedCompany.score).label}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-sm text-gray-500">Trend</p>
                <p className="font-semibold flex items-center gap-1">
                  {selectedCompany.trend === 'rising' && <FiTrendingUp className="text-success-500" />}
                  {selectedCompany.trend === 'declining' && <FiTrendingDown className="text-danger-500" />}
                  {selectedCompany.trend === 'stable' && <FiMinus className="text-gray-500" />}
                  {selectedCompany.trend}
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-sm text-gray-500">Velocity</p>
                <p className="font-semibold text-lg">{selectedCompany.engagementVelocity > 0 ? '+' : ''}{selectedCompany.engagementVelocity.toFixed(1)}/day</p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-sm text-gray-500">Last Activity</p>
                <p className="font-semibold">{formatRelativeTime(selectedCompany.lastActivityAt)}</p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-sm text-gray-500">Total Activities</p>
                <p className="font-semibold text-lg">{formatNumber(selectedCompany.totalActivities || 0)}</p>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 dark:text-white mb-3">Detected Signals</h4>
              <div className="flex flex-wrap gap-2">
                {selectedCompany.signals?.map(s => (
                  <span key={s} className="badge badge-primary">{s}</span>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-200 dark:border-gray-700 pt-4">
              <button className="btn btn-primary" onClick={() => handleRecalculate(selectedCompany.company._id)} disabled={recalculating}>
                {recalculating ? 'Recalculating...' : 'Recalculate Score'}
              </button>
              <button className="btn btn-secondary" onClick={() => window.open(`/companies/${selectedCompany.company._id}`, '_blank')}>
                <FiExternalLink size={16} /> View Company
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default IntentScores;