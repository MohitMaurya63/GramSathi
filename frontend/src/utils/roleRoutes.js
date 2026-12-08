export const ROLE_HOME_ROUTES = {
  super_admin: '/admin/dashboard',
  admin: '/admin/dashboard',
  state_admin: '/state-panel',
  district_admin: '/district-panel',
  block_admin: '/block-panel',
  panchayat_admin: '/panchayat-panel',
  sachiv: '/panchayat-panel',
  ward_member: '/ward-panel',
  lekhpal: '/lekhpal-panel',
  csc_operator: '/csc-panel',
  krishi_expert: '/krishi-panel',
  health_worker: '/health-panel',
  provider: '/provider/dashboard',
  user: '/',
};

export const getRoleHomeRoute = (role) => ROLE_HOME_ROUTES[role] || '/';
