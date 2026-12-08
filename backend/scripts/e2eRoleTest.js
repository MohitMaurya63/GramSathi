const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../src/app');
const User = require('../src/models/User');
const Tractor = require('../src/models/Tractor');
const Booking = require('../src/models/Booking');
const KisanKhata = require('../src/models/KisanKhata');
const PanchayatComplaint = require('../src/models/PanchayatComplaint');
const CitizenServiceLog = require('../src/models/CitizenServiceLog');

let BASE_URL = process.env.TEST_BASE_URL || '';

const results = [];
const assertTest = (name, passed, detail = '') => {
  results.push({ name, passed, detail });
  const icon = passed ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${name}${detail ? ` — ${detail}` : ''}`);
};

const apiCall = async (endpoint, { method = 'GET', token, body } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch { }
  return { status: res.status, data };
};

async function runE2E() {
  const createdIds = {
    users: [],
    tractors: [],
    bookings: [],
    khata: [],
    complaints: [],
  };

  let server = null;
  try {
    await mongoose.connect(process.env.MONGO_URI);
    if (!BASE_URL) {
      await new Promise((resolve) => {
        server = app.listen(0, () => {
          BASE_URL = `http://127.0.0.1:${server.address().port}/api`;
          resolve();
        });
      });
    }
    console.log(`Connected to MongoDB & testing against ${BASE_URL}\n`);

    const suffix = Date.now();
    const makeUser = async (role, extra = {}) => {
      const u = await User.create({
        name: `E2E ${role}`,
        email: `e2e_${role}_${suffix}@gramsathi.test`,
        password: 'TestPassword@123',
        role,
        state: 'Uttar Pradesh',
        district: 'Gonda',
        village: 'TestGaonA',
        wardNumber: 'Ward 1',
        ...extra,
      });
      createdIds.users.push(u._id);
      const token = jwt.sign({ userId: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
      return { user: u, token };
    };

    const customer = await makeUser('user');
    const customer2 = await makeUser('user', { email: `e2e_user2_${suffix}@gramsathi.test` });
    const provider = await makeUser('provider');
    const wardMemberA = await makeUser('ward_member', { village: 'TestGaonA' });
    const sachivA = await makeUser('sachiv', { village: 'TestGaonA' });
    const pradhanA = await makeUser('panchayat_admin', { village: 'TestGaonA' });
    const districtAdmin = await makeUser('district_admin', { district: 'Gonda' });
    const admin = await makeUser('admin');
    const superAdmin = await makeUser('super_admin');

    // ── 1. PUBLIC ENDPOINTS ──
    const health = await apiCall('/health');
    assertTest('Public GET /health', health.status === 200 && health.data?.status === 'OK');

    const schemes = await apiCall('/schemes?limit=10');
    assertTest('Public GET /schemes', schemes.status === 200 && Array.isArray(schemes.data?.data), `${schemes.data?.data?.length || 0} schemes`);

    const crops = await apiCall('/ai/crops');
    assertTest('Public GET /ai/crops', crops.status === 200 && (crops.data?.total || 0) > 0, `${crops.data?.total || 0} crops (${crops.data?.source})`);

    const mandi = await apiCall('/dashboard/mandi?state=Uttar%20Pradesh&crop=Wheat');
    assertTest('Public GET /dashboard/mandi (UP Wheat)', mandi.status === 200 && Array.isArray(mandi.data?.data), `${mandi.data?.data?.length || 0} rows`);

    const news = await apiCall('/news/district?district=Lucknow&state=Uttar%20Pradesh&limit=4');
    assertTest('Public GET /news/district', news.status === 200 && Array.isArray(news.data?.data), `${news.data?.data?.length || 0} articles`);

    const meta = await apiCall('/complaints/meta?state=Uttar%20Pradesh&district=Gonda&village=TestGaonA');
    assertTest('Public GET /complaints/meta', meta.status === 200 && (meta.data?.issueCategories?.length || 0) > 0 && (meta.data?.wards?.length || 0) > 0);

    // ── 2. PROFILE PRIVACY (NO PASSWORD HASH LEAK) ──
    const prof = await apiCall('/auth/profile', { token: customer.token });
    assertTest('Auth GET /auth/profile (no password hash leak)', prof.status === 200 && prof.data?.password === undefined && prof.data?.passwordSet === true);

    // ── 3. ROLE ISOLATION / RBAC CHECKS ──
    const userOnAdmin = await apiCall('/admin/stats', { token: customer.token });
    assertTest('RBAC: user blocked from /admin/stats', userOnAdmin.status === 403);

    const userOnProvider = await apiCall('/provider/dashboard', { token: customer.token });
    assertTest('RBAC: user blocked from /provider/dashboard', userOnProvider.status === 403);

    const adminOnLogs = await apiCall('/admin/activity-logs', { token: admin.token });
    assertTest('RBAC: admin blocked from super_admin /admin/activity-logs', adminOnLogs.status === 403);

    const superOnStats = await apiCall('/admin/stats', { token: superAdmin.token });
    assertTest('RBAC: super_admin allowed on /admin/stats', superOnStats.status === 200);

    const provDash = await apiCall('/provider/dashboard', { token: provider.token });
    assertTest('RBAC: provider allowed on /provider/dashboard', provDash.status === 200);

    // ── 4. KHATA ISOLATION ──
    const khataCreate = await apiCall('/khata', {
      method: 'POST',
      token: customer.token,
      body: { type: 'expense', category: 'Beej (Seeds)', crop: 'Wheat', amount: 500, date: '2026-12-07' },
    });
    if (khataCreate.data?.data?._id) createdIds.khata.push(khataCreate.data.data._id);
    assertTest('Khata: user creates own entry', khataCreate.status === 201);

    const khataCrossDelete = await apiCall(`/khata/${khataCreate.data?.data?._id}`, {
      method: 'DELETE',
      token: customer2.token,
    });
    assertTest('Khata Isolation: another user cannot delete entry', khataCrossDelete.status === 404);

    // ── 5. PANCHAYAT COMPLAINT PRIVACY & CROSS-VILLAGE ISOLATION ──
    const compB = await PanchayatComplaint.create({
      ticketId: `GS-E2E-${suffix}`,
      user: customer.user._id,
      reporterName: 'E2E Villager',
      reporterMobile: '9999988888',
      category: 'Handpump / Water',
      state: 'Uttar Pradesh',
      district: 'Gonda',
      village: 'OtherVillageB',
      wardNumber: 'Ward 2',
      description: 'E2E isolation test complaint',
    });
    createdIds.complaints.push(compB._id);

    const publicComps = await apiCall(`/complaints?q=${compB.ticketId}`);
    const publicRow = publicComps.data?.data?.[0];
    assertTest('Complaint Privacy: reporterMobile hidden from public', publicComps.status === 200 && publicRow && publicRow.reporterMobile === undefined);

    const pradhanCrossStatus = await apiCall(`/complaints/${compB._id}/status`, {
      method: 'PUT',
      token: pradhanA.token,
      body: { status: 'In Progress' },
    });
    assertTest('Panchayat Isolation: Pradhan A blocked from Village B complaint', pradhanCrossStatus.status === 403);

    const wardCrossVerify = await apiCall(`/complaints/${compB._id}/ward-verify`, {
      method: 'PUT',
      token: wardMemberA.token,
      body: { remark: 'Test' },
    });
    assertTest('Ward Isolation: Ward Member A blocked from Village B complaint', wardCrossVerify.status === 403);

    const pradhanEscalateRole = await apiCall('/complaints/assign-member', {
      method: 'POST',
      token: pradhanA.token,
      body: { email: customer2.user.email, role: 'admin' },
    });
    assertTest('Role Escalation Guard: Pradhan cannot assign admin role', pradhanEscalateRole.status === 403);

    const distOverview = await apiCall('/complaints/district-overview', { token: districtAdmin.token });
    assertTest('District Admin allowed on /complaints/district-overview', distOverview.status === 200);

    // ── 6. BOOKING 4-DIGIT START PIN FLOW ──
    const tractor = await Tractor.create({
      owner: provider.user._id,
      tractorType: 'E2E Test Tractor',
      ratePerHour: 600,
      village: 'TestGaonA',
      district: 'Gonda',
      state: 'Uttar Pradesh',
      isAvailable: true,
    });
    createdIds.tractors.push(tractor._id);

    const booking = await Booking.create({
      user: customer.user._id,
      serviceType: 'Tractor',
      providerId: tractor._id,
      providerName: provider.user.name,
      bookingDate: new Date(Date.now() + 86400000),
      durationHours: 2,
      totalAmount: 1200,
      address: 'TestGaonA Field',
      status: 'accepted',
      startPin: '4321',
    });
    createdIds.bookings.push(booking._id);

    const provBookings = await apiCall('/booking/provider', { token: provider.token });
    const provMatch = (provBookings.data?.data || []).find((b) => String(b._id) === String(booking._id));
    assertTest('Booking PIN Privacy: startPin hidden from provider', provBookings.status === 200 && provMatch && provMatch.startPin === undefined);

    const wrongPinRes = await apiCall(`/booking/${booking._id}/status`, {
      method: 'PUT',
      token: provider.token,
      body: { status: 'in_progress', startPin: '9999' },
    });
    assertTest('Booking PIN Guard: wrong Start PIN rejected (400)', wrongPinRes.status === 400);

    const rightPinRes = await apiCall(`/booking/${booking._id}/status`, {
      method: 'PUT',
      token: provider.token,
      body: { status: 'in_progress', startPin: '4321' },
    });
    assertTest('Booking PIN Guard: valid Start PIN starts job (200)', rightPinRes.status === 200 && rightPinRes.data?.status === 'in_progress');

    // ── 7. NEW GOVERNANCE & SPECIALIST ROLES FLOWS ──
    const stateAdmin = await makeUser('state_admin', { state: 'Uttar Pradesh', district: 'Gonda', block: 'Paraspur', village: 'TestGaonA' });
    const blockAdmin = await makeUser('block_admin', { state: 'Uttar Pradesh', district: 'Gonda', block: 'Paraspur', village: 'TestGaonA' });
    const cscUser = await makeUser('csc_operator', { state: 'Uttar Pradesh', district: 'Gonda', block: 'Paraspur', village: 'TestGaonA' });
    const krishiUser = await makeUser('krishi_expert', { state: 'Uttar Pradesh', district: 'Gonda', block: 'Paraspur', village: 'TestGaonA' });

    const stateRes = await apiCall('/complaints/state-overview', { token: stateAdmin.token });
    assertTest('State Admin allowed on /complaints/state-overview', stateRes.status === 200);

    const blockRes = await apiCall('/complaints/block-overview', { token: blockAdmin.token });
    assertTest('Block Admin (BDO) allowed on /complaints/block-overview', blockRes.status === 200);

    const villagersRes = await apiCall('/complaints/villagers', { token: pradhanA.token });
    assertTest('Gram Pradhan allowed on /complaints/villagers', villagersRes.status === 200);

    const cscCreate = await apiCall('/complaints/csc-applications', {
      method: 'POST',
      token: cscUser.token,
      body: { citizenName: 'Test Farmer', citizenMobile: '9999999999', schemeOrCrop: 'PM-KISAN' }
    });
    assertTest('CSC Operator can log citizen scheme application', cscCreate.status === 201);
    if (cscCreate.data?.data?._id) {
      await CitizenServiceLog.deleteOne({ _id: cscCreate.data.data._id });
    }

    const cropCreate = await apiCall('/complaints/crop-queries', {
      method: 'POST',
      token: customer.token,
      body: { schemeOrCrop: 'Wheat', details: 'Yellow leaf spot' }
    });
    assertTest('Farmer can submit crop query', cropCreate.status === 201);
    if (cropCreate.data?.data?._id) {
      const replyRes = await apiCall(`/complaints/crop-queries/${cropCreate.data.data._id}`, {
        method: 'PUT',
        token: krishiUser.token,
        body: { expertReply: 'Spray Zinc Sulfate + Mancozeb', status: 'Completed' }
      });
      assertTest('Krishi Expert can reply to crop query', replyRes.status === 200 && replyRes.data?.data?.status === 'Completed');
      await CitizenServiceLog.deleteOne({ _id: cropCreate.data.data._id });
    }
  } finally {
    // Cleanup all temporary test documents
    if (createdIds.bookings.length) await Booking.deleteMany({ _id: { $in: createdIds.bookings } });
    if (createdIds.tractors.length) await Tractor.deleteMany({ _id: { $in: createdIds.tractors } });
    if (createdIds.khata.length) await KisanKhata.deleteMany({ _id: { $in: createdIds.khata } });
    if (createdIds.complaints.length) await PanchayatComplaint.deleteMany({ _id: { $in: createdIds.complaints } });
    if (createdIds.users.length) await User.deleteMany({ _id: { $in: createdIds.users } });
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();

    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`\nSummary: ${passed}/${results.length} passed, ${failed} failed.`);
    process.exit(failed > 0 ? 1 : 0);
  }
}

runE2E();
