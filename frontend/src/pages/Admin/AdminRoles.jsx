import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, ShieldCheck, Plus, X } from 'lucide-react';
import GenericAdminTable from './GenericAdminTable';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import { toast } from 'react-hot-toast';

const PREDEFINED_PERMISSIONS = [
  { value: 'manage_users', label: 'Manage Users & Admins', description: 'Edit accounts, assign roles, and update statuses.' },
  { value: 'manage_content', label: 'Manage Content', description: 'Manage schemes, emergency contacts, notices, and CMS.' },
  { value: 'system_config', label: 'System Configuration', description: 'Access platform settings and integration keys.' },
  { value: 'audit_trails', label: 'Security Audit Logs', description: 'View and export security audit logs.' }
];

const ROLE_BADGE_MAP = {
  super_admin: { label: 'Super Admin', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  admin: { label: 'Admin', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800' },
  state_admin: { label: 'State Officer', cls: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800' },
  district_admin: { label: 'District Officer', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800' },
  block_admin: { label: 'Block Officer', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' },
  panchayat_admin: { label: 'Gram Pradhan', cls: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800' },
  sachiv: { label: 'Gram Sachiv', cls: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800' },
  ward_member: { label: 'Ward Member', cls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800' },
  lekhpal: { label: 'Lekhpal', cls: 'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-950/40 dark:text-lime-300 dark:border-lime-800' },
  csc_operator: { label: 'CSC Operator', cls: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/40 dark:text-fuchsia-300 dark:border-fuchsia-800' },
  krishi_expert: { label: 'Krishi Expert', cls: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-800' },
  health_worker: { label: 'Health Worker', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' },
  provider: { label: 'Provider', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  user: { label: 'User', cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' }
};

const AdminRoles = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();

  const roleLabels = {
    super_admin: isHi ? 'सुपर एडमिन' : 'Super Admin',
    admin: isHi ? 'एडमिन' : 'Admin',
    state_admin: isHi ? 'राज्य अधिकारी' : 'State Officer',
    district_admin: isHi ? 'जिला अधिकारी' : 'District Officer',
    block_admin: isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)',
    panchayat_admin: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan',
    sachiv: isHi ? 'ग्राम सचिव' : 'Gram Sachiv',
    ward_member: isHi ? 'वार्ड सदस्य' : 'Ward Member',
    lekhpal: isHi ? 'लेखपाल / राजस्व' : 'Lekhpal / Revenue',
    csc_operator: isHi ? 'CSC / जन सेवा' : 'CSC Operator',
    krishi_expert: isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert',
    health_worker: isHi ? 'स्वास्थ्य / आशा' : 'Health Worker',
    provider: isHi ? 'सेवा प्रदाता' : 'Provider',
    user: isHi ? 'उपयोगकर्ता' : 'User'
  };

  const predefinedPermissions = [
    {
      value: 'manage_users',
      label: isHi ? 'उपयोगकर्ता और एडमिन प्रबंधित करें' : 'Manage Users & Admins',
      description: isHi ? 'खाते संपादित करें, भूमिकाएं सौंपें और स्थितियां अपडेट करें।' : 'Edit accounts, assign roles, and update statuses.'
    },
    {
      value: 'manage_content',
      label: isHi ? 'सामग्री प्रबंधित करें' : 'Manage Content',
      description: isHi ? 'योजनाएं, आपातकालीन संपर्क, सूचनाएं और CMS प्रबंधित करें।' : 'Manage schemes, emergency contacts, notices, and CMS.'
    },
    {
      value: 'system_config',
      label: isHi ? 'सिस्टम कॉन्फ़िगरेशन' : 'System Configuration',
      description: isHi ? 'प्लेटफ़ॉर्म सेटिंग्स और एकीकरण कुंजियों तक पहुंचें।' : 'Access platform settings and integration keys.'
    },
    {
      value: 'audit_trails',
      label: isHi ? 'सुरक्षा ऑडिट लॉग' : 'Security Audit Logs',
      description: isHi ? 'सुरक्षा ऑडिट लॉग देखें और निर्यात करें।' : 'View and export security audit logs.'
    }
  ];

  const statusLabels = {
    active: isHi ? 'सक्रिय' : 'Active',
    suspended: isHi ? 'निलंबित' : 'Suspended',
    blocked: isHi ? 'अवरुद्ध' : 'Blocked',
    banned: isHi ? 'प्रतिबंधित' : 'Banned'
  };
  const [selectedUser, setSelectedUser] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [userRole, setUserRole] = useState('user');
  const [userStatus, setUserStatus] = useState('active');
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [newCustomPermission, setNewCustomPermission] = useState('');

  const handleEditClick = (user) => {
    setSelectedUser(user);
    setUserRole(user.role || 'user');
    setUserStatus(user.status || 'active');
    setSelectedPermissions(user.permissions || []);
    setNewCustomPermission('');
    setIsEditOpen(true);
  };

  const togglePermission = (perm) => {
    setSelectedPermissions(prev =>
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const addCustomPermission = (e) => {
    e.preventDefault();
    const formatted = newCustomPermission.trim().toLowerCase().replace(/\s+/g, '_');
    if (!formatted) return;

    if (selectedPermissions.includes(formatted)) {
      toast.error(isHi ? 'अनुमति पहले ही जोड़ी जा चुकी है' : 'Permission already added');
      return;
    }

    setSelectedPermissions(prev => [...prev, formatted]);
    setNewCustomPermission('');
    toast.success(isHi ? `अनुमति "${formatted}" जोड़ी गई` : `Permission "${formatted}" added`);
  };

  const removeCustomPermission = (perm) => {
    setSelectedPermissions(prev => prev.filter(p => p !== perm));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put(`/admin/users/${selectedUser._id}`, {
        role: userRole,
        status: userStatus,
        permissions: selectedPermissions
      });
      toast.success(isHi ? 'भूमिका व अनुमतियां अपडेट की गईं' : 'Role & permissions updated');
      setIsEditOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'भूमिका अपडेट करने में विफल' : 'Failed to update role'));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      field: 'name',
      headerName: isHi ? 'उपयोगकर्ता' : 'User',
      width: '28%',
      renderCell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">{row.name || (isHi ? 'अनाम उपयोगकर्ता' : 'Unnamed User')}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{row.email}</span>
        </div>
      )
    },
    {
      field: 'role',
      headerName: isHi ? 'भूमिका' : 'Role',
      width: '16%',
      renderCell: ({ value }) => {
        const meta = ROLE_BADGE_MAP[value] || ROLE_BADGE_MAP.user;
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.cls}`}>
            {roleLabels[value] || meta.label}
          </span>
        );
      }
    },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '14%',
      renderCell: ({ value }) => {
        let badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (value === 'suspended') {
          badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200';
        } else if (value === 'blocked' || value === 'banned') {
          badgeStyle = 'bg-rose-50 text-rose-700 border-rose-200';
        }
        const key = value || 'active';
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${badgeStyle}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${value === 'active' ? 'bg-emerald-500' : value === 'suspended' ? 'bg-amber-500' : 'bg-rose-500'}`} />
            {statusLabels[key] || (key.charAt(0).toUpperCase() + key.slice(1))}
          </span>
        );
      }
    },
    {
      field: 'permissions',
      headerName: isHi ? 'पहुंच स्तर' : 'Access Level',
      width: '32%',
      renderCell: ({ value, row }) => {
        if (row.role === 'super_admin') {
          return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3 h-3" />
              {isHi ? 'पूर्ण सिस्टम पहुंच' : 'Full System Access'}
            </span>
          );
        }
        if (!value || value.length === 0) {
          return (
            <span className="text-[11px] text-slate-400">
              {row.role === 'admin'
                ? (isHi ? 'मानक एडमिन पहुंच' : 'Standard Admin Access')
                : (isHi ? 'डिफ़ॉल्ट भूमिका पहुंच' : 'Default Role Access')}
            </span>
          );
        }
        return (
          <div className="flex flex-wrap gap-1 max-w-[300px]">
            {value.map(perm => (
              <span key={perm} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200">
                {perm}
              </span>
            ))}
          </div>
        );
      }
    }
  ];

  const filtersConfig = [
    {
      name: 'role',
      label: isHi ? 'भूमिका' : 'Role',
      options: [
        { label: isHi ? 'सभी भूमिकाएं' : 'All Roles', value: 'all' },
        { label: isHi ? 'सुपर एडमिन' : 'Super Admin', value: 'super_admin' },
        { label: isHi ? 'एडमिन' : 'Admin', value: 'admin' },
        { label: isHi ? 'राज्य नोडल अधिकारी' : 'State Nodal Officer', value: 'state_admin' },
        { label: isHi ? 'जिला अधिकारी' : 'District Officer', value: 'district_admin' },
        { label: isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)', value: 'block_admin' },
        { label: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan', value: 'panchayat_admin' },
        { label: isHi ? 'ग्राम सचिव' : 'Gram Sachiv', value: 'sachiv' },
        { label: isHi ? 'वार्ड सदस्य' : 'Ward Member', value: 'ward_member' },
        { label: isHi ? 'लेखपाल' : 'Lekhpal', value: 'lekhpal' },
        { label: isHi ? 'CSC ऑपरेटर' : 'CSC Operator', value: 'csc_operator' },
        { label: isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert', value: 'krishi_expert' },
        { label: isHi ? 'स्वास्थ्य कार्यकर्ता' : 'Health Worker', value: 'health_worker' },
        { label: isHi ? 'सेवा प्रदाता' : 'Provider', value: 'provider' },
        { label: isHi ? 'उपयोगकर्ता' : 'User', value: 'user' }
      ]
    },
    {
      name: 'status',
      label: isHi ? 'स्थिति' : 'Status',
      options: [
        { label: isHi ? 'सभी स्थितियां' : 'All Statuses', value: 'all' },
        { label: isHi ? 'सक्रिय' : 'Active', value: 'active' },
        { label: isHi ? 'निलंबित' : 'Suspended', value: 'suspended' },
        { label: isHi ? 'अवरुद्ध' : 'Blocked', value: 'blocked' }
      ]
    }
  ];

  return (
    <div className="w-full space-y-4">
      {/* Clean Compact Header */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 space-y-2.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              {isHi ? 'भूमिका और अनुमति प्रबंधन' : 'Role & Permission Management'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isHi
                ? 'ग्रामसाथी पर उपयोगकर्ता भूमिकाएं, खाता स्थितियां और पहुंच अनुमतियां प्रबंधित करें।'
                : 'Manage user roles, account statuses, and access permissions across GramSathi.'}
            </p>
          </div>
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-slate-100 dark:border-slate-800">
          {Object.entries(ROLE_BADGE_MAP).map(([key, meta]) => (
            <span
              key={key}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap shrink-0 ${meta.cls}`}
            >
              {roleLabels[key] || meta.label}
            </span>
          ))}
        </div>
      </div>

      {/* Clean Table Section (no nested double border) */}
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'भूमिका और अनुमति' : 'Role & Permission'}
        endpoint="/admin/users"
        columns={columns}
        filtersConfig={filtersConfig}
        onEdit={handleEditClick}
        canEditRow={(row) => row.role !== 'super_admin'}
        compactHeader
      />

      {/* Compact Edit Role Modal */}
      {isEditOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50" onClick={() => setIsEditOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-5 relative z-10 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isHi ? 'भूमिका और अनुमतियां संपादित करें' : 'Edit Role & Permissions'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedUser.name || (isHi ? 'अनाम' : 'Unnamed')} ({selectedUser.email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="pt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    {isHi ? 'भूमिका' : 'Role'}
                  </label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="user">{isHi ? 'उपयोगकर्ता' : 'User'}</option>
                    <option value="provider">{isHi ? 'सेवा प्रदाता' : 'Provider'}</option>
                    <option value="ward_member">{isHi ? 'वार्ड सदस्य (पंचायत)' : 'Ward Member (Panchayat)'}</option>
                    <option value="sachiv">{isHi ? 'ग्राम सचिव' : 'Gram Sachiv'}</option>
                    <option value="panchayat_admin">{isHi ? 'ग्राम प्रधान' : 'Gram Pradhan'}</option>
                    <option value="block_admin">{isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)'}</option>
                    <option value="district_admin">{isHi ? 'जिला अधिकारी' : 'District Officer'}</option>
                    <option value="state_admin">{isHi ? 'राज्य नोडल अधिकारी' : 'State Nodal Officer'}</option>
                    <option value="lekhpal">{isHi ? 'लेखपाल / राजस्व' : 'Lekhpal / Revenue'}</option>
                    <option value="csc_operator">{isHi ? 'CSC / जन सेवा ऑपरेटर' : 'CSC / Jan Seva Operator'}</option>
                    <option value="krishi_expert">{isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert'}</option>
                    <option value="health_worker">{isHi ? 'आशा / स्वास्थ्य कार्यकर्ता' : 'ASHA / Health Worker'}</option>
                    <option value="admin">{isHi ? 'एडमिन' : 'Admin'}</option>
                    <option value="super_admin">{isHi ? 'सुपर एडमिन' : 'Super Admin'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    {isHi ? 'खाता स्थिति' : 'Account Status'}
                  </label>
                  <select
                    value={userStatus}
                    onChange={(e) => setUserStatus(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="active">{isHi ? 'सक्रिय' : 'Active'}</option>
                    <option value="suspended">{isHi ? 'निलंबित' : 'Suspended'}</option>
                    <option value="blocked">{isHi ? 'अवरुद्ध' : 'Blocked'}</option>
                  </select>
                </div>
              </div>

              {/* Permissions Checklist */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  {isHi ? 'अनुमतियां' : 'Permissions'}
                </label>
                <div className="space-y-1.5 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-700/70">
                  {predefinedPermissions.map((perm) => {
                    const isChecked = selectedPermissions.includes(perm.value);
                    return (
                      <label
                        key={perm.value}
                        className={`flex items-start gap-2.5 p-2 rounded-md border cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800'
                            : 'bg-transparent border-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => togglePermission(perm.value)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">{perm.label}</span>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{perm.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Custom Permission */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  {isHi ? 'कस्टम अनुमति' : 'Custom Permission'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCustomPermission}
                    onChange={(e) => setNewCustomPermission(e.target.value)}
                    placeholder={isHi ? 'उदा. manage_mandi_prices' : 'e.g. manage_mandi_prices'}
                    className="flex-1 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                  <Button type="button" variant="outline" onClick={addCustomPermission} size="sm" className="h-8 px-3 rounded-lg text-xs">
                    <Plus className="w-3.5 h-3.5 mr-1" /> {isHi ? 'जोड़ें' : 'Add'}
                  </Button>
                </div>

                {selectedPermissions.filter(p => !predefinedPermissions.some(pre => pre.value === p)).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedPermissions
                      .filter(p => !predefinedPermissions.some(pre => pre.value === p))
                      .map((perm) => (
                        <span
                          key={perm}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                        >
                          {perm}
                          <button
                            type="button"
                            onClick={() => removeCustomPermission(perm)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsEditOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="update" size="sm" isLoading={loading}>
                  {isHi ? 'परिवर्तन सहेजें' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRoles;
