import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import GenericAdminTable from './GenericAdminTable';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import { X, AlertTriangle, Edit2, ExternalLink, Phone, Mail, MapPin, Calendar, Star, ShieldCheck, RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button';

// Shared compact input styling
const inputCls =
  'w-full px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-colors';
const labelCls =
  'block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1';

// ==========================================
// COMMON REUSABLE MODALS (CONFIRM & VIEW)
// ==========================================

const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Delete',
  isDanger = true
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const [submitting, setSubmitting] = useState(false);
  if (!isOpen) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 relative z-10">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              isDanger
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button onClick={onClose} variant="cancel" size="sm" disabled={submitting}>
            {isHi ? 'रद्द करें' : 'Cancel'}
          </Button>
          <Button
            onClick={handleConfirm}
            variant={isDanger ? 'delete' : 'save'}
            size="sm"
            disabled={submitting}
          >
            {submitting ? (isHi ? 'प्रक्रिया जारी...' : 'Processing...') : confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

const DetailViewModal = ({ isOpen, onClose, title, subtitle, badge, fields = [], onEditClick }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{title}</h3>
              {badge && (
                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 shrink-0">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {fields.map((f, idx) => (
            <div
              key={idx}
              className={`rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2 ${
                f.fullWidth ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {f.label}
              </div>
              <div className="text-xs font-medium text-slate-800 dark:text-slate-100 mt-0.5 break-words">
                {f.type === 'url' && f.value ? (
                  <a
                    href={f.value}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" /> {isHi ? 'लिंक खोलें' : 'Open Link'}
                  </a>
                ) : f.type === 'phone' && f.value ? (
                  <a
                    href={`tel:${f.value}`}
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <Phone className="w-3 h-3" /> {f.value}
                  </a>
                ) : f.type === 'email' && f.value ? (
                  <a
                    href={`mailto:${f.value}`}
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <Mail className="w-3 h-3" /> {f.value}
                  </a>
                ) : (
                  f.value || '—'
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900">
          {onEditClick && (
            <Button
              type="button"
              size="sm"
              variant="edit"
              onClick={() => {
                onClose();
                onEditClick();
              }}
              className="flex items-center gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" /> {isHi ? 'संपादित करें' : 'Edit'}
            </Button>
          )}
          <Button type="button" onClick={onClose} variant="cancel" size="sm">
            {isHi ? 'बंद करें' : 'Close'}
          </Button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 1. ADMIN USERS (ADD / VIEW / EDIT / DELETE)
// ==========================================

export const AdminUsers = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedUser, setSelectedUser] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const handleSyncLiveSchemes = async () => {
    setSyncingLive(true);
    try {
      const res = await api.post('/schemes/sync', { replaceOld: true });
      toast.success(
        isHi
          ? `लाइव API से ${res.data?.syncedCount || 0} सरकारी योजनाएं सिंक हो गईं`
          : `Synced ${res.data?.syncedCount || 0} live government schemes`
      );
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isHi ? 'लाइव योजनाएं सिंक करने में विफल' : 'Failed to sync live schemes')
      );
    } finally {
      setSyncingLive(false);
    }
  };

  const emptyForm = {
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: 'user',
    village: '',
    district: '',
    state: '',
    status: 'active'
  };
  const [formData, setFormData] = useState(emptyForm);

  const handleAddClick = () => {
    setSelectedUser(null);
    setFormData(emptyForm);
    setIsFormOpen(true);
  };

  const handleEditClick = (user) => {
    setSelectedUser(user);
    setFormData({
      name: user.name || '',
      email: user.email || '',
      mobile: user.mobile || '',
      password: '',
      role: user.role || 'user',
      village: user.village || '',
      district: user.district || '',
      state: user.state || '',
      status: user.status || 'active'
    });
    setIsFormOpen(true);
  };

  const handleDeleteClick = (user) => {
    setSelectedUser(user);
    setIsDeleteOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (selectedUser) {
        const { password, ...payload } = formData;
        await api.put(`/admin/users/${selectedUser._id}`, payload);
        toast.success(isHi ? 'उपयोगकर्ता सफलतापूर्वक अपडेट किया गया' : 'User updated successfully');
      } else {
        await api.post('/admin/users', formData);
        toast.success(isHi ? 'उपयोगकर्ता सफलतापूर्वक बनाया गया' : 'User created successfully');
      }
      setIsFormOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'उपयोगकर्ता सहेजने में विफल' : 'Failed to save user'));
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/admin/users/${selectedUser._id}`);
      toast.success(isHi ? 'उपयोगकर्ता सफलतापूर्वक हटाया गया' : 'User deleted successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'उपयोगकर्ता हटाने में विफल' : 'Failed to delete user'));
    }
  };

  const columns = [
    { field: 'name', headerName: isHi ? 'नाम' : 'Name', width: '20%' },
    { field: 'mobile', headerName: isHi ? 'मोबाइल' : 'Mobile', width: '14%' },
    { field: 'email', headerName: isHi ? 'ईमेल' : 'Email', width: '20%' },
    {
      field: 'role',
      headerName: isHi ? 'भूमिका' : 'Role',
      width: '15%',
      renderCell: ({ value, row }) => {
        const pendingRole = row?.verification?.status === 'pending' ? row?.verification?.requestedRole : null;
        const roleLabels = {
          state_admin: isHi ? 'राज्य अधिकारी' : 'State Officer',
          district_admin: isHi ? 'जिला अधिकारी' : 'District Officer',
          block_admin: isHi ? 'ब्लॉक अधिकारी' : 'Block Officer',
          panchayat_admin: isHi ? 'ग्राम प्रधान' : 'Gram Pradhan',
          sachiv: isHi ? 'ग्राम सचिव' : 'Gram Sachiv',
          ward_member: isHi ? 'वार्ड सदस्य' : 'Ward Member',
          lekhpal: isHi ? 'लेखपाल' : 'Lekhpal',
          csc_operator: isHi ? 'CSC ऑपरेटर' : 'CSC Operator',
          krishi_expert: isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert',
          health_worker: isHi ? 'स्वास्थ्य कार्यकर्ता' : 'Health Worker',
          provider: isHi ? 'सेवा प्रदाता' : 'Provider'
        };
        return (
          <div className="flex flex-col items-start gap-1">
            <span
              className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                value === 'admin' || value === 'super_admin'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-sky-100 text-sky-800'
              }`}
            >
              {value?.replace('_', ' ')}
            </span>
            {pendingRole && (
              <a
                href="/admin/verifications"
                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors"
                title={isHi ? 'सत्यापन लंबित — समीक्षा और स्वीकृति के लिए क्लिक करें' : 'Pending verification — click to review & approve'}
              >
                ⏳ {isHi ? 'आवेदित:' : 'Applied:'} {roleLabels[pendingRole] || pendingRole}
              </a>
            )}
          </div>
        );
      }
    },
    { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '14%' },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '10%',
      renderCell: ({ value }) => (
        <span
          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
            value === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
          }`}
        >
          {value}
        </span>
      )
    },
    {
      field: 'createdAt',
      headerName: isHi ? 'शामिल हुए' : 'Joined',
      width: '10%',
      renderCell: ({ value }) => (value ? new Date(value).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A'))
    }
  ];

  const filtersConfig = [
    {
      name: 'role',
      label: isHi ? 'भूमिका' : 'Role',
      options: [
        { value: 'all', label: isHi ? 'सभी भूमिकाएं' : 'All Roles' },
        { value: 'user', label: isHi ? 'उपयोगकर्ता' : 'User' },
        { value: 'provider', label: isHi ? 'सेवा प्रदाता' : 'Provider' },
        { value: 'ward_member', label: isHi ? 'वार्ड सदस्य' : 'Ward Member' },
        { value: 'sachiv', label: isHi ? 'सचिव' : 'Sachiv' },
        { value: 'panchayat_admin', label: isHi ? 'प्रधान' : 'Pradhan' },
        { value: 'block_admin', label: isHi ? 'ब्लॉक अधिकारी' : 'Block Officer' },
        { value: 'district_admin', label: isHi ? 'जिला अधिकारी' : 'District Officer' },
        { value: 'state_admin', label: isHi ? 'राज्य अधिकारी' : 'State Officer' },
        { value: 'lekhpal', label: isHi ? 'लेखपाल' : 'Lekhpal' },
        { value: 'csc_operator', label: isHi ? 'CSC ऑपरेटर' : 'CSC Operator' },
        { value: 'krishi_expert', label: isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert' },
        { value: 'health_worker', label: isHi ? 'स्वास्थ्य कार्यकर्ता' : 'Health Worker' },
        { value: 'admin', label: isHi ? 'एडमिन' : 'Admin' },
        { value: 'super_admin', label: isHi ? 'सुपर एडमिन' : 'Super Admin' }
      ]
    },
    {
      name: 'status',
      label: isHi ? 'स्थिति' : 'Status',
      options: [
        { value: 'all', label: isHi ? 'सभी स्थितियां' : 'All Statuses' },
        { value: 'active', label: isHi ? 'सक्रिय' : 'Active' },
        { value: 'inactive', label: isHi ? 'निष्क्रिय' : 'Inactive' },
        { value: 'banned', label: isHi ? 'प्रतिबंधित' : 'Banned' }
      ]
    }
  ];

  return (
    <>
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'उपयोगकर्ता' : 'Users'}
        endpoint="/admin/users"
        columns={columns}
        filtersConfig={filtersConfig}
        onAdd={handleAddClick}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        canEditRow={(row) => row.role !== 'super_admin'}
        canDeleteRow={(row) => row.role !== 'super_admin'}
      />

      {/* View User Modal */}
      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={viewItem?.name || (isHi ? 'उपयोगकर्ता विवरण' : 'User Details')}
        subtitle={viewItem?.role?.replace('_', ' ')?.toUpperCase()}
        badge={viewItem?.status}
        onEditClick={viewItem?.role !== 'super_admin' ? () => handleEditClick(viewItem) : undefined}
        fields={[
          { label: isHi ? 'पूरा नाम' : 'Full Name', value: viewItem?.name },
          { label: isHi ? 'भूमिका' : 'Role', value: viewItem?.role?.replace('_', ' ') },
          { label: isHi ? 'ईमेल' : 'Email', value: viewItem?.email, type: 'email' },
          { label: isHi ? 'मोबाइल' : 'Mobile', value: viewItem?.mobile, type: 'phone' },
          { label: isHi ? 'गाँव' : 'Village', value: viewItem?.village },
          { label: isHi ? 'जिला' : 'District', value: viewItem?.district },
          { label: isHi ? 'राज्य' : 'State', value: viewItem?.state },
          {
            label: isHi ? 'शामिल तिथि' : 'Joined On',
            value: viewItem?.createdAt ? new Date(viewItem.createdAt).toLocaleString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')
          }
        ]}
      />

      {/* Add / Edit User Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsFormOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedUser ? (isHi ? 'उपयोगकर्ता प्रोफ़ाइल संपादित करें' : 'Edit User Profile') : (isHi ? 'नया उपयोगकर्ता जोड़ें' : 'Add New User')}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'पूरा नाम *' : 'Full Name *'}</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'ईमेल *' : 'Email *'}</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'मोबाइल' : 'Mobile'}</label>
                  <input
                    type="text"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className={inputCls}
                  />
                </div>
                {!selectedUser && (
                  <div className="sm:col-span-2">
                    <label className={labelCls}>{isHi ? 'पासवर्ड (न्यूनतम 6 अक्षर)' : 'Password (min 6 chars)'}</label>
                    <input
                      type="password"
                      placeholder={isHi ? 'खाली छोड़ने पर डिफ़ॉल्ट: GramSathi@123' : 'Default: GramSathi@123 if blank'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                )}
                <div>
                  <label className={labelCls}>{isHi ? 'भूमिका' : 'Role'}</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className={inputCls}
                  >
                    <option value="user">{isHi ? 'उपयोगकर्ता' : 'User'}</option>
                    <option value="provider">{isHi ? 'सेवा प्रदाता' : 'Provider'}</option>
                    <option value="ward_member">{isHi ? 'वार्ड सदस्य (पंचायत)' : 'Ward Member (Panchayat)'}</option>
                    <option value="sachiv">{isHi ? 'ग्राम सचिव' : 'Gram Sachiv'}</option>
                    <option value="panchayat_admin">{isHi ? 'ग्राम प्रधान' : 'Gram Pradhan'}</option>
                    <option value="block_admin">{isHi ? 'ब्लॉक अधिकारी (BDO)' : 'Block Officer (BDO)'}</option>
                    <option value="district_admin">{isHi ? 'जिला अधिकारी' : 'District Officer'}</option>
                    <option value="state_admin">{isHi ? 'राज्य अधिकारी' : 'State Officer'}</option>
                    <option value="lekhpal">{isHi ? 'लेखपाल / राजस्व' : 'Lekhpal / Revenue'}</option>
                    <option value="csc_operator">{isHi ? 'CSC / जन सेवा ऑपरेटर' : 'CSC Operator'}</option>
                    <option value="krishi_expert">{isHi ? 'कृषि विशेषज्ञ' : 'Krishi Expert'}</option>
                    <option value="health_worker">{isHi ? 'आशा / स्वास्थ्य कार्यकर्ता' : 'Health Worker'}</option>
                    <option value="admin">{isHi ? 'एडमिन' : 'Admin'}</option>
                    <option value="super_admin">{isHi ? 'सुपर एडमिन' : 'Super Admin'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'स्थिति' : 'Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="active">{isHi ? 'सक्रिय' : 'Active'}</option>
                    <option value="inactive">{isHi ? 'निष्क्रिय' : 'Inactive'}</option>
                    <option value="banned">{isHi ? 'प्रतिबंधित' : 'Banned'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'गाँव' : 'Village'}</label>
                  <input
                    type="text"
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'जिला' : 'District'}</label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'राज्य' : 'State'}</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsFormOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {selectedUser ? (isHi ? 'परिवर्तन सहेजें' : 'Save Changes') : (isHi ? 'उपयोगकर्ता बनाएं' : 'Create User')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? 'उपयोगकर्ता हटाएं' : 'Delete User'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? `क्या आप वाकई उपयोगकर्ता "${selectedUser?.name}" को स्थायी रूप से हटाना चाहते हैं? यह कार्रवाई पूर्ववत नहीं की जा सकती।`
            : `Are you sure you want to permanently delete user "${selectedUser?.name}"? This action cannot be undone.`
        }
      />
    </>
  );
};

// ==========================================
// 2. ADMIN PROVIDERS (ADD / VIEW / EDIT / DELETE)
// ==========================================

export const AdminProviders = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const handleSyncLiveSchemes = async () => {
    setSyncingLive(true);
    try {
      const res = await api.post('/schemes/sync', { replaceOld: true });
      toast.success(
        isHi
          ? `लाइव API से ${res.data?.syncedCount || 0} सरकारी योजनाएं सिंक हो गईं`
          : `Synced ${res.data?.syncedCount || 0} live government schemes`
      );
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isHi ? 'लाइव योजनाएं सिंक करने में विफल' : 'Failed to sync live schemes')
      );
    } finally {
      setSyncingLive(false);
    }
  };

  const emptyForm = {
    name: '',
    email: '',
    mobile: '',
    password: '',
    village: '',
    district: '',
    state: '',
    status: 'active'
  };
  const [formData, setFormData] = useState(emptyForm);

  const handleAddClick = () => {
    setSelectedProvider(null);
    setFormData(emptyForm);
    setIsFormOpen(true);
  };

  const handleEditClick = (provider) => {
    setSelectedProvider(provider);
    setFormData({
      name: provider.name || '',
      email: provider.email || '',
      mobile: provider.mobile || '',
      password: '',
      village: provider.village || '',
      district: provider.district || '',
      state: provider.state || '',
      status: provider.status || 'active'
    });
    setIsFormOpen(true);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.put(`/admin/providers/${id}/status`, { status: newStatus });
      toast.success(isHi ? 'प्रदाता स्थिति सफलतापूर्वक अपडेट की गई' : 'Provider status updated successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status'));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (selectedProvider) {
        const { password, ...payload } = formData;
        await api.put(`/admin/providers/${selectedProvider._id}`, payload);
        toast.success(isHi ? 'प्रदाता सफलतापूर्वक अपडेट किया गया' : 'Provider updated successfully');
      } else {
        await api.post('/admin/users', { ...formData, role: 'provider' });
        toast.success(isHi ? 'प्रदाता सफलतापूर्वक बनाया गया' : 'Provider created successfully');
      }
      setIsFormOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रदाता सहेजने में विफल' : 'Failed to save provider'));
    }
  };

  const handleDeleteClick = (provider) => {
    setSelectedProvider(provider);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/admin/providers/${selectedProvider._id}`);
      toast.success(isHi ? 'प्रदाता और संबंधित सेवाएं सफलतापूर्वक हटाई गईं' : 'Provider and associated services deleted successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'प्रदाता हटाने में विफल' : 'Failed to delete provider'));
    }
  };

  const columns = [
    { field: 'name', headerName: isHi ? 'नाम' : 'Name', width: '20%' },
    { field: 'mobile', headerName: isHi ? 'मोबाइल' : 'Mobile', width: '15%' },
    { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '15%' },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '15%',
      renderCell: ({ value }) => {
        let bgColor = 'bg-slate-100 text-slate-800';
        if (value === 'active') bgColor = 'bg-emerald-100 text-emerald-800';
        else if (value === 'inactive') bgColor = 'bg-amber-100 text-amber-800';
        else if (value === 'banned') bgColor = 'bg-rose-100 text-rose-800';
        else if (value === 'pending') bgColor = 'bg-blue-100 text-blue-800';

        return (
          <span
            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${bgColor}`}
          >
            {value}
          </span>
        );
      }
    },
    {
      field: 'createdAt',
      headerName: isHi ? 'पंजीकृत' : 'Registered',
      width: '15%',
      renderCell: ({ value }) => (value ? new Date(value).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A'))
    },
    {
      field: 'actions',
      headerName: isHi ? 'त्वरित स्थिति' : 'Quick Status',
      width: '20%',
      renderCell: ({ row }) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row._id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="block py-1 px-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none text-xs font-medium"
        >
          <option value="pending">{isHi ? 'लंबित' : 'Pending'}</option>
          <option value="active">{isHi ? 'सक्रिय (स्वीकृत)' : 'Active (Approve)'}</option>
          <option value="inactive">{isHi ? 'निष्क्रिय (निलंबित)' : 'Inactive (Suspend)'}</option>
          <option value="banned">{isHi ? 'प्रतिबंधित करें' : 'Ban'}</option>
        </select>
      )
    }
  ];

  const filtersConfig = [
    {
      name: 'status',
      label: isHi ? 'स्थिति' : 'Status',
      options: [
        { value: 'all', label: isHi ? 'सभी स्थितियां' : 'All Statuses' },
        { value: 'pending', label: isHi ? 'लंबित' : 'Pending' },
        { value: 'active', label: isHi ? 'सक्रिय' : 'Active' },
        { value: 'inactive', label: isHi ? 'निष्क्रिय' : 'Inactive' },
        { value: 'banned', label: isHi ? 'प्रतिबंधित' : 'Banned' }
      ]
    }
  ];

  return (
    <>
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'सेवा प्रदाता' : 'Service Providers'}
        endpoint="/admin/providers"
        columns={columns}
        filtersConfig={filtersConfig}
        onAdd={handleAddClick}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
      />

      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={viewItem?.name || (isHi ? 'प्रदाता विवरण' : 'Provider Details')}
        subtitle={isHi ? 'सेवा प्रदाता' : 'Service Provider'}
        badge={viewItem?.status}
        onEditClick={() => handleEditClick(viewItem)}
        fields={[
          { label: isHi ? 'नाम' : 'Name', value: viewItem?.name },
          { label: isHi ? 'स्थिति' : 'Status', value: viewItem?.status },
          { label: isHi ? 'ईमेल' : 'Email', value: viewItem?.email, type: 'email' },
          { label: isHi ? 'मोबाइल' : 'Mobile', value: viewItem?.mobile, type: 'phone' },
          { label: isHi ? 'गाँव' : 'Village', value: viewItem?.village },
          { label: isHi ? 'जिला' : 'District', value: viewItem?.district },
          { label: isHi ? 'राज्य' : 'State', value: viewItem?.state },
          {
            label: isHi ? 'पंजीकरण तिथि' : 'Registered On',
            value: viewItem?.createdAt ? new Date(viewItem.createdAt).toLocaleString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')
          }
        ]}
      />

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsFormOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedProvider ? (isHi ? 'सेवा प्रदाता संपादित करें' : 'Edit Service Provider') : (isHi ? 'नया सेवा प्रदाता जोड़ें' : 'Add New Service Provider')}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'प्रदाता का नाम *' : 'Provider Name *'}</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'ईमेल *' : 'Email *'}</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'मोबाइल' : 'Mobile'}</label>
                  <input
                    type="text"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className={inputCls}
                  />
                </div>
                {!selectedProvider && (
                  <div className="sm:col-span-2">
                    <label className={labelCls}>{isHi ? 'पासवर्ड (न्यूनतम 6 अक्षर)' : 'Password (min 6 chars)'}</label>
                    <input
                      type="password"
                      placeholder={isHi ? 'खाली छोड़ने पर डिफ़ॉल्ट: GramSathi@123' : 'Default: GramSathi@123 if blank'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                )}
                <div>
                  <label className={labelCls}>{isHi ? 'गाँव' : 'Village'}</label>
                  <input
                    type="text"
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'जिला' : 'District'}</label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'राज्य' : 'State'}</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'स्थिति' : 'Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="pending">{isHi ? 'लंबित' : 'Pending'}</option>
                    <option value="active">{isHi ? 'सक्रिय' : 'Active'}</option>
                    <option value="inactive">{isHi ? 'निष्क्रिय' : 'Inactive'}</option>
                    <option value="banned">{isHi ? 'प्रतिबंधित' : 'Banned'}</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsFormOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {selectedProvider ? (isHi ? 'परिवर्तन सहेजें' : 'Save Changes') : (isHi ? 'प्रदाता बनाएं' : 'Create Provider')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? 'प्रदाता हटाएं' : 'Delete Provider'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? `क्या आप वाकई सेवा प्रदाता "${selectedProvider?.name}" को स्थायी रूप से हटाना चाहते हैं? इससे उनकी सभी सक्रिय मशीनरी और मजदूर सूचियां भी हट जाएंगी।`
            : `Are you sure you want to permanently delete service provider "${selectedProvider?.name}"? This will also remove all their active machinery and labour listings.`
        }
      />
    </>
  );
};

// ==========================================
// 3. ADMIN BOOKINGS (VIEW / EDIT / DELETE)
// ==========================================

export const AdminBookings = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [kpi, setKpi] = useState({ total: 0, pending: 0, active: 0, completed: 0, revenue: 0 });
  const [formData, setFormData] = useState({
    status: 'pending',
    durationHours: 1,
    totalAmount: 0,
    bookingDate: ''
  });

  const handleBookingsLoaded = (rows, totalCount) => {
    const pending = rows.filter((r) => r.status === 'pending').length;
    const active = rows.filter((r) => r.status === 'accepted' || r.status === 'in_progress').length;
    const completed = rows.filter((r) => r.status === 'completed').length;
    const revenue = rows.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0);
    setKpi({ total: totalCount, pending, active, completed, revenue });
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.put(`/admin/bookings/${id}/status`, { status: newStatus });
      toast.success(isHi ? 'बुकिंग स्थिति सफलतापूर्वक अपडेट की गई' : 'Booking status updated successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'बुकिंग स्थिति अपडेट करने में विफल' : 'Failed to update booking status'));
    }
  };

  const handleEditClick = (booking) => {
    setSelectedBooking(booking);
    setFormData({
      status: booking.status || 'pending',
      durationHours: booking.durationHours || 1,
      totalAmount: booking.totalAmount || 0,
      bookingDate: booking.bookingDate
        ? new Date(booking.bookingDate).toISOString().substring(0, 10)
        : ''
    });
    setIsEditOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/bookings/${selectedBooking._id}`, formData);
      toast.success(isHi ? 'बुकिंग सफलतापूर्वक अपडेट की गई' : 'Booking updated successfully');
      setIsEditOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'बुकिंग अपडेट करने में विफल' : 'Failed to update booking'));
    }
  };

  const handleDeleteClick = (booking) => {
    setSelectedBooking(booking);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/admin/bookings/${selectedBooking._id}`);
      toast.success(isHi ? 'बुकिंग रिकॉर्ड सफलतापूर्वक हटाया गया' : 'Booking record deleted successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'बुकिंग हटाने में विफल' : 'Failed to delete booking'));
    }
  };

  const columns = [
    {
      field: 'user',
      headerName: isHi ? 'ग्राहक का नाम' : 'Customer Name',
      width: '16%',
      renderCell: ({ row }) => row?.user?.name || (isHi ? 'अज्ञात' : 'Unknown')
    },
    {
      field: 'serviceType',
      headerName: isHi ? 'सेवा प्रकार' : 'Service Type',
      width: '12%',
      renderCell: ({ value }) => <span className="capitalize font-medium">{value}</span>
    },
    {
      field: 'bookingDate',
      headerName: isHi ? 'बुकिंग तिथि' : 'Booking Date',
      width: '14%',
      renderCell: ({ value }) => (value ? new Date(value).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A'))
    },
    {
      field: 'durationHours',
      headerName: isHi ? 'अवधि' : 'Duration',
      width: '10%',
      renderCell: ({ value }) => `${value || 0} ${isHi ? 'घंटे' : 'Hrs'}`
    },
    {
      field: 'totalAmount',
      headerName: isHi ? 'राशि' : 'Amount',
      width: '10%',
      renderCell: ({ value }) => `₹${value || 0}`
    },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '14%',
      renderCell: ({ value }) => {
        let bgColor = 'bg-slate-100 text-slate-800';
        if (value === 'completed') bgColor = 'bg-emerald-100 text-emerald-800';
        else if (value === 'cancelled' || value === 'rejected') bgColor = 'bg-rose-100 text-rose-800';
        else if (value === 'pending') bgColor = 'bg-amber-100 text-amber-800';
        else if (value === 'accepted') bgColor = 'bg-sky-100 text-sky-800';
        else if (value === 'in_progress') bgColor = 'bg-blue-100 text-blue-800';

        return (
          <span
            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${bgColor}`}
          >
            {value?.replace('_', ' ')}
          </span>
        );
      }
    },
    {
      field: 'actions',
      headerName: isHi ? 'स्थिति बदलें' : 'Override Status',
      width: '16%',
      renderCell: ({ row }) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row._id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="block py-1 px-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none text-xs font-medium"
        >
          <option value="pending">{isHi ? 'लंबित' : 'Pending'}</option>
          <option value="accepted">{isHi ? 'स्वीकृत' : 'Accepted'}</option>
          <option value="in_progress">{isHi ? 'प्रगति पर' : 'In Progress'}</option>
          <option value="completed">{isHi ? 'पूर्ण' : 'Completed'}</option>
          <option value="cancelled">{isHi ? 'रद्द' : 'Cancelled'}</option>
          <option value="rejected">{isHi ? 'अस्वीकृत' : 'Rejected'}</option>
        </select>
      )
    }
  ];

  const filtersConfig = [
    {
      name: 'status',
      label: isHi ? 'स्थिति' : 'Status',
      options: [
        { value: 'all', label: isHi ? 'सभी स्थितियां' : 'All Statuses' },
        { value: 'pending', label: isHi ? 'लंबित' : 'Pending' },
        { value: 'accepted', label: isHi ? 'स्वीकृत' : 'Accepted' },
        { value: 'in_progress', label: isHi ? 'प्रगति पर' : 'In Progress' },
        { value: 'completed', label: isHi ? 'पूर्ण' : 'Completed' },
        { value: 'cancelled', label: isHi ? 'रद्द' : 'Cancelled' },
        { value: 'rejected', label: isHi ? 'अस्वीकृत' : 'Rejected' }
      ]
    },
    {
      name: 'serviceType',
      label: isHi ? 'सेवा' : 'Service',
      options: [
        { value: 'all', label: isHi ? 'सभी सेवाएं' : 'All Services' },
        { value: 'tractor', label: isHi ? 'ट्रैक्टर' : 'Tractor' },
        { value: 'jcb', label: isHi ? 'जेसीबी' : 'JCB' },
        { value: 'labour', label: isHi ? 'मजदूर' : 'Labour' },
        { value: 'electrician', label: isHi ? 'इलेक्ट्रीशियन' : 'Electrician' },
        { value: 'plumber', label: isHi ? 'प्लंबर' : 'Plumber' }
      ]
    }
  ];

  return (
    <>
      {/* Compact Bookings KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{isHi ? 'कुल बुकिंग' : 'Total Bookings'}</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{kpi.total}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-500">{isHi ? 'लंबित (पृष्ठ)' : 'Pending (Page)'}</p>
          <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">{kpi.pending}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">{isHi ? 'पूर्ण (पृष्ठ)' : 'Completed (Page)'}</p>
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{kpi.completed}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{isHi ? 'पृष्ठ मूल्य' : 'Page Value'}</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">₹{kpi.revenue.toLocaleString('en-IN')}</p>
        </div>
      </div>

      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'बुकिंग' : 'Bookings'}
        endpoint="/admin/bookings"
        columns={columns}
        filtersConfig={filtersConfig}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        onDataLoaded={handleBookingsLoaded}
      />

      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={`${isHi ? 'बुकिंग' : 'Booking'} — ${viewItem?.serviceType?.toUpperCase() || ''}`}
        subtitle={`ID: ${viewItem?._id || ''}`}
        badge={viewItem?.status?.replace('_', ' ')}
        onEditClick={() => handleEditClick(viewItem)}
        fields={[
          { label: isHi ? 'ग्राहक' : 'Customer', value: viewItem?.user?.name || (isHi ? 'अज्ञात' : 'Unknown') },
          { label: isHi ? 'ग्राहक मोबाइल' : 'Customer Mobile', value: viewItem?.user?.mobile, type: 'phone' },
          { label: isHi ? 'सेवा प्रकार' : 'Service Type', value: viewItem?.serviceType },
          {
            label: isHi ? 'बुकिंग तिथि' : 'Booking Date',
            value: viewItem?.bookingDate ? new Date(viewItem.bookingDate).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')
          },
          { label: isHi ? 'अवधि' : 'Duration', value: `${viewItem?.durationHours || 0} ${isHi ? 'घंटे' : 'Hours'}` },
          { label: isHi ? 'कुल राशि' : 'Total Amount', value: `₹${viewItem?.totalAmount || 0}` },
          { label: isHi ? 'स्थिति' : 'Status', value: viewItem?.status?.replace('_', ' ') },
          {
            label: isHi ? 'बनाया गया' : 'Created At',
            value: viewItem?.createdAt ? new Date(viewItem.createdAt).toLocaleString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')
          }
        ]}
      />

      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsEditOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full relative z-10 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{isHi ? 'बुकिंग संपादित करें' : 'Edit Booking'}</h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isHi ? 'स्थिति' : 'Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="pending">{isHi ? 'लंबित' : 'Pending'}</option>
                    <option value="accepted">{isHi ? 'स्वीकृत' : 'Accepted'}</option>
                    <option value="in_progress">{isHi ? 'प्रगति पर' : 'In Progress'}</option>
                    <option value="completed">{isHi ? 'पूर्ण' : 'Completed'}</option>
                    <option value="cancelled">{isHi ? 'रद्द' : 'Cancelled'}</option>
                    <option value="rejected">{isHi ? 'अस्वीकृत' : 'Rejected'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'बुकिंग तिथि' : 'Booking Date'}</label>
                  <input
                    type="date"
                    value={formData.bookingDate}
                    onChange={(e) => setFormData({ ...formData, bookingDate: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'अवधि (घंटे)' : 'Duration (Hours)'}</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.durationHours}
                    onChange={(e) => setFormData({ ...formData, durationHours: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'कुल राशि (₹)' : 'Total Amount (₹)'}</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.totalAmount}
                    onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsEditOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {isHi ? 'परिवर्तन सहेजें' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? 'बुकिंग रिकॉर्ड हटाएं' : 'Delete Booking Record'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? 'क्या आप वाकई इस बुकिंग लॉग को स्थायी रूप से हटाना चाहते हैं? इससे संबंधित सभी टाइमलाइन इतिहास हट जाएगा।'
            : 'Are you sure you want to permanently delete this booking log? This will remove all associated timeline history.'
        }
      />
    </>
  );
};

// ==========================================
// 4. ADMIN SCHEMES (ADD / VIEW / EDIT / DELETE)
// ==========================================

export const AdminSchemes = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const handleSyncLiveSchemes = async () => {
    setSyncingLive(true);
    try {
      const res = await api.post('/schemes/sync', { replaceOld: true });
      toast.success(
        isHi
          ? `लाइव API से ${res.data?.syncedCount || 0} सरकारी योजनाएं सिंक हो गईं`
          : `Synced ${res.data?.syncedCount || 0} live government schemes`
      );
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isHi ? 'लाइव योजनाएं सिंक करने में विफल' : 'Failed to sync live schemes')
      );
    } finally {
      setSyncingLive(false);
    }
  };

  const [formData, setFormData] = useState({
    title: '',
    department: '',
    eligibility: '',
    benefits: '',
    detailsUrl: '',
    deadline: '',
    status: 'active'
  });

  const handleAddClick = () => {
    setSelectedScheme(null);
    setFormData({
      title: '',
      department: '',
      eligibility: '',
      benefits: '',
      detailsUrl: '',
      deadline: '',
      status: 'active'
    });
    setIsFormOpen(true);
  };

  const handleEditClick = (scheme) => {
    setSelectedScheme(scheme);
    setFormData({
      title: scheme.title || '',
      department: scheme.department || '',
      eligibility: scheme.eligibility || '',
      benefits: scheme.benefits || '',
      detailsUrl: scheme.detailsUrl || '',
      deadline: scheme.deadline ? new Date(scheme.deadline).toISOString().substring(0, 10) : '',
      status: scheme.status || 'active'
    });
    setIsFormOpen(true);
  };

  const handleDeleteClick = (scheme) => {
    setSelectedScheme(scheme);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedScheme) {
        await api.put(`/schemes/${selectedScheme._id}`, formData);
        toast.success(isHi ? 'योजना सफलतापूर्वक अपडेट की गई' : 'Scheme updated successfully');
      } else {
        await api.post('/schemes', formData);
        toast.success(isHi ? 'योजना सफलतापूर्वक बनाई गई' : 'Scheme created successfully');
      }
      setIsFormOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'योजना सहेजने में विफल' : 'Failed to save scheme'));
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/schemes/${selectedScheme._id}`);
      toast.success(isHi ? 'योजना सफलतापूर्वक हटाई गई' : 'Scheme deleted successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'योजना हटाने में विफल' : 'Failed to delete scheme'));
    }
  };

  const columns = [
    { field: 'title', headerName: isHi ? 'शीर्षक' : 'Title', width: '32%' },
    { field: 'department', headerName: isHi ? 'विभाग' : 'Department', width: '25%' },
    {
      field: 'deadline',
      headerName: isHi ? 'अंतिम तिथि' : 'Deadline',
      width: '20%',
      renderCell: ({ value }) => (value ? new Date(value).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A'))
    },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '23%',
      renderCell: ({ value }) => (
        <span
          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
            value === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'
          }`}
        >
          {value}
        </span>
      )
    }
  ];

  return (
    <>
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'सरकारी योजनाएं' : 'Government Schemes'}
        endpoint="/schemes"
        columns={columns}
        defaultView="grid"
        onAdd={handleAddClick}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        extraActions={
          <Button
            variant="outline"
            onClick={handleSyncLiveSchemes}
            disabled={syncingLive}
            className="flex items-center gap-1.5 px-3 py-1.5 h-8 text-xs rounded-lg font-semibold border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingLive ? 'animate-spin' : ''}`} />
            {syncingLive
              ? (isHi ? 'सिंक हो रहा है...' : 'Syncing...')
              : (isHi ? 'लाइव API से सिंक करें' : 'Sync Live API')}
          </Button>
        }
        renderCard={(row, actions) => (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate max-w-[70%]">
                  {row.department || (isHi ? 'सरकारी विभाग' : 'Government Dept')}
                </span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    row.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {row.status || 'active'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                {row.title}
              </h4>
              {(row.benefits || row.eligibility) && (
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {row.benefits || row.eligibility}
                </p>
              )}
            </div>
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {row.deadline ? new Date(row.deadline).toLocaleDateString('en-IN') : (isHi ? 'जारी' : 'Ongoing')}
                </span>
                {(row.applicationLink || row.detailsUrl) && (
                  <a
                    href={row.applicationLink || row.detailsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                  >
                    {isHi ? 'पोर्टल' : 'Portal'} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {actions}
            </div>
          </div>
        )}
      />

      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={viewItem?.title || (isHi ? 'योजना विवरण' : 'Scheme Details')}
        subtitle={viewItem?.department}
        badge={viewItem?.status}
        onEditClick={() => handleEditClick(viewItem)}
        fields={[
          { label: isHi ? 'विभाग' : 'Department', value: viewItem?.department },
          {
            label: isHi ? 'अंतिम तिथि' : 'Deadline',
            value: viewItem?.deadline ? new Date(viewItem.deadline).toLocaleDateString() : (isHi ? 'खुला / जारी' : 'Open / Ongoing')
          },
          { label: isHi ? 'पात्रता मानदंड' : 'Eligibility Criteria', value: viewItem?.eligibility, fullWidth: true },
          { label: isHi ? 'मुख्य लाभ' : 'Key Benefits', value: viewItem?.benefits, fullWidth: true },
          { label: isHi ? 'आधिकारिक आवेदन पोर्टल' : 'Official Apply Portal', value: viewItem?.applicationLink || viewItem?.detailsUrl, type: 'url', fullWidth: true }
        ]}
      />

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsFormOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedScheme ? (isHi ? 'सरकारी योजना संपादित करें' : 'Edit Government Scheme') : (isHi ? 'नई सरकारी योजना जोड़ें' : 'Add New Government Scheme')}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleFormSubmit} className="p-4 space-y-2.5 overflow-y-auto">
              <div>
                <label className={labelCls}>{isHi ? 'शीर्षक *' : 'Title *'}</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={inputCls}
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isHi ? 'विभाग *' : 'Department *'}</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'अंतिम तिथि' : 'Deadline Date'}</label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isHi ? 'पात्रता मानदंड' : 'Eligibility Criteria'}</label>
                  <textarea
                    value={formData.eligibility}
                    onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
                    rows={2}
                    className={`${inputCls} resize-none`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'लाभ' : 'Benefits'}</label>
                  <textarea
                    value={formData.benefits}
                    onChange={(e) => setFormData({ ...formData, benefits: e.target.value })}
                    rows={2}
                    className={`${inputCls} resize-none`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isHi ? 'स्थिति' : 'Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="active">{isHi ? 'सक्रिय' : 'Active'}</option>
                    <option value="inactive">{isHi ? 'निष्क्रिय' : 'Inactive'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'आधिकारिक आवेदन लिंक' : 'Official Apply Link'}</label>
                  <input
                    type="url"
                    placeholder="https://"
                    value={formData.detailsUrl}
                    onChange={(e) => setFormData({ ...formData, detailsUrl: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsFormOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {isHi ? 'सहेजें' : 'Save'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? 'सरकारी योजना हटाएं' : 'Delete Government Scheme'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? `क्या आप वाकई योजना "${selectedScheme?.title}" को स्थायी रूप से हटाना चाहते हैं? उपयोगकर्ता इसे बुकमार्क नहीं कर पाएंगे।`
            : `Are you sure you want to permanently delete scheme "${selectedScheme?.title}"? Users will no longer be able to bookmark it.`
        }
      />
    </>
  );
};

// ==========================================
// 5. ADMIN EMERGENCY CONTACTS (ADD / VIEW / EDIT / DELETE)
// ==========================================

export const AdminEmergency = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedContact, setSelectedContact] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const handleSyncLiveSchemes = async () => {
    setSyncingLive(true);
    try {
      const res = await api.post('/schemes/sync', { replaceOld: true });
      toast.success(
        isHi
          ? `लाइव API से ${res.data?.syncedCount || 0} सरकारी योजनाएं सिंक हो गईं`
          : `Synced ${res.data?.syncedCount || 0} live government schemes`
      );
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isHi ? 'लाइव योजनाएं सिंक करने में विफल' : 'Failed to sync live schemes')
      );
    } finally {
      setSyncingLive(false);
    }
  };

  const [formData, setFormData] = useState({
    name: '',
    number: '',
    category: 'Police',
    village: '',
    status: 'active'
  });

  const handleAddClick = () => {
    setSelectedContact(null);
    setFormData({ name: '', number: '', category: 'Police', village: '', status: 'active' });
    setIsFormOpen(true);
  };

  const handleEditClick = (contact) => {
    setSelectedContact(contact);
    setFormData({
      name: contact.name || '',
      number: contact.number || '',
      category: contact.category || 'Police',
      village: contact.village || '',
      status: contact.status || 'active'
    });
    setIsFormOpen(true);
  };

  const handleDeleteClick = (contact) => {
    setSelectedContact(contact);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedContact) {
        await api.put(`/admin/emergency/${selectedContact._id}`, formData);
        toast.success(isHi ? 'संपर्क सफलतापूर्वक अपडेट किया गया' : 'Contact updated successfully');
      } else {
        await api.post('/admin/emergency', formData);
        toast.success(isHi ? 'संपर्क सफलतापूर्वक बनाया गया' : 'Contact created successfully');
      }
      setIsFormOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'संपर्क सहेजने में विफल' : 'Failed to save contact'));
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/admin/emergency/${selectedContact._id}`);
      toast.success(isHi ? 'संपर्क सफलतापूर्वक हटाया गया' : 'Contact deleted successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'संपर्क हटाने में विफल' : 'Failed to delete contact'));
    }
  };

  const columns = [
    { field: 'name', headerName: isHi ? 'संपर्क नाम' : 'Contact Name', width: '30%' },
    { field: 'category', headerName: isHi ? 'श्रेणी' : 'Category', width: '20%' },
    { field: 'number', headerName: isHi ? 'फ़ोन नंबर' : 'Phone Number', width: '20%' },
    { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '15%' },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '15%',
      renderCell: ({ value }) => (
        <span
          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
            value === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'
          }`}
        >
          {value}
        </span>
      )
    }
  ];

  const filtersConfig = [
    {
      name: 'category',
      label: isHi ? 'श्रेणी' : 'Category',
      options: [
        { value: 'all', label: isHi ? 'सभी श्रेणियां' : 'All Categories' },
        { value: 'Police', label: isHi ? 'पुलिस' : 'Police' },
        { value: 'Ambulance', label: isHi ? 'एम्बुलेंस' : 'Ambulance' },
        { value: 'Fire', label: isHi ? 'अग्निशमन' : 'Fire' },
        { value: 'Hospital', label: isHi ? 'अस्पताल' : 'Hospital' },
        { value: 'Disaster Management', label: isHi ? 'आपदा प्रबंधन' : 'Disaster Management' },
        { value: 'Gram Panchayat', label: isHi ? 'ग्राम पंचायत' : 'Gram Panchayat' },
        { value: 'Electricity', label: isHi ? 'बिजली' : 'Electricity' },
        { value: 'Water Supply', label: isHi ? 'जल आपूर्ति' : 'Water Supply' }
      ]
    }
  ];

  return (
    <>
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'आपातकालीन संपर्क' : 'Emergency Contacts'}
        endpoint="/admin/emergency"
        columns={columns}
        filtersConfig={filtersConfig}
        defaultView="grid"
        onAdd={handleAddClick}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        renderCard={(row, actions) => (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400">
                  <ShieldCheck className="w-3 h-3" /> {row.category}
                </span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    row.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {row.status || 'active'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{row.name}</h4>
              <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="w-3 h-3 shrink-0" /> {row.village || (isHi ? 'अखिल भारतीय' : 'All India')}
              </p>
            </div>
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <a
                href={`tel:${row.number}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-100 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> {row.number}
              </a>
              {actions}
            </div>
          </div>
        )}
      />

      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={viewItem?.name || (isHi ? 'आपातकालीन संपर्क' : 'Emergency Contact')}
        subtitle={viewItem?.category}
        badge={viewItem?.status}
        onEditClick={() => handleEditClick(viewItem)}
        fields={[
          { label: isHi ? 'संपर्क नाम' : 'Contact Name', value: viewItem?.name },
          { label: isHi ? 'फ़ोन नंबर' : 'Phone Number', value: viewItem?.number, type: 'phone' },
          { label: isHi ? 'श्रेणी' : 'Category', value: viewItem?.category },
          { label: isHi ? 'गाँव / क्षेत्र' : 'Village / Area', value: viewItem?.village || (isHi ? 'अखिल भारतीय' : 'All India') }
        ]}
      />

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsFormOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full relative z-10 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedContact ? (isHi ? 'आपातकालीन संपर्क संपादित करें' : 'Edit Emergency Contact') : (isHi ? 'आपातकालीन संपर्क जोड़ें' : 'Add Emergency Contact')}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleFormSubmit} className="p-4 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isHi ? 'नाम *' : 'Name *'}</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'फ़ोन नंबर *' : 'Phone Number *'}</label>
                  <input
                    type="text"
                    value={formData.number}
                    onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'श्रेणी' : 'Category'}</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={inputCls}
                  >
                    <option value="Police">{isHi ? 'पुलिस' : 'Police'}</option>
                    <option value="Ambulance">{isHi ? 'एम्बुलेंस' : 'Ambulance'}</option>
                    <option value="Fire">{isHi ? 'अग्निशमन विभाग' : 'Fire Department'}</option>
                    <option value="Hospital">{isHi ? 'अस्पताल/क्लिनिक' : 'Hospital/Clinic'}</option>
                    <option value="Disaster Management">{isHi ? 'आपदा प्रबंधन' : 'Disaster Management'}</option>
                    <option value="Gram Panchayat">{isHi ? 'ग्राम पंचायत' : 'Gram Panchayat'}</option>
                    <option value="Electricity">{isHi ? 'बिजली विभाग' : 'Electricity Dept'}</option>
                    <option value="Water Supply">{isHi ? 'जल आपूर्ति विभाग' : 'Water Supply Dept'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'स्थिति' : 'Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="active">{isHi ? 'सक्रिय' : 'Active'}</option>
                    <option value="inactive">{isHi ? 'निष्क्रिय' : 'Inactive'}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>{isHi ? 'गाँव / क्षेत्र' : 'Village / Area'}</label>
                <input
                  type="text"
                  placeholder={isHi ? 'उदा. अखिल भारतीय, स्थानीय गाँव' : 'e.g. All India, Local village'}
                  value={formData.village}
                  onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsFormOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {isHi ? 'सहेजें' : 'Save'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? 'आपातकालीन संपर्क हटाएं' : 'Delete Emergency Contact'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? `क्या आप वाकई आपातकालीन संपर्क "${selectedContact?.name}" को स्थायी रूप से हटाना चाहते हैं?`
            : `Are you sure you want to permanently delete emergency contact "${selectedContact?.name}"?`
        }
      />
    </>
  );
};

// ==========================================
// 6. ADMIN LOST & FOUND (ADD / VIEW / EDIT / DELETE)
// ==========================================

export const AdminLostFound = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedItem, setSelectedItem] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const handleSyncLiveSchemes = async () => {
    setSyncingLive(true);
    try {
      const res = await api.post('/schemes/sync', { replaceOld: true });
      toast.success(
        isHi
          ? `लाइव API से ${res.data?.syncedCount || 0} सरकारी योजनाएं सिंक हो गईं`
          : `Synced ${res.data?.syncedCount || 0} live government schemes`
      );
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isHi ? 'लाइव योजनाएं सिंक करने में विफल' : 'Failed to sync live schemes')
      );
    } finally {
      setSyncingLive(false);
    }
  };

  const emptyForm = {
    title: '',
    type: 'lost',
    location: '',
    contactName: '',
    contactNumber: '',
    description: '',
    status: 'open'
  };
  const [formData, setFormData] = useState(emptyForm);

  const handleAddClick = () => {
    setSelectedItem(null);
    setFormData(emptyForm);
    setIsFormOpen(true);
  };

  const handleEditClick = (item) => {
    setSelectedItem(item);
    setFormData({
      title: item.title || '',
      type: item.type || 'lost',
      location: item.location || '',
      contactName: item.contactName || '',
      contactNumber: item.contactNumber || '',
      description: item.description || '',
      status: item.status || 'open'
    });
    setIsFormOpen(true);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.put(`/admin/lost-found/${id}`, { status: newStatus });
      toast.success(isHi ? 'रिपोर्ट स्थिति सफलतापूर्वक अपडेट की गई' : 'Report status updated successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'रिपोर्ट स्थिति अपडेट करने में विफल' : 'Failed to update report status'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedItem) {
        await api.put(`/admin/lost-found/${selectedItem._id}`, formData);
        toast.success(isHi ? 'रिपोर्ट सफलतापूर्वक अपडेट की गई' : 'Report updated successfully');
      } else {
        await api.post('/admin/lost-found', formData);
        toast.success(isHi ? 'रिपोर्ट सफलतापूर्वक बनाई गई' : 'Report created successfully');
      }
      setIsFormOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'रिपोर्ट सहेजने में विफल' : 'Failed to save report'));
    }
  };

  const handleDeleteClick = (item) => {
    setSelectedItem(item);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/admin/lost-found/${selectedItem._id}`);
      toast.success(isHi ? 'रिपोर्ट सफलतापूर्वक हटाई गई' : 'Report deleted successfully');
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? 'रिपोर्ट हटाने में विफल' : 'Failed to delete report'));
    }
  };

  const columns = [
    { field: 'title', headerName: isHi ? 'वस्तु का शीर्षक' : 'Item Title', width: '24%' },
    {
      field: 'type',
      headerName: isHi ? 'प्रकार' : 'Type',
      width: '10%',
      renderCell: ({ value }) => (
        <span
          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
            value === 'lost' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {value === 'lost' ? (isHi ? 'खोया' : 'lost') : (isHi ? 'पाया' : 'found')}
        </span>
      )
    },
    { field: 'location', headerName: isHi ? 'स्थान' : 'Location', width: '20%' },
    { field: 'contactName', headerName: isHi ? 'रिपोर्टर' : 'Reporter', width: '16%' },
    {
      field: 'status',
      headerName: isHi ? 'स्थिति' : 'Status',
      width: '15%',
      renderCell: ({ row, value }) => (
        <select
          value={value}
          onChange={(e) => handleStatusChange(row._id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="block py-1 px-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg text-xs font-medium"
        >
          <option value="open">{isHi ? 'खुला' : 'Open'}</option>
          <option value="resolved">{isHi ? 'हल किया गया' : 'Resolved'}</option>
        </select>
      )
    },
    {
      field: 'createdAt',
      headerName: isHi ? 'रिपोर्ट तिथि' : 'Reported Date',
      width: '15%',
      renderCell: ({ value }) => (value ? new Date(value).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A'))
    }
  ];

  const filtersConfig = [
    {
      name: 'type',
      label: isHi ? 'प्रकार' : 'Type',
      options: [
        { value: 'all', label: isHi ? 'सभी' : 'All' },
        { value: 'lost', label: isHi ? 'खोया' : 'Lost' },
        { value: 'found', label: isHi ? 'पाया' : 'Found' }
      ]
    },
    {
      name: 'status',
      label: isHi ? 'स्थिति' : 'Status',
      options: [
        { value: 'all', label: isHi ? 'सभी' : 'All' },
        { value: 'open', label: isHi ? 'खुला' : 'Open' },
        { value: 'resolved', label: isHi ? 'हल किया गया' : 'Resolved' }
      ]
    }
  ];

  return (
    <>
      <GenericAdminTable
        ref={tableRef}
        title={isHi ? 'खोया और पाया वस्तुएं' : 'Lost & Found Items'}
        endpoint="/admin/lost-found"
        columns={columns}
        filtersConfig={filtersConfig}
        defaultView="grid"
        onAdd={handleAddClick}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        renderCard={(row, actions) => (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    row.type === 'lost'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                  }`}
                >
                  {row.type === 'lost' ? (isHi ? 'खोया' : 'lost') : (isHi ? 'पाया' : 'found')}
                </span>
                <select
                  value={row.status}
                  onChange={(e) => handleStatusChange(row._id, e.target.value)}
                  className="py-0.5 px-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-md text-[11px] font-semibold focus:outline-none"
                >
                  <option value="open">{isHi ? 'खुला' : 'Open'}</option>
                  <option value="resolved">{isHi ? 'हल किया गया' : 'Resolved'}</option>
                </select>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{row.title}</h4>
              <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="w-3 h-3 shrink-0" /> {row.location || (isHi ? 'उपलब्ध नहीं' : 'N/A')}
              </p>
              {row.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{row.description}</p>
              )}
            </div>
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                <span className="font-semibold text-slate-700 dark:text-slate-200">{row.contactName || (isHi ? 'रिपोर्टर' : 'Reporter')}</span>
                {row.contactNumber && (
                  <a href={`tel:${row.contactNumber}`} className="ml-1.5 text-emerald-600 dark:text-emerald-400 hover:underline">
                    {row.contactNumber}
                  </a>
                )}
              </div>
              {actions}
            </div>
          </div>
        )}
      />

      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={viewItem?.title || (isHi ? 'खोया और पाया रिपोर्ट' : 'Lost & Found Report')}
        subtitle={viewItem?.location}
        badge={`${viewItem?.type || ''} · ${viewItem?.status || ''}`}
        onEditClick={() => handleEditClick(viewItem)}
        fields={[
          { label: isHi ? 'प्रकार' : 'Type', value: viewItem?.type?.toUpperCase() },
          { label: isHi ? 'स्थिति' : 'Status', value: viewItem?.status?.toUpperCase() },
          { label: isHi ? 'स्थान' : 'Location', value: viewItem?.location },
          { label: isHi ? 'रिपोर्टर का नाम' : 'Reporter Name', value: viewItem?.contactName },
          { label: isHi ? 'संपर्क नंबर' : 'Contact Number', value: viewItem?.contactNumber, type: 'phone' },
          {
            label: isHi ? 'रिपोर्ट तिथि' : 'Reported On',
            value: viewItem?.createdAt ? new Date(viewItem.createdAt).toLocaleString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')
          },
          { label: isHi ? 'विवरण' : 'Description', value: viewItem?.description, fullWidth: true }
        ]}
      />

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsFormOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedItem ? (isHi ? 'खोया और पाया रिपोर्ट संपादित करें' : 'Edit Lost & Found Report') : (isHi ? 'खोया और पाया रिपोर्ट जोड़ें' : 'Add Lost & Found Report')}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleFormSubmit} className="p-4 space-y-2.5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'वस्तु का शीर्षक *' : 'Item Title *'}</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'रिपोर्ट प्रकार' : 'Report Type'}</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className={inputCls}
                  >
                    <option value="lost">{isHi ? 'खोया' : 'Lost'}</option>
                    <option value="found">{isHi ? 'पाया' : 'Found'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'स्थिति' : 'Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="open">{isHi ? 'खुला' : 'Open'}</option>
                    <option value="resolved">{isHi ? 'हल किया गया' : 'Resolved'}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'स्थान *' : 'Location *'}</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'रिपोर्टर का नाम' : 'Reporter Name'}</label>
                  <input
                    type="text"
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'संपर्क नंबर' : 'Contact Number'}</label>
                  <input
                    type="text"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>{isHi ? 'विवरण' : 'Description'}</label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className={`${inputCls} resize-none`}
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsFormOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {isHi ? 'रिपोर्ट सहेजें' : 'Save Report'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? 'खोया और पाया रिपोर्ट हटाएं' : 'Delete Lost & Found Report'}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? `क्या आप वाकई "${selectedItem?.title}" की रिपोर्ट को स्थायी रूप से हटाना चाहते हैं?`
            : `Are you sure you want to permanently delete the report for "${selectedItem?.title}"?`
        }
      />
    </>
  );
};

// ==========================================
// 7. REUSABLE SERVICE LISTINGS CRUD ENGINE
//    (TRACTORS, JCB, LABOUR, ELECTRICIAN, PLUMBER)
// ==========================================

const AdminServiceCrudPage = ({ title, singular, endpoint, columns, fieldsSchema }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const tableRef = useRef();
  const [selectedItem, setSelectedItem] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const handleSyncLiveSchemes = async () => {
    setSyncingLive(true);
    try {
      const res = await api.post('/schemes/sync', { replaceOld: true });
      toast.success(
        isHi
          ? `लाइव API से ${res.data?.syncedCount || 0} सरकारी योजनाएं सिंक हो गईं`
          : `Synced ${res.data?.syncedCount || 0} live government schemes`
      );
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isHi ? 'लाइव योजनाएं सिंक करने में विफल' : 'Failed to sync live schemes')
      );
    } finally {
      setSyncingLive(false);
    }
  };

  const buildEmpty = () => {
    const obj = {
      village: '',
      block: '',
      district: '',
      state: '',
      isAvailable: true,
      status: 'approved'
    };
    fieldsSchema.forEach((f) => {
      obj[f.name] = f.defaultValue ?? '';
    });
    return obj;
  };

  const [formData, setFormData] = useState(buildEmpty);

  const handleAddClick = () => {
    setSelectedItem(null);
    setFormData(buildEmpty());
    setIsFormOpen(true);
  };

  const handleEditClick = (item) => {
    setSelectedItem(item);
    const next = {
      village: item.village || '',
      block: item.block || '',
      district: item.district || '',
      state: item.state || '',
      isAvailable: item.isAvailable ?? true,
      status: item.status || 'approved'
    };
    fieldsSchema.forEach((f) => {
      next[f.name] = item[f.name] ?? f.defaultValue ?? '';
    });
    setFormData(next);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (item) => {
    setSelectedItem(item);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      fieldsSchema.forEach((f) => {
        if (f.type === 'number' && payload[f.name] !== '') {
          payload[f.name] = Number(payload[f.name]);
        }
      });

      if (selectedItem) {
        await api.put(`${endpoint}/${selectedItem._id}`, payload);
        toast.success(isHi ? `${singular} सफलतापूर्वक अपडेट किया गया` : `${singular} updated successfully`);
      } else {
        await api.post(endpoint, payload);
        toast.success(isHi ? `${singular} सफलतापूर्वक जोड़ा गया` : `${singular} added successfully`);
      }
      setIsFormOpen(false);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? `${singular} सहेजने में विफल` : `Failed to save ${singular.toLowerCase()}`));
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`${endpoint}/${selectedItem._id}`);
      toast.success(isHi ? `${singular} सफलतापूर्वक हटाया गया` : `${singular} deleted successfully`);
      tableRef.current?.refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHi ? `${singular} हटाने में विफल` : `Failed to delete ${singular.toLowerCase()}`));
    }
  };

  const ownerInfo = viewItem?.owner || viewItem?.user;

  return (
    <>
      <GenericAdminTable
        ref={tableRef}
        title={title}
        endpoint={endpoint}
        columns={columns}
        defaultView="grid"
        onAdd={handleAddClick}
        onView={setViewItem}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        renderCard={(row, actions) => {
          const primaryTitle =
            row.tractorType ||
            row.jcbType ||
            row.specialization ||
            (row.skillType ? `${row.skillType.charAt(0).toUpperCase() + row.skillType.slice(1)} ${isHi ? 'मजदूर' : 'Labour'}` : singular);
          const rateLabel =
            row.ratePerHour !== undefined
              ? `₹${row.ratePerHour}/hr`
              : row.dailyRate !== undefined
              ? `₹${row.dailyRate}/day`
              : row.visitCharge !== undefined
              ? `₹${row.visitCharge}/visit`
              : null;
          const locationText = [row.village, row.district].filter(Boolean).join(', ') || (isHi ? 'स्थान उपलब्ध नहीं' : 'Location N/A');

          return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{primaryTitle}</h4>
                    {row.brand && (
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">{row.brand}</p>
                    )}
                  </div>
                  {rateLabel && (
                    <span className="inline-flex px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 shrink-0">
                      {rateLabel}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" /> {locationText}
                  </span>
                  {row.experienceYears !== undefined && (
                    <span className="text-[11px] text-slate-400">· {row.experienceYears} {isHi ? 'वर्ष अनुभव' : 'Yrs exp'}</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      row.isAvailable
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${row.isAvailable ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {row.isAvailable ? (isHi ? 'उपलब्ध' : 'Available') : (isHi ? 'अनुपलब्ध' : 'Unavailable')}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {row.rating || '0'}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 truncate">
                  {(row.owner || row.user)?.name || (isHi ? 'एडमिन द्वारा सूचीबद्ध' : 'Admin Listed')}
                </span>
                {actions}
              </div>
            </div>
          );
        }}
      />

      {/* View Modal */}
      <DetailViewModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={isHi ? `${singular} विवरण` : `${singular} Details`}
        subtitle={[viewItem?.village, viewItem?.district, viewItem?.state].filter(Boolean).join(', ')}
        badge={viewItem?.status || (viewItem?.isAvailable ? (isHi ? 'उपलब्ध' : 'Available') : (isHi ? 'अनुपलब्ध' : 'Unavailable'))}
        onEditClick={() => handleEditClick(viewItem)}
        fields={[
          ...fieldsSchema.map((f) => ({
            label: f.label,
            value:
              f.prefix && viewItem?.[f.name] !== undefined
                ? `${f.prefix}${viewItem[f.name]}`
                : f.suffix && viewItem?.[f.name] !== undefined
                ? `${viewItem[f.name]} ${f.suffix}`
                : viewItem?.[f.name]
          })),
          { label: isHi ? 'उपलब्धता' : 'Availability', value: viewItem?.isAvailable ? (isHi ? 'उपलब्ध' : 'Available') : (isHi ? 'उपलब्ध नहीं' : 'Not Available') },
          { label: isHi ? 'स्वीकृति स्थिति' : 'Approval Status', value: viewItem?.status?.toUpperCase() || 'APPROVED' },
          { label: isHi ? 'गाँव' : 'Village', value: viewItem?.village },
          { label: isHi ? 'ब्लॉक' : 'Block', value: viewItem?.block },
          { label: isHi ? 'जिला' : 'District', value: viewItem?.district },
          { label: isHi ? 'राज्य' : 'State', value: viewItem?.state },
          ...(ownerInfo
            ? [
                { label: isHi ? 'प्रदाता नाम' : 'Provider Name', value: ownerInfo.name },
                { label: isHi ? 'प्रदाता मोबाइल' : 'Provider Mobile', value: ownerInfo.mobile, type: 'phone' }
              ]
            : []),
          {
            label: isHi ? 'रेटिंग' : 'Rating',
            value: viewItem?.rating ? `★ ${viewItem.rating}` : (isHi ? 'अभी कोई रेटिंग नहीं' : 'No ratings yet')
          },
          {
            label: isHi ? 'सूचीबद्ध तिथि' : 'Listed On',
            value: viewItem?.createdAt ? new Date(viewItem.createdAt).toLocaleDateString() : (isHi ? 'उपलब्ध नहीं' : 'N/A')
          }
        ]}
      />

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setIsFormOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full relative z-10 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedItem ? (isHi ? `${singular} संपादित करें` : `Edit ${singular}`) : (isHi ? `नया ${singular} जोड़ें` : `Add New ${singular}`)}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleFormSubmit} className="p-4 space-y-2.5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fieldsSchema.map((f) => (
                  <div key={f.name} className={f.fullWidth ? 'sm:col-span-2' : ''}>
                    <label className={labelCls}>
                      {f.label} {f.required ? '*' : ''}
                    </label>
                    {f.type === 'select' ? (
                      <select
                        value={formData[f.name]}
                        onChange={(e) => setFormData({ ...formData, [f.name]: e.target.value })}
                        className={inputCls}
                        required={f.required}
                      >
                        {f.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.type || 'text'}
                        min={f.type === 'number' ? '0' : undefined}
                        placeholder={f.placeholder || ''}
                        value={formData[f.name]}
                        onChange={(e) => setFormData({ ...formData, [f.name]: e.target.value })}
                        className={inputCls}
                        required={f.required}
                      />
                    )}
                  </div>
                ))}

                <div>
                  <label className={labelCls}>{isHi ? 'गाँव *' : 'Village *'}</label>
                  <input
                    type="text"
                    placeholder={isHi ? 'उदा. रामपुर' : 'e.g. Rampur'}
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'ब्लॉक' : 'Block'}</label>
                  <input
                    type="text"
                    value={formData.block}
                    onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'जिला' : 'District'}</label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'राज्य' : 'State'}</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'स्वीकृति स्थिति' : 'Approval Status'}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="approved">{isHi ? 'स्वीकृत' : 'Approved'}</option>
                    <option value="pending">{isHi ? 'लंबित' : 'Pending'}</option>
                    <option value="rejected">{isHi ? 'अस्वीकृत' : 'Rejected'}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{isHi ? 'उपलब्धता' : 'Availability'}</label>
                  <select
                    value={String(formData.isAvailable)}
                    onChange={(e) => setFormData({ ...formData, isAvailable: e.target.value === 'true' })}
                    className={inputCls}
                  >
                    <option value="true">{isHi ? 'उपलब्ध' : 'Available'}</option>
                    <option value="false">{isHi ? 'अनुपलब्ध' : 'Unavailable'}</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" onClick={() => setIsFormOpen(false)} variant="cancel" size="sm">
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
                <Button type="submit" variant="save" size="sm">
                  {selectedItem ? (isHi ? 'परिवर्तन सहेजें' : 'Save Changes') : (isHi ? `${singular} जोड़ें` : `Add ${singular}`)}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={isHi ? `${singular} हटाएं` : `Delete ${singular}`}
        confirmText={isHi ? 'हटाएं' : 'Delete'}
        message={
          isHi
            ? `क्या आप वाकई "${selectedItem?.village || 'N/A'}" में इस ${singular} सूची को स्थायी रूप से हटाना चाहते हैं?`
            : `Are you sure you want to permanently delete this ${singular.toLowerCase()} listing in "${selectedItem?.village || 'N/A'}"?`
        }
      />
    </>
  );
};

