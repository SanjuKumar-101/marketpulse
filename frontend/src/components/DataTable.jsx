import { useState, useMemo } from 'react';
import { FiChevronUp, FiChevronDown, FiSearch, FiFilter, FiDownload } from 'react-icons/fi';
import { formatCurrency, formatDate, formatRelativeTime, getInitials, classNames } from '../utils/formatters';
import { ROLE_LABELS, ACCOUNT_TIERS, DEAL_STAGES, LEAD_STATUSES, CAMPAIGN_STATUSES, TASK_STATUSES, TASK_PRIORITIES } from '../utils/constants';

export function DataTable({
  data = [],
  columns = [],
  loading = false,
  pagination,
  onPageChange,
  onSort,
  onRowClick,
  selection,
  onSelectionChange,
  actions,
  emptyMessage = 'No data available',
  striped = true,
  hoverable = true,
  className = '',
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [globalFilter, setGlobalFilter] = useState('');

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    onSort?.({ key, direction });
  };

  const sortedData = useMemo(() => {
    let result = [...data];
    if (sortConfig.key) {
      result.sort((a, b) => {
        const aVal = a[sortConfig.key];
        const bVal = b[sortConfig.key];
        if (aVal === bVal) return 0;
        const comparison = aVal > bVal ? 1 : -1;
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }
    return result;
  }, [data, sortConfig]);

  const filteredData = useMemo(() => {
    if (!globalFilter) return sortedData;
    const filter = globalFilter.toLowerCase();
    return sortedData.filter(row =>
      columns.some(col => {
        const value = row[col.key];
        if (value === null || value === undefined) return false;
        return String(value).toLowerCase().includes(filter);
      })
    );
  }, [sortedData, globalFilter, columns]);

  const displayData = pagination ? filteredData : filteredData;

  const renderCell = (row, column) => {
    const value = row[column.key];
    if (column.render) {
      return column.render(value, row);
    }

    switch (column.type) {
      case 'currency':
        return <span className="font-mono tabular-nums">{formatCurrency(value, column.currency)}</span>;
      case 'date':
        return <span className="text-gray-600 dark:text-gray-400">{formatDate(value)}</span>;
      case 'datetime':
        return <span className="text-gray-600 dark:text-gray-400">{formatDate(value, 'MMM dd, yyyy HH:mm')}</span>;
      case 'relative':
        return <span className="text-gray-600 dark:text-gray-400">{formatRelativeTime(value)}</span>;
      case 'badge':
        return <Badge value={value} variant={column.badgeVariant} options={column.badgeOptions} />;
      case 'avatar':
        return (
          <div className="flex items-center gap-3">
            <div className="avatar avatar-sm">{getInitials(row.firstName, row.lastName)}</div>
            <div>
              <div className="font-medium">{row.firstName} {row.lastName}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{row.email}</div>
            </div>
          </div>
        );
      case 'boolean':
        return (
          <span className={classNames(
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
            value ? 'bg-success-100 text-success-800 dark:bg-success-900/30 dark:text-success-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
          )}>
            {value ? 'Yes' : 'No'}
          </span>
        );
      case 'actions':
        return (
          <div className="flex items-center gap-1">
            {column.actions?.map((action, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  action.onClick(row);
                }}
                className={classNames(
                  'p-1.5 rounded-lg transition-colors',
                  action.variant === 'danger' ? 'text-danger-600 hover:bg-danger-100 dark:hover:bg-danger-900/30' : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
                title={action.label}
              >
                action.icon
              </button>
            ))}
          </div>
        );
      default:
        return <span className="text-gray-900 dark:text-gray-100">{value ?? '-'}</span>;
    }
  };

  if (loading) {
    return (
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 animate-pulse rounded w-full" style={{ width: col.width || 'auto' }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 animate-pulse rounded w-3/4" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={classNames('overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800', className)}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="relative max-w-xs w-full sm:w-auto">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="input pl-10 pr-4 py-2 text-sm"
          />
        </div>
        {actions && (
          <div className="flex items-center gap-2">
            {actions.map((action, idx) => (
              <button key={idx} onClick={action.onClick} className={classNames('btn btn-sm', action.variant)}>
                {action.icon && <action.icon size={16} />}
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="table-container">
        <table className="table" role="grid">
          <thead>
            <tr>
              {selection && (
                <th className="px-4 py-3 w-12">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    checked={selection.length === displayData.length && displayData.length > 0}
                    indeterminate={selection.length > 0 && selection.length < displayData.length}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onSelectionChange(displayData.map(row => row._id || row.id));
                      } else {
                        onSelectionChange([]);
                      }
                    }}
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={classNames('px-4 py-3', column.sortable && 'cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-800/50')}
                  style={{ width: column.width }}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{column.label}</span>
                    {column.sortable && sortConfig.key === column.key && (
                      sortConfig.direction === 'asc' ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {displayData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selection ? 1 : 0)} className="px-4 py-12 text-center text-gray-500 dark:text-gray-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              displayData.map((row, rowIndex) => (
                <tr
                  key={row._id || row.id || rowIndex}
                  className={classNames(
                    hoverable && 'hover:bg-gray-50 dark:hover:bg-gray-800/50',
                    striped && rowIndex % 2 === 1 && 'bg-gray-50/50 dark:bg-gray-800/50',
                    onRowClick && 'cursor-pointer'
                  )}
                  onClick={() => onRowClick?.(row)}
                >
                  {selection && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        checked={selection.includes(row._id || row.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          if (e.target.checked) {
                            onSelectionChange([...selection, row._id || row.id]);
                          } else {
                            onSelectionChange(selection.filter(id => id !== (row._id || row.id)));
                          }
                        }}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3">
                      {renderCell(row, column)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="btn btn-outline btn-sm"
            >
              Previous
            </button>
            <span className="px-3 text-sm text-gray-600 dark:text-gray-400">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page === pagination.pages}
              className="btn btn-outline btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Badge({ value, variant, options = [] }) {
  if (!value) return <span className="text-gray-400">-</span>;

  const option = options.find(o => o.value === value);
  const label = option?.label || value;

  const colorMap = {
    success: 'bg-success-100 text-success-800 dark:bg-success-900/30 dark:text-success-300',
    warning: 'bg-warning-100 text-warning-800 dark:bg-warning-900/30 dark:text-warning-300',
    danger: 'bg-danger-100 text-danger-800 dark:bg-danger-900/30 dark:text-danger-300',
    primary: 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300',
    gray: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  };

  const getColor = (val) => {
    if (variant === 'accountTier') {
      const tier = ACCOUNT_TIERS.find(t => t.value === val);
      return colorMap[tier?.color] || colorMap.gray;
    }
    if (variant === 'dealStage') {
      const stage = DEAL_STAGES.find(s => s.value === val);
      return colorMap[stage?.color] || colorMap.gray;
    }
    if (variant === 'leadStatus') {
      const status = LEAD_STATUSES.find(s => s.value === val);
      return colorMap[status?.color] || colorMap.gray;
    }
    if (variant === 'campaignStatus') {
      const status = CAMPAIGN_STATUSES.find(s => s.value === val);
      return colorMap[status?.color] || colorMap.gray;
    }
    if (variant === 'taskStatus') {
      const status = TASK_STATUSES.find(s => s.value === val);
      return colorMap[status?.color] || colorMap.gray;
    }
    if (variant === 'taskPriority') {
      const priority = TASK_PRIORITIES.find(p => p.value === val);
      return colorMap[priority?.color] || colorMap.gray;
    }
    if (variant === 'role') {
      return colorMap.primary;
    }
    return colorMap[variant] || colorMap.gray;
  };

  return (
    <span className={`badge ${getColor(value)}`}>
      {label}
    </span>
  );
}

export default DataTable;