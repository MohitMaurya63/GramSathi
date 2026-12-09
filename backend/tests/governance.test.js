const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const authorize = require('../src/middleware/authorize');
const PanchayatComplaint = require('../src/models/PanchayatComplaint');
const PanchayatWork = require('../src/models/PanchayatWork');
const WardSurvey = require('../src/models/WardSurvey');
const BlockInspection = require('../src/models/BlockInspection');
const PanchayatAsset = require('../src/models/PanchayatAsset');
const PanchayatFundEntry = require('../src/models/PanchayatFundEntry');
const Announcement = require('../src/models/Announcement');
const complaintRoutes = require('../src/routes/complaintRoutes');

const mockRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

test('authorize middleware enforces role permissions', () => {
  const mw = authorize('district_admin', 'state_admin');

  let calledNext = false;
  mw({ userData: { role: 'district_admin' } }, mockRes(), () => { calledNext = true; });
  assert.equal(calledNext, true);

  const resForbidden = mockRes();
  let forbiddenNext = false;
  mw({ userData: { role: 'ward_member' } }, resForbidden, () => { forbiddenNext = true; });
  assert.equal(forbiddenNext, false);
  assert.equal(resForbidden.statusCode, 403);
});

test('PanchayatComplaint validates status and rating bounds', () => {
  const valid = new PanchayatComplaint({
    ticketId: 'GS-2026-9999',
    category: 'Water / Handpump',
    village: 'Andupur',
    description: 'Handpump repair needed',
    citizenRating: 5,
    reopenCount: 1,
  });
  assert.equal(valid.validateSync(), undefined);

  const invalidRating = new PanchayatComplaint({
    ticketId: 'GS-2026-9998',
    category: 'Road',
    village: 'Andupur',
    description: 'Test',
    citizenRating: 6,
  });
  assert.ok(invalidRating.validateSync()?.errors?.citizenRating);
});

test('WardSurvey, BlockInspection, and PanchayatAsset validate enums', () => {
  const survey = new WardSurvey({
    headName: 'Ram Prasad',
    village: 'Andupur',
    rationCardType: 'AAY',
    schemes: ['PM Awas'],
    eligibilityStatus: 'Eligible',
  });
  assert.equal(survey.validateSync(), undefined);

  const inspection = new BlockInspection({
    village: 'Andupur',
    inspectionType: 'Vikas Karya',
    findings: 'Kharanja work 80% complete',
    rating: 'Satisfactory',
  });
  assert.equal(inspection.validateSync(), undefined);

  const asset = new PanchayatAsset({
    name: 'Primary School Handpump',
    assetType: 'Handpump / Water',
    village: 'Andupur',
    condition: 'Needs Repair',
  });
  assert.equal(asset.validateSync(), undefined);
});

test('PanchayatFundEntry allows district-level grants without village and validates entryType', () => {
  const stateGrant = new PanchayatFundEntry({
    entryType: 'grant_received',
    title: '15th Finance Q2',
    amount: 500000,
    district: 'Gonda',
    state: 'Uttar Pradesh',
  });
  assert.equal(stateGrant.validateSync(), undefined);

  const badType = new PanchayatFundEntry({
    entryType: 'invalid_type',
    title: 'Test',
    amount: 100,
  });
  assert.ok(badType.validateSync()?.errors?.entryType);
});

test('Announcement supports circular and show_cause types', () => {
  const circular = new Announcement({
    title: 'State GO 2026',
    content: 'PDF attached',
    type: 'circular',
    goNumber: 'GO-2026/12',
    attachmentUrl: 'https://example.com/go.pdf',
  });
  assert.equal(circular.validateSync(), undefined);

  const showCause = new Announcement({
    title: 'Show-Cause Warning',
    content: 'Pending complaints',
    type: 'show_cause',
    village: 'Andupur',
  });
  assert.equal(showCause.validateSync(), undefined);
});

test('PanchayatWork supports block field and complaintRoutes exposes governance endpoints', () => {
  const work = new PanchayatWork({
    title: 'Nali Nirman',
    village: 'Andupur',
    block: 'Paraspur',
    district: 'Gonda',
  });
  assert.equal(work.validateSync(), undefined);

  const paths = complaintRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => layer.route.path);

  for (const requiredPath of [
    '/state-overview',
    '/block-overview',
    '/district-overview',
    '/my-panchayat',
    '/revoke-member/:id',
    '/ward-surveys',
    '/inspections',
    '/assets',
    '/gram-sabha',
    '/funds',
    '/:id/feedback',
    '/track',
    '/verify-certificate/:id',
    '/works/:id/social-audit',
  ]) {
    assert.ok(paths.includes(requiredPath), `Missing route: ${requiredPath}`);
  }
  assert.equal(mongoose.connection.readyState, 0);
});

test('SLA escalation cron, dynamic MSP routes, and booking availability/chat routes exist', () => {
  const { runSlaEscalation, startEscalationCron } = require('../src/utils/escalationCron');
  assert.equal(typeof runSlaEscalation, 'function');
  assert.equal(typeof startEscalationCron, 'function');

  const dashboardRoutes = require('../src/routes/dashboardRoutes');
  const dashPaths = dashboardRoutes.stack.filter((l) => l.route).map((l) => l.route.path);
  assert.ok(dashPaths.includes('/msp'));
  assert.ok(dashPaths.includes('/admin/msp'));

  const bookingRoutes = require('../src/routes/bookingRoutes');
  const bookPaths = bookingRoutes.stack.filter((l) => l.route).map((l) => l.route.path);
  assert.ok(bookPaths.includes('/availability/:serviceType/:providerId'));
  assert.ok(bookPaths.includes('/:id/messages'));

  const escalated = new PanchayatComplaint({
    ticketId: 'GS-2026-8888',
    category: 'Road',
    village: 'Andupur',
    description: 'SLA check',
    escalationLevel: 2,
  });
  assert.equal(escalated.validateSync(), undefined);
});