// ==========================================
// 8. THE 5 SERVICE LISTING TABLES (FULL CRUD)
// ==========================================

const AvailBadge = ({ value }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  return value ? (
    <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
      {isHi ? 'हाँ' : 'Yes'}
    </span>
  ) : (
    <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500">
      {isHi ? 'नहीं' : 'No'}
    </span>
  );
};

const availCell = ({ value }) => <AvailBadge value={value} />;

export const AdminTractors = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  return (
    <AdminServiceCrudPage
      title={isHi ? 'ट्रैक्टर मशीनरी सूचियां' : 'Tractor Machinery Listings'}
      singular={isHi ? 'ट्रैक्टर' : 'Tractor'}
      endpoint="/tractor"
      columns={[
        { field: 'tractorType', headerName: isHi ? 'ट्रैक्टर मॉडल' : 'Tractor Model', width: '24%' },
        { field: 'brand', headerName: isHi ? 'ब्रांड' : 'Brand', width: '18%' },
        { field: 'ratePerHour', headerName: isHi ? 'दर / घंटा' : 'Rate / Hr', width: '15%', renderCell: ({ value }) => `₹${value || 0}` },
        { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '23%' },
        { field: 'isAvailable', headerName: isHi ? 'उपलब्ध' : 'Available', width: '20%', renderCell: availCell }
      ]}
      fieldsSchema={[
        { name: 'tractorType', label: isHi ? 'ट्रैक्टर प्रकार / मॉडल' : 'Tractor Type / Model', required: true, placeholder: isHi ? 'उदा. 50 HP रोटावेटर' : 'e.g. 50 HP Rotavator' },
        { name: 'brand', label: isHi ? 'ब्रांड' : 'Brand', placeholder: isHi ? 'उदा. महिंद्रा, स्वराज' : 'e.g. Mahindra, Swaraj' },
        { name: 'ratePerHour', label: isHi ? 'प्रति घंटा दर (₹)' : 'Rate Per Hour (₹)', type: 'number', required: true, prefix: '₹', placeholder: '800' }
      ]}
    />
  );
};

