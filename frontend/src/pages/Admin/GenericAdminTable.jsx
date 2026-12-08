import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ChevronLeft, ChevronRight, Eye, Edit2, Trash2, Plus, RefreshCw, Download, LayoutList, LayoutGrid, Lock } from 'lucide-react';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import { toast } from 'react-hot-toast';

const GenericAdminTable = forwardRef(({ 
  title, 
  endpoint, 
  columns, 
  filtersConfig = [], 
  onAdd, 
  onView,
  onEdit, 
  onDelete,
  canEditRow = null,
  canDeleteRow = null,
  compactHeader = false,
  defaultView = 'table',
  renderCard = null,
  onDataLoaded = null,
  extraActions = null
}, ref) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [viewMode, setViewMode] = useState(defaultView);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState(() => {
    const initial = {};
    filtersConfig.forEach(f => {
      initial[f.name] = 'all';
    });
    return initial;
  });

  // Pagination State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Sorting & Export States
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (field) => {
    let direction = 'asc';
    if (sortConfig.key === field && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key: field, direction });
  };

  const sortedData = React.useMemo(() => {
    if (!sortConfig.key) return data;
    return [...data].sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      
      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      
      if (aStr < bStr) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aStr > bStr) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig]);

  const handleExport = () => {
    if (data.length === 0) {
      toast.error(isHi ? 'निर्यात करने के लिए कोई डेटा उपलब्ध नहीं है' : 'No data available to export');
      return;
    }
    
    // Create header row
    const headers = columns.map(c => `"${c.headerName}"`).join(',');
    
    // Create data rows
    const rows = data.map(row => {
      return columns.map(col => {
        let val = row[col.field];
        if (val === undefined || val === null) val = '';
        if (typeof val === 'object') {
          val = JSON.stringify(val);
        }
        const escaped = String(val).replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(',');
    });
    
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${title.replace(/\s+/g, '_')}_Export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(isHi ? 'तालिका डेटा सफलतापूर्वक निर्यात किया गया' : 'Table data exported successfully');
  };

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        search: debouncedSearch,
        ...filters
      };

      // Remove 'all' strings so they aren't sent to the backend as literal filter values
      Object.keys(params).forEach(key => {
        if (params[key] === 'all') {
          delete params[key];
        }
      });

      const response = await api.get(endpoint, { params });
      
      if (response.data && response.data.pagination) {
        // Serverside paginated format
        const rowData = response.data.data || [];
        const rows = rowData.map(item => ({ ...item, id: item._id }));
        setData(rows);
        setTotal(response.data.pagination.total);
        setTotalPages(response.data.pagination.pages || 1);
        onDataLoaded?.(rows, response.data.pagination.total);
      } else {
        // Fallback to client-side data if backend is not paginated
        const rowData = Array.isArray(response.data) ? response.data : (response.data.data || []);
        const rows = rowData.map(item => ({ ...item, id: item._id }));
        setData(rows);
        setTotal(rows.length);
        setTotalPages(1);
        onDataLoaded?.(rows, rows.length);
      }
    } catch (error) {
      console.error(`Error fetching ${title}`, error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [endpoint, page, limit, debouncedSearch, JSON.stringify(filters)]);

  useImperativeHandle(ref, () => ({
    refresh: fetchData
  }));

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const hasActions = !!onView || !!onEdit || !!onDelete;

  return (
    <div className="space-y-4">
      {/* Header section with Title, Search, Filters, and Add Button */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="shrink-0">
          {!compactHeader && (
            <h2 className="text-lg font-bold text-slate-800 dark:text-white tracking-tight font-heading">
              {isHi ? `${title} प्रबंधन` : `${title} Management`}
            </h2>
          )}
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
            {isHi ? 'कुल रिकॉर्ड:' : 'Total records:'} <span className="font-semibold text-slate-800 dark:text-slate-200">{total}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search bar */}
          <div className="relative w-full sm:w-52">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
              <Search className="h-3.5 w-3.5 text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-colors"
              placeholder={isHi ? 'खोजें...' : 'Search...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Dynamic Filters */}
          {filtersConfig.map((filter) => (
            <div key={filter.name} className="flex items-center gap-1.5">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{filter.label}:</label>
              <select
                value={filters[filter.name]}
                onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                className="block py-1.5 px-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              >
                {filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {/* View Mode Toggle (Table / Card Grid) */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5 h-8">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center justify-center w-7 h-6 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
              title={isHi ? 'तालिका दृश्य' : 'Table View'}
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center justify-center w-7 h-6 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
              title={isHi ? 'कार्ड ग्रिड दृश्य' : 'Card Grid View'}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Refresh Action */}
          <Button 
            variant="outline"
            size="icon"
            onClick={fetchData} 
            className="h-8 w-8 border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white p-0"
            title={isHi ? 'सूची ताज़ा करें' : 'Refresh list'}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>

          {/* Export Action */}
          <Button 
            variant="outline"
            size="icon"
            onClick={handleExport} 
            className="h-8 w-8 border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white p-0"
            title={isHi ? 'Excel / CSV में निर्यात करें' : 'Export to Excel / CSV'}
          >
            <Download className="w-3.5 h-3.5" />
          </Button>

          {/* Extra Custom Actions */}
          {extraActions}

          {/* Add New Button */}
          {onAdd && (
            <Button
              onClick={onAdd}
              className="flex items-center gap-1.5 px-3 py-1.5 h-8 text-xs rounded-lg font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {isHi ? 'नया जोड़ें' : 'Add New'}
            </Button>
          )}
        </div>
      </div>

      {/* Main Table OR Card Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        {viewMode === 'grid' ? (
          <div className="p-4">
            {loading ? (
              <div className="py-12 text-center">
                <div className="inline-block animate-spin rounded-full h-7 w-7 border-[3px] border-slate-200 dark:border-slate-700 border-t-emerald-600"></div>
              </div>
            ) : data.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                {isHi ? 'कोई रिकॉर्ड नहीं मिला' : 'No records found'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {sortedData.map((row) => {
                  const allowEdit = !!onEdit && (canEditRow ? canEditRow(row) : true);
                  const allowDelete = !!onDelete && (canDeleteRow ? canDeleteRow(row) : true);
                  const isProtectedRow = (!!onEdit || !!onDelete) && !allowEdit && !allowDelete;
                  const actionButtons = hasActions ? (
                    <div className="flex items-center gap-1.5">
                      {onView && (
                        <button
                          type="button"
                          onClick={() => onView(row)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 transition-colors"
                          title={isHi ? 'विवरण देखें' : 'View details'}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {allowEdit && (
                        <Button
                          variant="edit"
                          size="icon"
                          onClick={() => onEdit(row)}
                          className="w-7 h-7 p-1 rounded-lg text-white"
                          title={isHi ? 'आइटम संपादित करें' : 'Edit item'}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {allowDelete && (
                        <Button
                          variant="delete"
                          size="icon"
                          onClick={() => onDelete(row)}
                          className="w-7 h-7 p-1 rounded-lg text-white"
                          title={isHi ? 'आइटम हटाएं' : 'Delete item'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {isProtectedRow && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                          title={isHi ? 'सुरक्षित सिस्टम खाता' : 'Protected system account'}
                        >
                          <Lock className="w-3 h-3" /> {isHi ? 'सुरक्षित' : 'Protected'}
                        </span>
                      )}
                    </div>
                  ) : null;

                  if (renderCard) {
                    return (
                      <React.Fragment key={row.id}>
                        {renderCard(row, actionButtons)}
                      </React.Fragment>
                    );
                  }

                  return (
                    <div
                      key={row.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 p-3.5 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                    >
                      <div className="space-y-1.5">
                        {columns.map((col) => (
                          <div key={col.field} className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                              {col.headerName}
                            </span>
                            <span className="text-slate-800 dark:text-slate-200 font-medium truncate text-right">
                              {col.renderCell ? col.renderCell({ row, value: row[col.field] }) : (row[col.field] || '—')}
                            </span>
                          </div>
                        ))}
                      </div>
                      {actionButtons && (
                        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex justify-end">
                          {actionButtons}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-800/60">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.field}
                    scope="col"
                    className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-sans cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 select-none transition-colors"
                    style={{ width: col.width }}
                    onClick={() => handleSort(col.field)}
                  >
                    <div className="flex items-center gap-1">
                      {col.headerName}
                      {sortConfig.key === col.field ? (
                        sortConfig.direction === 'asc' ? ' ↑' : ' ↓'
                      ) : null}
                    </div>
                  </th>
                ))}
                {hasActions && (
                  <th
                    scope="col"
                    className="px-5 py-3 text-right text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36"
                  >
                    {isHi ? 'कार्रवाई' : 'Actions'}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={columns.length + (hasActions ? 1 : 0)} className="px-6 py-12 text-center">
                    <div className="inline-block animate-spin rounded-full h-7 w-7 border-[3px] border-slate-200 dark:border-slate-700 border-t-emerald-600"></div>
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (hasActions ? 1 : 0)} className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {isHi ? 'कोई रिकॉर्ड नहीं मिला' : 'No records found'}
                  </td>
                </tr>
              ) : (
                sortedData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    {columns.map((col) => (
                      <td key={col.field} className="px-5 py-3.5 whitespace-nowrap text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                        {col.renderCell ? col.renderCell({ row, value: row[col.field] }) : row[col.field]}
                      </td>
                    ))}
                    {hasActions && (
                      <td className="px-5 py-3.5 whitespace-nowrap text-right text-sm font-medium">
                        {(() => {
                          const allowEdit = !!onEdit && (canEditRow ? canEditRow(row) : true);
                          const allowDelete = !!onDelete && (canDeleteRow ? canDeleteRow(row) : true);
                          const isProtectedRow = (!!onEdit || !!onDelete) && !allowEdit && !allowDelete;
                          return (
                            <div className="flex justify-end items-center gap-1.5">
                              {onView && (
                                <button
                                  type="button"
                                  onClick={() => onView(row)}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 transition-colors"
                                  title={isHi ? 'विवरण देखें' : 'View details'}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {allowEdit && (
                                <Button
                                  variant="edit"
                                  size="icon"
                                  onClick={() => onEdit(row)}
                                  className="w-7 h-7 p-1 rounded-lg text-white"
                                  title={isHi ? 'आइटम संपादित करें' : 'Edit item'}
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              {allowDelete && (
                                <Button
                                  variant="delete"
                                  size="icon"
                                  onClick={() => onDelete(row)}
                                  className="w-7 h-7 p-1 rounded-lg text-white"
                                  title={isHi ? 'आइटम हटाएं' : 'Delete item'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              {isProtectedRow && (
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                                  title={isHi ? 'सुरक्षित सिस्टम खाता' : 'Protected system account'}
                                >
                                  <Lock className="w-3 h-3" /> {isHi ? 'सुरक्षित' : 'Protected'}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}
        
        {/* Pagination Controls */}
        <div className="bg-slate-50 dark:bg-slate-800/50 px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span>
              {isHi ? (
                <>
                  कुल <span className="font-semibold text-slate-800 dark:text-slate-200">{total}</span> में से{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{data.length}</span> रिकॉर्ड दिखाए जा रहे हैं
                </>
              ) : (
                <>
                  Showing <span className="font-semibold text-slate-800 dark:text-slate-200">{data.length}</span> of <span className="font-semibold text-slate-800 dark:text-slate-200">{total}</span> records
                </>
              )}
            </span>
            <div className="flex items-center gap-1.5">
              <span>{isHi ? 'प्रति पृष्ठ:' : 'Per page:'}</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded px-1.5 py-0.5 text-xs focus:outline-none"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                disabled={page === 1}
                className="h-8 w-8 rounded-lg border-slate-300 text-slate-600 p-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              
              <div className="flex items-center gap-1 text-sm font-medium">
                <span className="text-slate-800">{page}</span>
                <span className="text-slate-400">/</span>
                <span className="text-slate-600">{totalPages}</span>
              </div>

              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                disabled={page === totalPages}
                className="h-8 w-8 rounded-lg border-slate-300 text-slate-600 p-0"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default GenericAdminTable;
