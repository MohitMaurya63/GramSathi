import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Terminal, Clock, RefreshCw } from 'lucide-react';
import GenericAdminTable from './GenericAdminTable';

const AdminActivityLogs = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();

  const columns = [
    {
      field: 'createdAt',
      headerName: isHi ? 'समय' : 'Timestamp',
      width: '16%',
      renderCell: ({ value }) => (
        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
          {value ? new Date(value).toLocaleString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')}
        </div>
      )
    },
    {
      field: 'userName',
      headerName: isHi ? 'कर्ता' : 'Actor',
      width: '18%',
      renderCell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">{row.userName || (isHi ? 'सिस्टम' : 'System')}</span>
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold w-fit border ${
            row.userRole === 'super_admin' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
            row.userRole === 'admin' ? 'bg-sky-50 text-sky-700 border-sky-200' :
            row.userRole === 'provider' ? 'bg-amber-50 text-amber-700 border-amber-200' :
            'bg-slate-100 text-slate-600 border-slate-200'
          }`}>
            {row.userRole ? row.userRole.charAt(0).toUpperCase() + row.userRole.slice(1).replace('_', ' ') : (isHi ? 'अतिथि' : 'Guest')}
          </span>
        </div>
      )
    },
    {
      field: 'action',
      headerName: isHi ? 'कार्रवाई' : 'Action',
      width: '18%',
      renderCell: ({ value }) => {
        const val = value || 'SYSTEM';
        let colorClass = 'bg-slate-50 text-slate-700 border-slate-200';
        if (val.startsWith('AUTH_')) {
          colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        } else if (val.startsWith('BOOKING_')) {
          colorClass = 'bg-sky-50 text-sky-700 border-sky-200';
        } else if (val.startsWith('ADMIN_')) {
          colorClass = 'bg-rose-50 text-rose-700 border-rose-200';
        } else if (val.startsWith('CMS_') || val.startsWith('SCHEME_')) {
          colorClass = 'bg-violet-50 text-violet-700 border-violet-200';
        }
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${colorClass}`}>
            {val}
          </span>
        );
      }
    },
    {
      field: 'details',
      headerName: isHi ? 'विवरण' : 'Description',
      width: '32%',
      renderCell: ({ row }) => (
        <div className="space-y-1">
          <p className="text-slate-800 dark:text-slate-200 text-xs font-medium whitespace-normal break-words">{row.details}</p>
          {row.metadata && Object.keys(row.metadata).length > 0 && (
            <div className="bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded text-[10px] font-mono text-slate-600 dark:text-slate-400 max-h-20 overflow-y-auto border border-slate-200/60 dark:border-slate-700">
              <pre className="whitespace-pre-wrap">{JSON.stringify(row.metadata, null, 2)}</pre>
            </div>
          )}
        </div>
      )
    },
    {
      field: 'ipAddress',
      headerName: isHi ? 'कनेक्शन' : 'Connection',
      width: '16%',
      renderCell: ({ row }) => (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 font-mono">
          <div>{row.ipAddress || (isHi ? 'उपलब्ध नहीं' : 'N/A')}</div>
          <div className="max-w-[140px] truncate text-[10px] text-slate-400" title={row.userAgent}>
            {row.userAgent || (isHi ? 'सिस्टम प्रक्रिया' : 'System Process')}
          </div>
        </div>
      )
    }
  ];

  const filtersConfig = [
    {
      name: 'role',
      label: isHi ? 'कर्ता भूमिका' : 'Actor Role',
      options: [
        { label: isHi ? 'सभी भूमिकाएं' : 'All Roles', value: 'all' },
        { label: isHi ? 'सुपर एडमिन' : 'Super Admin', value: 'super_admin' },
        { label: isHi ? 'एडमिन' : 'Admin', value: 'admin' },
        { label: isHi ? 'सेवा प्रदाता' : 'Provider', value: 'provider' },
        { label: isHi ? 'उपयोगकर्ता' : 'User', value: 'user' },
        { label: isHi ? 'अतिथि / सिस्टम' : 'Guest / System', value: 'guest' }
      ]
    },
    {
      name: 'category',
      label: isHi ? 'श्रेणी' : 'Category',
      options: [
        { label: isHi ? 'सभी गतिविधियां' : 'All Activities', value: 'all' },
        { label: isHi ? 'लॉगिन घटनाएं' : 'Login Events', value: 'auth' },
        { label: isHi ? 'बुकिंग घटनाएं' : 'Booking Events', value: 'booking' },
        { label: isHi ? 'एडमिन अपडेट' : 'Admin Updates', value: 'admin' },
        { label: isHi ? 'सामग्री परिवर्तन' : 'Content Changes', value: 'content' }
      ]
    }
  ];

  return (
    <div className="w-full space-y-4">
      {/* Clean Compact Header */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              {isHi ? 'सिस्टम गतिविधि लॉग' : 'System Activity Logs'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isHi
                ? 'लॉगिन, बुकिंग, भूमिका परिवर्तन और प्रशासनिक अपडेट का ऑडिट ट्रेल।'
                : 'Audit trail of logins, bookings, role changes, and administrative updates.'}
            </p>
          </div>
        </div>
        <button
          onClick={() => tableRef.current?.refresh()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors w-fit"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {isHi ? 'लॉग ताज़ा करें' : 'Refresh Logs'}
        </button>
      </div>

      {/* Clean Logs Table (no double border) */}
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'ऑडिट लॉग' : 'Audit Log'}
        endpoint="/admin/audit-logs"
        columns={columns}
        filtersConfig={filtersConfig}
        compactHeader
      />
    </div>
  );
};

export default AdminActivityLogs;