export const AdminJCB = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  return (
    <AdminServiceCrudPage
      title={isHi ? 'जेसीबी भारी मशीनरी सूचियां' : 'JCB Heavy Machinery Listings'}
      singular={isHi ? 'जेसीबी' : 'JCB'}
      endpoint="/jcb"
      columns={[
        { field: 'jcbType', headerName: isHi ? 'जेसीबी प्रकार' : 'JCB Type', width: '25%' },
        { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '25%' },
        { field: 'ratePerHour', headerName: isHi ? 'दर / घंटा' : 'Rate / Hr', width: '18%', renderCell: ({ value }) => `₹${value || 0}` },
        { field: 'rating', headerName: isHi ? 'रेटिंग' : 'Rating', width: '14%', renderCell: ({ value }) => `★ ${value || '0'}` },
        { field: 'isAvailable', headerName: isHi ? 'उपलब्ध' : 'Available', width: '18%', renderCell: availCell }
      ]}
      fieldsSchema={[
        { name: 'jcbType', label: isHi ? 'जेसीबी मॉडल / प्रकार' : 'JCB Model / Type', required: true, placeholder: isHi ? 'उदा. JCB 3DX बैकहो' : 'e.g. JCB 3DX Backhoe' },
        { name: 'ratePerHour', label: isHi ? 'प्रति घंटा दर (₹)' : 'Rate Per Hour (₹)', type: 'number', required: true, prefix: '₹', placeholder: '1200' }
      ]}
    />
  );
};

export const AdminLabour = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  return (
    <AdminServiceCrudPage
      title={isHi ? 'मजदूर प्रोफ़ाइल' : 'Labour Profiles'}
      singular={isHi ? 'मजदूर प्रोफ़ाइल' : 'Labour Profile'}
      endpoint="/labour"
      columns={[
        { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '25%' },
        {
          field: 'skillType',
          headerName: isHi ? 'कौशल स्तर' : 'Skill Level',
          width: '25%',
          renderCell: ({ value }) => <span className="capitalize font-medium">{value || (isHi ? 'उपलब्ध नहीं' : 'N/A')}</span>
        },
        { field: 'dailyRate', headerName: isHi ? 'दैनिक दर' : 'Daily Rate', width: '20%', renderCell: ({ value }) => `₹${value || 0}` },
        { field: 'experienceYears', headerName: isHi ? 'अनुभव' : 'Exp.', width: '12%', renderCell: ({ value }) => `${value || 0} ${isHi ? 'वर्ष' : 'Yrs'}` },
        { field: 'isAvailable', headerName: isHi ? 'उपलब्ध' : 'Available', width: '18%', renderCell: availCell }
      ]}
      fieldsSchema={[
        {
          name: 'skillType',
          label: isHi ? 'कौशल प्रकार' : 'Skill Type',
          type: 'select',
          required: true,
          defaultValue: 'skilled',
          options: [
            { value: 'skilled', label: isHi ? 'कुशल' : 'Skilled' },
            { value: 'semi-skilled', label: isHi ? 'अर्ध-कुशल' : 'Semi-Skilled' },
            { value: 'unskilled', label: isHi ? 'अकुशल' : 'Unskilled' }
          ]
        },
        { name: 'dailyRate', label: isHi ? 'दैनिक दर (₹)' : 'Daily Rate (₹)', type: 'number', required: true, prefix: '₹', placeholder: '500' },
        { name: 'experienceYears', label: isHi ? 'अनुभव (वर्ष)' : 'Experience (Years)', type: 'number', suffix: isHi ? 'वर्ष' : 'Years', defaultValue: 0 }
      ]}
    />
  );
};

export const AdminElectrician = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  return (
    <AdminServiceCrudPage
      title={isHi ? 'इलेक्ट्रीशियन प्रोफ़ाइल' : 'Electrician Profiles'}
      singular={isHi ? 'इलेक्ट्रीशियन' : 'Electrician'}
      endpoint="/electrician"
      columns={[
        { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '25%' },
        { field: 'specialization', headerName: isHi ? 'विशेषज्ञता' : 'Specialization', width: '25%', renderCell: ({ value }) => value || (isHi ? 'सामान्य' : 'General') },
        { field: 'visitCharge', headerName: isHi ? 'विज़िट शुल्क' : 'Callout Fee', width: '18%', renderCell: ({ value }) => `₹${value || 0}` },
        { field: 'experienceYears', headerName: isHi ? 'अनुभव' : 'Experience', width: '14%', renderCell: ({ value }) => `${value || 0} ${isHi ? 'वर्ष' : 'Yrs'}` },
        { field: 'isAvailable', headerName: isHi ? 'उपलब्ध' : 'Available', width: '18%', renderCell: availCell }
      ]}
      fieldsSchema={[
        { name: 'specialization', label: isHi ? 'विशेषज्ञता' : 'Specialization', placeholder: isHi ? 'उदा. घर की वायरिंग, मोटर मरम्मत' : 'e.g. House Wiring, Motor Repair' },
        { name: 'visitCharge', label: isHi ? 'विज़िट शुल्क (₹)' : 'Visit Charge (₹)', type: 'number', required: true, prefix: '₹', placeholder: '200' },
        { name: 'experienceYears', label: isHi ? 'अनुभव (वर्ष)' : 'Experience (Years)', type: 'number', suffix: isHi ? 'वर्ष' : 'Years', defaultValue: 0 }
      ]}
    />
  );
};

export const AdminPlumber = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  return (
    <AdminServiceCrudPage
      title={isHi ? 'प्लंबर प्रोफ़ाइल' : 'Plumber Profiles'}
      singular={isHi ? 'प्लंबर' : 'Plumber'}
      endpoint="/plumber"
      columns={[
        { field: 'village', headerName: isHi ? 'गाँव' : 'Village', width: '25%' },
        { field: 'specialization', headerName: isHi ? 'विशेषज्ञता' : 'Specialization', width: '25%', renderCell: ({ value }) => value || (isHi ? 'सामान्य' : 'General') },
        { field: 'visitCharge', headerName: isHi ? 'विज़िट शुल्क' : 'Callout Fee', width: '18%', renderCell: ({ value }) => `₹${value || 0}` },
        { field: 'experienceYears', headerName: isHi ? 'अनुभव' : 'Experience', width: '14%', renderCell: ({ value }) => `${value || 0} ${isHi ? 'वर्ष' : 'Yrs'}` },
        { field: 'isAvailable', headerName: isHi ? 'उपलब्ध' : 'Available', width: '18%', renderCell: availCell }
      ]}
      fieldsSchema={[
        { name: 'specialization', label: isHi ? 'विशेषज्ञता' : 'Specialization', placeholder: isHi ? 'उदा. बोरवेल, पाइप फिटिंग' : 'e.g. Borewell, Pipe Fitting' },
        { name: 'visitCharge', label: isHi ? 'विज़िट शुल्क (₹)' : 'Visit Charge (₹)', type: 'number', required: true, prefix: '₹', placeholder: '200' },
        { name: 'experienceYears', label: isHi ? 'अनुभव (वर्ष)' : 'Experience (Years)', type: 'number', suffix: isHi ? 'वर्ष' : 'Years', defaultValue: 0 }
      ]}
    />
  );
};
