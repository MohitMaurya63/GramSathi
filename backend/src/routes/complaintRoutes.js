const express = require('express');
const router = express.Router();
const PanchayatComplaint = require('../models/PanchayatComplaint');
const PanchayatWork = require('../models/PanchayatWork');
const GramSabhaMeeting = require('../models/GramSabhaMeeting');
const PanchayatFundEntry = require('../models/PanchayatFundEntry');
const WardSurvey = require('../models/WardSurvey');
const BlockInspection = require('../models/BlockInspection');
const PanchayatAsset = require('../models/PanchayatAsset');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const User = require('../models/User');
const SystemConfig = require('../models/SystemConfig');
const CitizenServiceLog = require('../models/CitizenServiceLog');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const optionalAuth = require('../middleware/optionalAuth');
const asyncHandler = require('../utils/asyncHandler');
const rateLimit = require('express-rate-limit');

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { message: 'Too many requests from this IP, please try again later.' },
});

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactRx = (s = '') => new RegExp(`^${escapeRegex(s.trim())}$`, 'i');
const parsePagination = (query = {}, defaultLimit = 25) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};
const activeNoticeFilter = () => ({
  isActive: true,
  $or: [{ expiryDate: { $exists: false } }, { expiryDate: null }, { expiryDate: { $gt: new Date() } }],
});

const notifyPanchayatOfficers = async (req, village, payload) => {
  if (!village) return;
  try {
    const officers = await User.find({
      role: { $in: ['panchayat_admin', 'sachiv'] },
      village: exactRx(village),
    }).select('_id').lean();
    if (!officers.length) return;
    const docs = await Notification.insertMany(
      officers.map((o) => ({
        user: o._id,
        title: payload.title,
        message: payload.message,
        type: payload.type || 'system',
        relatedId: payload.relatedId,
        actionLink: payload.actionLink || '/panchayat-panel',
      }))
    );
    const io = req.app?.get?.('io');
    if (io) {
      docs.forEach((d) => io.to(String(d.user)).emit('notification', d));
    }
  } catch {}
};

// ==========================================
// 1. PUBLIC / CITIZEN-SCOPED COMPLAINTS
// ==========================================

// GET /api/complaints — List complaints filtered by state/district/village/ward/status/q
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const { state, district, village, wardNumber, status, q } = req.query;
  const query = {};
  if (state) query.state = exactRx(state);
  if (district) query.district = exactRx(district);
  if (village) query.village = new RegExp(escapeRegex(village.trim()), 'i');
  if (wardNumber && wardNumber !== 'all') query.wardNumber = exactRx(wardNumber);
  if (status && status !== 'all') query.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    query.$or = [
      { ticketId: rx },
      { village: rx },
      { district: rx },
      { wardNumber: rx },
      { category: rx },
      { description: rx },
    ];
  }
  const viewerId = req.userData?.userId;
  const viewerRole = req.userData?.role;
  const viewer = viewerId && ['ward_member', 'sachiv', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'state_admin'].includes(viewerRole)
    ? await User.findById(viewerId).select('role state district block village wardNumber').lean()
    : null;
  const isAdminViewer = ['admin', 'super_admin'].includes(viewerRole);

  const { page, limit, skip } = parsePagination(req.query, 25);
  const [complaints, totalFiltered] = await Promise.all([
    PanchayatComplaint.find(query)
      .populate('resolvedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PanchayatComplaint.countDocuments(query),
  ]);

  const eq = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
  const canViewPhone = (c) => {
    if (isAdminViewer) return true;
    if (viewerId && c.user && String(c.user) === String(viewerId)) return true;
    if (!viewer) return false;
    if (viewer.role === 'state_admin') return !viewer.state || eq(viewer.state, c.state);
    if (viewer.role === 'district_admin') return !!viewer.district && eq(viewer.district, c.district);
    if (viewer.role === 'block_admin') return !!viewer.block && eq(viewer.block, c.block);
    if (['panchayat_admin', 'sachiv', 'lekhpal'].includes(viewer.role)) return !!viewer.village && eq(viewer.village, c.village);
    if (viewer.role === 'ward_member') return !!viewer.village && eq(viewer.village, c.village) && (!viewer.wardNumber || eq(viewer.wardNumber, c.wardNumber));
    return false;
  };

  const sanitized = complaints.map((c) => {
    if (canViewPhone(c)) return c;
    const { reporterMobile, ...rest } = c;
    return rest;
  });

  res.status(200).json({
    data: sanitized,
    pagination: { page, limit, total: totalFiltered, totalPages: Math.max(1, Math.ceil(totalFiltered / limit)) },
  });
}));

// GET /api/complaints/track?ticketId=GS-2026-1001&mobile=... — Direct public ticket lookup
router.get('/track', publicLimiter, asyncHandler(async (req, res) => {
  const { ticketId, mobile } = req.query;
  if (!ticketId || !String(ticketId).trim()) {
    return res.status(400).json({ message: 'Ticket ID is required' });
  }
  const query = { ticketId: exactRx(String(ticketId).trim()) };
  if (mobile && String(mobile).trim()) {
    query.reporterMobile = new RegExp(escapeRegex(String(mobile).trim().slice(-10)) + '$');
  }
  const c = await PanchayatComplaint.findOne(query)
    .populate('resolvedBy', 'name role')
    .select('ticketId category state district block village wardNumber description status officerRemark resolvedBy resolvedAt citizenRating citizenFeedback reopenCount createdAt updatedAt')
    .lean();
  if (!c) return res.status(404).json({ message: 'No complaint found matching this Ticket ID' });
  res.status(200).json({ data: c });
}));

// ==========================================
// 1B. STATE LEVEL OVERVIEW (state_admin / admin / super_admin)
// ==========================================

router.get('/state-overview', auth, authorize('state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId)
    .select('name email role state district block village')
    .lean();
  if (!officer) return res.status(404).json({ message: 'User not found' });

  const baseScope = {};
  if (officer.role === 'state_admin') {
    if (!officer.state) {
      return res.status(200).json({
        officer,
        needsAssignment: true,
        stats: { total: 0, submitted: 0, inProgress: 0, resolved: 0, districtCount: 0, officerCount: 0 },
        districts: [],
        officers: [],
        data: [],
        notices: [],
      });
    }
    baseScope.state = exactRx(officer.state);
  }

  const { page, limit, skip } = parsePagination(req.query, 25);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [complaintsRaw, total, submitted, inProgress, resolved, escalatedCount, districts, officers, notices, works] = await Promise.all([
    PanchayatComplaint.find(baseScope).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PanchayatComplaint.countDocuments(baseScope),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'In Progress' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Resolved' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted', createdAt: { $lte: sevenDaysAgo } }),
    PanchayatComplaint.aggregate([
      { $match: baseScope },
      {
        $group: {
          _id: '$district',
          total: { $sum: 1 },
          submitted: { $sum: { $cond: [{ $eq: ['$status', 'Submitted'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          avgRating: { $avg: '$citizenRating' },
          ratedCount: { $sum: { $cond: [{ $ne: ['$citizenRating', null] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    User.find({
      role: { $in: ['district_admin', 'block_admin', 'panchayat_admin'] },
      ...(officer.role === 'state_admin' ? { state: exactRx(officer.state) } : {}),
    }).select('name email mobile role state district block village status').sort({ role: 1, district: 1 }).limit(150).lean(),
    Announcement.find({
      ...activeNoticeFilter(),
      ...(officer.role === 'state_admin' ? { state: exactRx(officer.state) } : {}),
    }).sort({ createdAt: -1 }).limit(30),
    PanchayatWork.find(baseScope).sort({ createdAt: -1 }).limit(100).lean(),
  ]);

  const complaints = complaintsRaw.map((c) => ({
    ...c,
    isEscalated: c.status === 'Submitted' && new Date(c.createdAt) <= sevenDaysAgo,
  }));

  res.status(200).json({
    officer,
    needsAssignment: false,
    stats: {
      total,
      submitted,
      inProgress,
      resolved,
      escalated: escalatedCount,
      districtCount: districts.length,
      officerCount: officers.length,
    },
    districts,
    officers,
    data: complaints,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    notices,
    works,
  });
}));

// ==========================================
// 1C. BLOCK LEVEL OVERVIEW (block_admin / district_admin / admin / super_admin)
// ==========================================

router.get('/block-overview', auth, authorize('block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId)
    .select('name email role state district block village')
    .lean();
  if (!officer) return res.status(404).json({ message: 'User not found' });

  const baseScope = {};
  if (officer.role === 'block_admin') {
    if (!officer.block || !officer.district) {
      return res.status(200).json({
        officer,
        needsAssignment: true,
        stats: { total: 0, submitted: 0, inProgress: 0, resolved: 0, panchayatCount: 0, officerCount: 0 },
        panchayats: [],
        officers: [],
        works: [],
        data: [],
        notices: [],
      });
    }
    baseScope.district = exactRx(officer.district);
    baseScope.block = exactRx(officer.block);
  } else if (officer.role === 'district_admin' && officer.district) {
    baseScope.district = exactRx(officer.district);
  }

  const workScope = officer.role === 'block_admin' && officer.district
    ? {
        district: exactRx(officer.district),
        $or: [{ block: exactRx(officer.block) }, { block: { $in: ['', null] } }, { block: { $exists: false } }],
      }
    : {};
  const { page, limit, skip } = parsePagination(req.query, 25);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [complaintsRaw, total, submitted, inProgress, resolved, escalatedCount, panchayats, officers, works, notices] = await Promise.all([
    PanchayatComplaint.find(baseScope).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PanchayatComplaint.countDocuments(baseScope),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'In Progress' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Resolved' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted', createdAt: { $lte: sevenDaysAgo } }),
    PanchayatComplaint.aggregate([
      { $match: baseScope },
      {
        $group: {
          _id: '$village',
          total: { $sum: 1 },
          submitted: { $sum: { $cond: [{ $eq: ['$status', 'Submitted'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    User.find({
      role: { $in: ['panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'] },
      ...(officer.role === 'block_admin' ? { district: exactRx(officer.district), block: exactRx(officer.block) } : {}),
    }).select('name email mobile role village block district wardNumber status').sort({ village: 1, role: 1 }).limit(150).lean(),
    PanchayatWork.find(workScope).sort({ createdAt: -1 }).limit(60),
    Announcement.find({
      ...activeNoticeFilter(),
      ...(officer.role === 'block_admin' ? { district: exactRx(officer.district) } : {}),
    }).sort({ createdAt: -1 }).limit(30),
  ]);

  const complaints = complaintsRaw.map((c) => ({
    ...c,
    isEscalated: c.status === 'Submitted' && new Date(c.createdAt) <= sevenDaysAgo,
  }));

  res.status(200).json({
    officer,
    needsAssignment: false,
    stats: {
      total,
      submitted,
      inProgress,
      resolved,
      escalated: escalatedCount,
      panchayatCount: panchayats.length,
      officerCount: officers.length,
    },
    panchayats,
    officers,
    works,
    data: complaints,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    notices,
  });
}));

// ==========================================
// 2. DISTRICT LEVEL OVERVIEW (district_admin / admin / super_admin)
// ==========================================

router.get('/district-overview', auth, authorize('district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId)
    .select('name email role state district block village')
    .lean();
  if (!officer) return res.status(404).json({ message: 'User not found' });

  const { village, status, q, escalated } = req.query;
  const baseScope = {};
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Strict District Isolation for district_admin
  if (officer.role === 'district_admin') {
    if (!officer.district) {
      return res.status(200).json({
        officer,
        needsAssignment: true,
        stats: { total: 0, submitted: 0, inProgress: 0, resolved: 0, escalated: 0, panchayatCount: 0, officerCount: 0 },
        panchayats: [],
        officers: [],
        data: [],
        notices: [],
      });
    }
    baseScope.district = exactRx(officer.district);
  }

  const query = { ...baseScope };
  if (village && village !== 'all') query.village = exactRx(village);
  if (escalated === 'true') {
    query.status = 'Submitted';
    query.createdAt = { $lte: sevenDaysAgo };
  } else if (status && status !== 'all') {
    query.status = status;
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    query.$or = [{ ticketId: rx }, { village: rx }, { category: rx }, { description: rx }];
  }

  const officerQuery = {
    role: { $in: ['block_admin', 'panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'] },
    ...(officer.role === 'district_admin' ? { district: exactRx(officer.district) } : {}),
  };

  const noticeQuery = {
    ...activeNoticeFilter(),
    ...(officer.role === 'district_admin' ? { district: exactRx(officer.district) } : {}),
  };

  const { page, limit, skip } = parsePagination(req.query, 25);
  const [complaintsRaw, totalFiltered, total, submitted, inProgress, resolved, escalatedCount, panchayats, blocks, officers, notices, works] = await Promise.all([
    PanchayatComplaint.find(query).populate('resolvedBy', 'name role').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PanchayatComplaint.countDocuments(query),
    PanchayatComplaint.countDocuments(baseScope),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'In Progress' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Resolved' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted', createdAt: { $lte: sevenDaysAgo } }),
    PanchayatComplaint.aggregate([
      { $match: baseScope },
      {
        $group: {
          _id: '$village',
          total: { $sum: 1 },
          submitted: { $sum: { $cond: [{ $eq: ['$status', 'Submitted'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    PanchayatComplaint.aggregate([
      { $match: baseScope },
      {
        $group: {
          _id: { $ifNull: ['$block', 'General / HQ'] },
          total: { $sum: 1 },
          submitted: { $sum: { $cond: [{ $eq: ['$status', 'Submitted'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    User.find(officerQuery).select('name email mobile role state district block village wardNumber status').sort({ village: 1, role: 1 }).lean(),
    Announcement.find(noticeQuery).sort({ createdAt: -1 }).limit(30),
    PanchayatWork.find(baseScope).sort({ createdAt: -1 }).limit(80).lean(),
  ]);

  const complaints = complaintsRaw.map((c) => ({
    ...c,
    isEscalated: c.status === 'Submitted' && new Date(c.createdAt) <= sevenDaysAgo,
  }));

  res.status(200).json({
    officer,
    needsAssignment: false,
    stats: {
      total,
      submitted,
      inProgress,
      resolved,
      escalated: escalatedCount,
      panchayatCount: panchayats.length,
      officerCount: officers.length,
    },
    panchayats,
    blocks,
    officers,
    data: complaints,
    pagination: { page, limit, total: totalFiltered, totalPages: Math.max(1, Math.ceil(totalFiltered / limit)) },
    notices,
    works,
  });
}));

// ==========================================
// 3. PANCHAYAT / SACHIV / WARD MEMBER PANEL
// ==========================================

router.get('/my-panchayat', auth, authorize('ward_member', 'sachiv', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId)
    .select('name email role state district block village wardNumber')
    .lean();
  if (!officer) return res.status(404).json({ message: 'User not found' });

  const { status, q, ward } = req.query;
  const baseScope = {};

  // Strict Panchayat / Ward / Lekhpal Isolation
  if (['panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'].includes(officer.role)) {
    if (!officer.village && !officer.district) {
      return res.status(200).json({
        officer,
        needsAssignment: true,
        stats: { total: 0, submitted: 0, inProgress: 0, resolved: 0 },
        members: [],
        data: [],
        notices: [],
      });
    }
    if (officer.village) baseScope.village = exactRx(officer.village);
    if (officer.district) baseScope.district = exactRx(officer.district);
    // If ward_member has a specific wardNumber assigned and isn't asking for all, lock to their ward
    if (officer.role === 'ward_member' && officer.wardNumber) {
      baseScope.wardNumber = exactRx(officer.wardNumber);
    }
  } else if (officer.role === 'district_admin' && officer.district) {
    baseScope.district = exactRx(officer.district);
  }

  const query = { ...baseScope };
  if (status && status !== 'all') query.status = status;
  if (ward && ward !== 'all' && officer.role !== 'ward_member') query.wardNumber = exactRx(ward);
  if (q) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    query.$or = [{ ticketId: rx }, { village: rx }, { wardNumber: rx }, { category: rx }, { description: rx }];
  }

  const memberScope = {
    role: { $in: ['panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'] },
    ...(officer.village && ['panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'].includes(officer.role)
      ? { village: exactRx(officer.village) }
      : officer.district && officer.role === 'district_admin'
      ? { district: exactRx(officer.district) }
      : {}),
  };

  const noticeScope = {
    ...activeNoticeFilter(),
    ...(officer.village && ['panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'].includes(officer.role)
      ? { village: exactRx(officer.village) }
      : officer.district && officer.role === 'district_admin'
      ? { district: exactRx(officer.district) }
      : {}),
  };

  const { page, limit, skip } = parsePagination(req.query, 25);
  const [complaints, totalFiltered, total, submitted, inProgress, resolved, members, notices] = await Promise.all([
    PanchayatComplaint.find(query).populate('resolvedBy', 'name role').sort({ createdAt: -1 }).skip(skip).limit(limit),
    PanchayatComplaint.countDocuments(query),
    PanchayatComplaint.countDocuments(baseScope),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Submitted' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'In Progress' }),
    PanchayatComplaint.countDocuments({ ...baseScope, status: 'Resolved' }),
    User.find(memberScope).select('name email mobile role village district wardNumber status').sort({ role: 1, wardNumber: 1 }).lean(),
    Announcement.find(noticeScope).sort({ createdAt: -1 }).limit(30),
  ]);

  res.status(200).json({
    officer,
    needsAssignment: false,
    stats: { total, submitted, inProgress, resolved },
    members,
    data: complaints,
    pagination: { page, limit, total: totalFiltered, totalPages: Math.max(1, Math.ceil(totalFiltered / limit)) },
    notices,
  });
}));

// GET /api/complaints/villagers — Registered citizens/villagers in this Panchayat
router.get('/villagers', auth, authorize('ward_member', 'sachiv', 'panchayat_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId).select('role district village wardNumber').lean();
  if (!officer) return res.status(404).json({ message: 'User not found' });

  const scope = { status: 'active' };
  if (['panchayat_admin', 'sachiv', 'ward_member', 'lekhpal'].includes(officer.role)) {
    if (!officer.village) return res.status(200).json({ data: [] });
    scope.village = exactRx(officer.village);
    if (officer.district) scope.district = exactRx(officer.district);
    if (officer.role === 'ward_member' && officer.wardNumber) {
      scope.wardNumber = exactRx(officer.wardNumber);
    }
  } else if (officer.role === 'block_admin' && officer.district && officer.block) {
    scope.district = exactRx(officer.district);
    scope.block = exactRx(officer.block);
  } else if (officer.role === 'district_admin' && officer.district) {
    scope.district = exactRx(officer.district);
  }

  const villagers = await User.find(scope)
    .select('name mobile email role wardNumber village profileImage createdAt verification.status')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.status(200).json({ data: villagers });
}));

// ==========================================
// 4. CREATE COMPLAINT (CITIZEN / WARD MEMBER)
// ==========================================

router.post('/', optionalAuth, asyncHandler(async (req, res) => {
  let { category, state, district, block, village, wardNumber, description, photo, gps } = req.body;

  let reporterName = '';
  let reporterMobile = '';
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  if (userId) {
    const u = await User.findById(userId).select('name mobile state district block village wardNumber').lean();
    if (u) {
      reporterName = u.name || '';
      reporterMobile = u.mobile || '';
      state = state || u.state || '';
      district = district || u.district || '';
      block = block || u.block || '';
      village = village || u.village || '';
      wardNumber = wardNumber || u.wardNumber || '';
    }
  }

  if (!category || !village || !description) {
    return res.status(400).json({ message: 'Category, village/panchayat, and description are required' });
  }

  const ticketId = `GS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const complaint = await PanchayatComplaint.create({
    ticketId,
    user: userId || undefined,
    reporterName,
    reporterMobile,
    category,
    state: (state || '').trim(),
    district: (district || '').trim(),
    block: (block || '').trim(),
    village: village.trim(),
    wardNumber: (wardNumber || '').trim(),
    description: description.trim(),
    photo: photo || '',
    gps: gps && typeof gps.lat === 'number' && typeof gps.lng === 'number' ? gps : undefined,
  });

  // Auto-notify village's Pradhan, Sachiv & matching Ward Member
  try {
    const officersToNotify = await User.find({
      role: { $in: ['panchayat_admin', 'sachiv', 'ward_member'] },
      village: exactRx(complaint.village),
    }).select('_id role wardNumber').lean();

    const notifs = officersToNotify
      .filter((o) => o.role !== 'ward_member' || !o.wardNumber || !complaint.wardNumber || o.wardNumber.toLowerCase() === complaint.wardNumber.toLowerCase())
      .map((o) => ({
        user: o._id,
        title: `New Complaint (${complaint.ticketId})`,
        message: `${complaint.category} reported in ${complaint.village}${complaint.wardNumber ? ` (${complaint.wardNumber})` : ''}`,
        type: 'alert',
        relatedId: complaint._id,
        actionLink: o.role === 'ward_member' ? '/ward-panel' : '/panchayat-panel',
      }));
    if (notifs.length > 0) await Notification.insertMany(notifs);
  } catch (notifErr) {
    console.error('[Complaint Notification Error]', notifErr.message);
  }

  res.status(201).json({ data: complaint, message: 'Complaint registered and routed to your Gram Panchayat' });
}));

// ==========================================
// 5. WARD MEMBER GROUND VERIFICATION
// ==========================================

router.put('/:id/ward-verify', auth, authorize('ward_member', 'sachiv', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { remark } = req.body;
  const complaint = await PanchayatComplaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

  const officer = await User.findById(req.userData.userId).select('name role village district wardNumber').lean();
  if (officer.role === 'ward_member') {
    const sameVillage = officer.village && complaint.village?.toLowerCase() === officer.village.trim().toLowerCase();
    if (!sameVillage) {
      return res.status(403).json({ message: 'Access denied: Complaint belongs to another Gram Panchayat' });
    }
  }

  complaint.wardVerification = {
    verified: true,
    remark: (remark || 'Site verified by Ward Member').trim(),
    verifiedBy: officer._id,
    verifiedByName: `${officer.name || 'Ward Member'}${officer.wardNumber ? ` (${officer.wardNumber})` : ''}`,
    verifiedAt: new Date(),
  };
  await complaint.save();
  res.status(200).json({ data: complaint, message: 'Ground verification submitted' });
}));

// ==========================================
// 6. STATUS UPDATE & DELETE (PRADHAN / SACHIV / DISTRICT / ADMIN)
// ==========================================

router.put('/:id/status', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { status, officerRemark } = req.body;
  if (!['Submitted', 'In Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  const complaint = await PanchayatComplaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

  const officer = await User.findById(req.userData.userId).select('village district').lean();
  if (['panchayat_admin', 'sachiv'].includes(req.userData.role)) {
    const sameVillage = officer?.village && complaint.village?.toLowerCase() === officer.village.trim().toLowerCase();
    if (!sameVillage) {
      return res.status(403).json({ message: 'Access denied: Complaint belongs to a different Gram Panchayat' });
    }
  } else if (req.userData.role === 'district_admin') {
    const sameDistrict = officer?.district && complaint.district?.toLowerCase() === officer.district.trim().toLowerCase();
    if (!sameDistrict) {
      return res.status(403).json({ message: 'Access denied: Complaint belongs to a different District' });
    }
  }

  complaint.status = status;
  if (typeof officerRemark === 'string') complaint.officerRemark = officerRemark.trim();
  complaint.resolvedBy = req.userData.userId;
  if (status === 'Resolved') complaint.resolvedAt = new Date();
  await complaint.save();
  await complaint.populate('resolvedBy', 'name role');

  // Auto-notify the villager who filed the complaint
  if (complaint.user) {
    try {
      await Notification.create({
        user: complaint.user,
        title: `Complaint ${complaint.ticketId}: ${status}`,
        message: complaint.officerRemark || `Your complaint in ${complaint.village} has been marked as ${status}.`,
        type: 'system',
        relatedId: complaint._id,
        actionLink: '/panchayat',
      });
    } catch {}
  }

  res.status(200).json({ data: complaint, message: `Status updated to ${status}` });
}));

router.delete('/:id', auth, authorize('panchayat_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const complaint = await PanchayatComplaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

  const officer = await User.findById(req.userData.userId).select('village district').lean();
  if (req.userData.role === 'panchayat_admin') {
    const sameVillage = officer?.village && complaint.village?.toLowerCase() === officer.village.trim().toLowerCase();
    if (!sameVillage) return res.status(403).json({ message: 'Access denied' });
  } else if (req.userData.role === 'district_admin') {
    const sameDistrict = officer?.district && complaint.district?.toLowerCase() === officer.district.trim().toLowerCase();
    if (!sameDistrict) return res.status(403).json({ message: 'Access denied' });
  }

  await complaint.deleteOne();
  res.status(200).json({ message: 'Complaint deleted' });
}));

// ==========================================
// 7. ASSIGN PANCHAYAT OFFICERS / SACHIV / 5 WARD MEMBERS
// ==========================================

router.post('/assign-member', auth, authorize('panchayat_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { email, role, village, block, district, state, wardNumber } = req.body;
  if (!email || !role) {
    return res.status(400).json({ message: 'User email and role are required' });
  }

  const actor = await User.findById(req.userData.userId).select('role state district block village').lean();
  const allowedByActor = {
    panchayat_admin: ['sachiv', 'ward_member'],
    district_admin: ['block_admin', 'panchayat_admin', 'sachiv', 'ward_member'],
    state_admin: ['district_admin', 'block_admin'],
    admin: ['district_admin', 'block_admin', 'panchayat_admin', 'sachiv', 'ward_member'],
    super_admin: ['district_admin', 'block_admin', 'panchayat_admin', 'sachiv', 'ward_member'],
  };

  if (!(allowedByActor[actor.role] || []).includes(role)) {
    return res.status(403).json({ message: `Your role (${actor.role}) cannot assign role (${role})` });
  }

  const targetUser = await User.findOne({ email: email.trim().toLowerCase() });
  if (!targetUser) {
    return res.status(404).json({ message: 'No registered user found with this email' });
  }

  // Enforce hierarchy scope
  if (actor.role === 'panchayat_admin') {
    if (!actor.village) return res.status(400).json({ message: 'Your Gram Panchayat is not set yet' });
    targetUser.state = actor.state || targetUser.state;
    targetUser.district = actor.district || targetUser.district;
    targetUser.block = actor.block || targetUser.block;
    targetUser.village = actor.village;
  } else if (actor.role === 'district_admin') {
    if (!actor.district) return res.status(400).json({ message: 'Your District is not set yet' });
    targetUser.state = actor.state || targetUser.state;
    targetUser.district = actor.district;
    if (block) targetUser.block = block.trim();
    if (village) targetUser.village = village.trim();
  } else if (actor.role === 'state_admin') {
    if (!actor.state) return res.status(400).json({ message: 'Your State is not set yet' });
    targetUser.state = actor.state;
    if (district) targetUser.district = district.trim();
    if (block) targetUser.block = block.trim();
    if (village) targetUser.village = village.trim();
  } else {
    if (state) targetUser.state = state.trim();
    if (district) targetUser.district = district.trim();
    if (block) targetUser.block = block.trim();
    if (village) targetUser.village = village.trim();
  }

  targetUser.role = role;
  targetUser.wardNumber = role === 'ward_member' ? (wardNumber || 'Ward 1').trim() : '';
  await targetUser.save();

  res.status(200).json({
    message: `${targetUser.name || targetUser.email} assigned as ${role.replace('_', ' ')}`,
    data: {
      _id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      village: targetUser.village,
      district: targetUser.district,
      wardNumber: targetUser.wardNumber,
    },
  });
}));

router.put('/revoke-member/:id', auth, authorize('panchayat_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const actor = await User.findById(req.userData.userId).select('role state district village').lean();
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) return res.status(404).json({ message: 'Officer not found' });
  if (String(targetUser._id) === String(req.userData.userId)) {
    return res.status(400).json({ message: 'You cannot revoke your own role' });
  }
  if (actor.role === 'panchayat_admin' && (!actor.village || targetUser.village?.toLowerCase() !== actor.village.trim().toLowerCase())) {
    return res.status(403).json({ message: 'Access denied' });
  }
  if (actor.role === 'district_admin' && (!actor.district || targetUser.district?.toLowerCase() !== actor.district.trim().toLowerCase())) {
    return res.status(403).json({ message: 'Access denied' });
  }
  if (actor.role === 'state_admin' && (!actor.state || targetUser.state?.toLowerCase() !== actor.state.trim().toLowerCase())) {
    return res.status(403).json({ message: 'Access denied' });
  }
  targetUser.role = 'user';
  targetUser.wardNumber = '';
  await targetUser.save();
  res.status(200).json({ message: `${targetUser.name || targetUser.email} unassigned to citizen role` });
}));

// ==========================================
// 8. PANCHAYAT / DISTRICT SCOPED NOTICES
// ==========================================

router.get('/notices', asyncHandler(async (req, res) => {
  const { village, block, district, state } = req.query;
  const now = new Date();

  const locationMatchers = [
    { village: { $in: ['', null] }, district: { $in: ['', null] } },
    { village: { $exists: false }, district: { $exists: false } },
  ];
  if (village) locationMatchers.push({ village: exactRx(village) });
  if (block) locationMatchers.push({ block: exactRx(block), village: { $in: ['', null] } });
  if (district) locationMatchers.push({ district: exactRx(district), village: { $in: ['', null] } });
  if (state) locationMatchers.push({ state: exactRx(state), district: { $in: ['', null] }, village: { $in: ['', null] } });

  const notices = await Announcement.find({
    isActive: true,
    $and: [
      { $or: [{ expiryDate: { $exists: false } }, { expiryDate: null }, { expiryDate: { $gt: now } }] },
      { $or: locationMatchers },
    ],
  })
    .populate('createdBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({ data: notices });
}));

router.post('/notices', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'state_admin', 'health_worker', 'krishi_expert', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { title, content, type = 'notice', village, district, state, block, expiryDate, goNumber, attachmentUrl, attachmentName } = req.body;
  if (!title || !content) return res.status(400).json({ message: 'Title and content are required' });
  if (!expiryDate) return res.status(400).json({ message: 'Expiry date is required for notices' });

  const parsedExpiry = new Date(expiryDate);
  if (Number.isNaN(parsedExpiry.getTime())) {
    return res.status(400).json({ message: 'Invalid expiry date' });
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(expiryDate).trim())) {
    parsedExpiry.setHours(23, 59, 59, 999);
  }
  if (parsedExpiry < new Date()) {
    return res.status(400).json({ message: 'Expiry date cannot be in the past' });
  }

  let targetState = (state || '').trim();
  let targetDistrict = (district || '').trim();
  let targetBlock = (block || '').trim();
  let targetVillage = (village || '').trim();

  const officer = await User.findById(req.userData.userId).select('role state district block village').lean();
  if (['panchayat_admin', 'sachiv'].includes(officer.role)) {
    if (!officer.village) return res.status(400).json({ message: 'Your account is not assigned to a Gram Panchayat yet.' });
    targetState = officer.state || '';
    targetDistrict = officer.district || '';
    targetBlock = officer.block || '';
    targetVillage = officer.village;
  } else if (officer.role === 'block_admin') {
    if (!officer.block || !officer.district) return res.status(400).json({ message: 'Your account is not assigned to a Block yet.' });
    targetState = officer.state || '';
    targetDistrict = officer.district;
    targetBlock = officer.block;
    targetVillage = targetVillage || '';
  } else if (officer.role === 'district_admin') {
    if (!officer.district) return res.status(400).json({ message: 'Your account is not assigned to a District yet.' });
    targetState = officer.state || '';
    targetDistrict = officer.district;
    targetVillage = targetVillage || ''; // empty = district-wide notice
  }

  const notice = await Announcement.create({
    title: title.trim(),
    content: content.trim(),
    type: ['notice', 'announcement', 'public_info', 'circular', 'show_cause'].includes(type) ? type : 'notice',
    goNumber: (goNumber || '').trim(),
    attachmentUrl: (attachmentUrl || '').trim(),
    attachmentName: (attachmentName || '').trim(),
    state: targetState,
    district: targetDistrict,
    block: targetBlock,
    village: targetVillage,
    createdBy: req.userData.userId,
    isActive: true,
    expiryDate: parsedExpiry,
  });

  if (notice.type === 'show_cause' && targetVillage) {
    await notifyPanchayatOfficers(req, targetVillage, {
      title: `Show-Cause Notice: ${notice.title}`,
      message: notice.content,
      type: 'alert',
      relatedId: notice._id,
      actionLink: '/panchayat-panel',
    });
  }

  res.status(201).json({ data: notice, message: 'Official notice published successfully' });
}));

router.delete('/notices/:id', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const notice = await Announcement.findById(req.params.id);
  if (!notice) return res.status(404).json({ message: 'Notice not found' });

  const officer = await User.findById(req.userData.userId).select('role village district state').lean();
  if (['panchayat_admin', 'sachiv'].includes(officer.role)) {
    const sameVillage = officer?.village && notice.village?.toLowerCase() === officer.village.trim().toLowerCase();
    if (!sameVillage) return res.status(403).json({ message: 'Access denied' });
  } else if (officer.role === 'block_admin') {
    const sameBlock = officer?.block && notice.block?.toLowerCase() === officer.block.trim().toLowerCase();
    const sameCreator = String(notice.createdBy) === String(req.userData.userId);
    if (!sameBlock && !sameCreator) return res.status(403).json({ message: 'Access denied' });
  } else if (officer.role === 'district_admin') {
    const sameDistrict = officer?.district && notice.district?.toLowerCase() === officer.district.trim().toLowerCase();
    if (!sameDistrict) return res.status(403).json({ message: 'Access denied' });
  } else if (officer.role === 'state_admin') {
    const sameCreator = String(notice.createdBy) === String(req.userData.userId);
    const sameState = officer?.state && notice.state?.toLowerCase() === officer.state.trim().toLowerCase();
    if (!sameCreator && !sameState) return res.status(403).json({ message: 'Access denied' });
  }

  await notice.deleteOne();
  res.status(200).json({ message: 'Notice deleted' });
}));

// ==========================================
// 9. VERIFIED GRAM PANCHAYAT DIRECTORY
// ==========================================

router.get('/directory', asyncHandler(async (req, res) => {
  const { village, district } = req.query;
  const query = { role: { $in: ['panchayat_admin', 'sachiv', 'ward_member', 'district_admin'] }, status: 'active' };
  if (village) {
    query.$or = [
      { village: exactRx(village) },
      ...(district ? [{ role: 'district_admin', district: exactRx(district) }] : []),
    ];
  } else if (district) {
    query.district = exactRx(district);
  }
  const officials = await User.find(query)
    .select('name role wardNumber mobile village district state profileImage')
    .sort({ role: 1, wardNumber: 1 })
    .limit(30)
    .lean();
  res.status(200).json({ data: officials });
}));

// ==========================================
// 10. VIKAS KARYA (PANCHAYAT DEVELOPMENT WORKS)
// ==========================================

router.get('/works', asyncHandler(async (req, res) => {
  const { village, district, state } = req.query;
  const query = {};
  if (state) query.state = exactRx(state);
  if (district) query.district = exactRx(district);
  if (village) query.village = exactRx(village);
  const works = await PanchayatWork.find(query).sort({ createdAt: -1 }).limit(50);
  res.status(200).json({ data: works });
}));

router.post('/works', auth, authorize('panchayat_admin', 'sachiv', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { title, category, description, budget, progress, status, village, block, district, state, wardNumber, gps, startDate, expectedEndDate, photos, imageUrl } = req.body;
  if (!title) return res.status(400).json({ message: 'Work title is required' });

  const officer = await User.findById(req.userData.userId).select('role state district block village').lean();
  let targetState = (state || officer.state || '').trim();
  let targetDistrict = (district || officer.district || '').trim();
  let targetBlock = (block || officer.block || '').trim();
  let targetVillage = (village || officer.village || '').trim();

  if (['panchayat_admin', 'sachiv'].includes(officer.role)) {
    if (!officer.village) return res.status(400).json({ message: 'Your Gram Panchayat is not assigned yet' });
    targetVillage = officer.village;
    targetBlock = officer.block || '';
    targetDistrict = officer.district || '';
    targetState = officer.state || '';
  }

  if (!targetVillage) return res.status(400).json({ message: 'Village / Gram Panchayat is required' });

  const cleanPhotos = Array.isArray(photos)
    ? photos.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 10)
    : [];
  const primaryImage = (imageUrl || cleanPhotos[0] || '').trim();
  if (primaryImage && !cleanPhotos.includes(primaryImage)) {
    cleanPhotos.unshift(primaryImage);
  }
  const normalizedStatus = status === 'In Progress' ? 'Ongoing' : status === 'Sanctioned' ? 'Planned' : status;

  const work = await PanchayatWork.create({
    title: title.trim(),
    category: category || 'Road / Kharanja',
    description: (description || '').trim(),
    imageUrl: primaryImage,
    photos: cleanPhotos,
    budget: Number(budget) || 0,
    progress: Math.min(100, Math.max(0, Number(progress) || 0)),
    status: ['Planned', 'Ongoing', 'Completed'].includes(normalizedStatus) ? normalizedStatus : 'Ongoing',
    state: targetState,
    district: targetDistrict,
    block: targetBlock,
    village: targetVillage,
    wardNumber: (wardNumber || '').trim(),
    ...(gps && Number.isFinite(Number(gps.lat)) && Number.isFinite(Number(gps.lng))
      ? { gps: { lat: Number(gps.lat), lng: Number(gps.lng) } }
      : {}),
    startDate: startDate ? new Date(startDate) : undefined,
    expectedEndDate: expectedEndDate ? new Date(expectedEndDate) : undefined,
    createdBy: req.userData.userId,
  });

  res.status(201).json({ data: work, message: 'Vikas Karya added successfully' });
}));

router.put('/works/:id', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const work = await PanchayatWork.findById(req.params.id);
  if (!work) return res.status(404).json({ message: 'Work record not found' });

  const officer = await User.findById(req.userData.userId).select('role village district').lean();
  if (['panchayat_admin', 'sachiv'].includes(officer.role)) {
    if (!officer.village || work.village.toLowerCase() !== officer.village.trim().toLowerCase()) {
      return res.status(403).json({ message: 'Access denied' });
    }
  } else if (officer.role === 'block_admin' && officer.district) {
    if (work.district && work.district.toLowerCase() !== officer.district.trim().toLowerCase()) {
      return res.status(403).json({ message: 'Access denied' });
    }
  }

  if (req.body.progress !== undefined) work.progress = Math.min(100, Math.max(0, Number(req.body.progress) || 0));
  if (req.body.status) {
    const normalizedStatus = req.body.status === 'In Progress' ? 'Ongoing' : req.body.status === 'Sanctioned' ? 'Planned' : req.body.status;
    if (['Planned', 'Ongoing', 'Completed'].includes(normalizedStatus)) work.status = normalizedStatus;
  }
  if (Array.isArray(req.body.photos)) {
    work.photos = req.body.photos.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 10);
    work.imageUrl = work.photos[0] || '';
  } else if (Array.isArray(req.body.appendPhotos) && req.body.appendPhotos.length > 0) {
    const existing = Array.isArray(work.photos) ? work.photos : (work.imageUrl ? [work.imageUrl] : []);
    const incoming = req.body.appendPhotos.map((p) => String(p || '').trim()).filter(Boolean);
    work.photos = Array.from(new Set([...existing, ...incoming])).slice(0, 10);
    if (!work.imageUrl && work.photos[0]) work.imageUrl = work.photos[0];
  }
  if (work.progress === 100) work.status = 'Completed';
  await work.save();
  res.status(200).json({ data: work, message: 'Work progress updated' });
}));

router.put('/works/:id/social-audit', publicLimiter, optionalAuth, asyncHandler(async (req, res) => {
  const { action, remark } = req.body;
  if (!['verified', 'flagged'].includes(action)) {
    return res.status(400).json({ message: 'Valid action (verified or flagged) is required' });
  }
  const incField = action === 'verified' ? 'socialAudit.verifiedCount' : 'socialAudit.flaggedCount';
  const update = { $inc: { [incField]: 1 } };
  if (remark) update.$set = { 'socialAudit.lastRemark': String(remark).trim() };
  const work = await PanchayatWork.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!work) return res.status(404).json({ message: 'Work record not found' });
  res.status(200).json({ data: work, message: 'Social audit feedback recorded' });
}));

router.delete('/works/:id', auth, authorize('panchayat_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const work = await PanchayatWork.findById(req.params.id);
  if (!work) return res.status(404).json({ message: 'Work record not found' });

  const officer = await User.findById(req.userData.userId).select('role village district').lean();
  if (officer?.role === 'panchayat_admin') {
    if (!officer.village || work.village?.toLowerCase() !== officer.village.trim().toLowerCase()) {
      return res.status(403).json({ message: 'Access denied: Work belongs to another Gram Panchayat' });
    }
  } else if (officer?.role === 'district_admin') {
    if (!officer.district || work.district?.toLowerCase() !== officer.district.trim().toLowerCase()) {
      return res.status(403).json({ message: 'Access denied: Work belongs to another District' });
    }
  }

  await work.deleteOne();
  res.status(200).json({ message: 'Work record deleted' });
}));

// ==========================================
// 7. DYNAMIC ISSUE CATEGORIES & VILLAGE WARDS META
// ==========================================

const DEFAULT_ISSUE_CATEGORIES = [
  { id: 'road', label: 'Road / Kharanja (सड़क / खड़ंजा)' },
  { id: 'electricity', label: 'Electricity / Transformer (बिजली)' },
  { id: 'water', label: 'Handpump / Water (हैंडपंप / पानी)' },
  { id: 'drainage', label: 'Drainage / Safai (नाली / सफाई)' },
  { id: 'streetlight', label: 'Streetlight / Solar (स्ट्रीट लाइट)' },
  { id: 'ration', label: 'Ration / PDS (राशन / कोटा)' },
  { id: 'health', label: 'Health / Anganwadi (स्वास्थ्य / आंगनवाड़ी)' },
  { id: 'agriculture', label: 'Canal / Irrigation (नहर / सिंचाई)' },
  { id: 'other', label: 'Other Gram Issue (अन्य)' },
];

const DEFAULT_WARDS = Array.from({ length: 10 }, (_, i) => `Ward ${i + 1}`);

const buildWardConfigKey = ({ state = '', district = '', village = '' }) => {
  const v = village.trim().toLowerCase();
  const d = district.trim().toLowerCase();
  const s = state.trim().toLowerCase();
  return v ? `panchayat_wards:${s}:${d}:${v}` : 'panchayat_wards:default';
};

// GET /api/complaints/meta — Fetch dynamic issue categories & village wards
router.get('/meta', optionalAuth, asyncHandler(async (req, res) => {
  const { state = '', district = '', village = '' } = req.query;

  // 1. Issue categories from SystemConfig (seed once if absent)
  let catDoc = await SystemConfig.findOne({ key: 'panchayat_issue_categories' }).lean();
  if (!catDoc) {
    catDoc = await SystemConfig.findOneAndUpdate(
      { key: 'panchayat_issue_categories' },
      { $setOnInsert: { value: DEFAULT_ISSUE_CATEGORIES } },
      { upsert: true, new: true }
    ).lean();
  }
  const issueCategories = Array.isArray(catDoc?.value) && catDoc.value.length > 0
    ? catDoc.value
    : DEFAULT_ISSUE_CATEGORIES;

  // 2. Wards from SystemConfig (for this village) + distinct wards from Users/Complaints/Works
  const wardKey = buildWardConfigKey({ state, district, village });
  const [villageWardDoc, defaultWardDoc] = await Promise.all([
    village.trim() ? SystemConfig.findOne({ key: wardKey }).lean() : Promise.resolve(null),
    SystemConfig.findOne({ key: 'panchayat_wards:default' }).lean(),
  ]);

  const wardSet = new Set(
    Array.isArray(villageWardDoc?.value) && villageWardDoc.value.length > 0
      ? villageWardDoc.value
      : (Array.isArray(defaultWardDoc?.value) && defaultWardDoc.value.length > 0
        ? defaultWardDoc.value
        : DEFAULT_WARDS)
  );

  if (village.trim()) {
    const vRx = new RegExp(escapeRegex(village.trim()), 'i');
    const [userWards, compWards, workWards] = await Promise.all([
      User.distinct('wardNumber', { village: vRx, wardNumber: { $nin: [null, ''] } }),
      PanchayatComplaint.distinct('wardNumber', { village: vRx, wardNumber: { $nin: [null, ''] } }),
      PanchayatWork.distinct('wardNumber', { village: vRx, wardNumber: { $nin: [null, ''] } }),
    ]);
    [...userWards, ...compWards, ...workWards].forEach((w) => {
      if (w && String(w).trim()) wardSet.add(String(w).trim());
    });
  }

  const wards = Array.from(wardSet).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );

  res.status(200).json({
    success: true,
    issueCategories,
    wards,
    managedBy: 'Panchayat Admin (Pradhan / Sachiv) & System Admin',
  });
}));

// PUT /api/complaints/meta — Managed by Panchayat Admin (Wards) & Admin/Super Admin (Categories + Wards)
router.put('/meta', auth, authorize('panchayat_admin', 'sachiv', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId).select('role state district village').lean();
  const { issueCategories, wards, state, district, village } = req.body;

  if (Array.isArray(issueCategories) && issueCategories.length > 0) {
    if (!['admin', 'super_admin', 'district_admin', 'panchayat_admin'].includes(officer.role)) {
      return res.status(403).json({ message: 'Not authorized to update issue categories' });
    }
    const cleanCats = issueCategories
      .map((c) => ({
        id: String(c.id || c.label || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        label: String(c.label || '').trim(),
      }))
      .filter((c) => c.label);

    await SystemConfig.findOneAndUpdate(
      { key: 'panchayat_issue_categories' },
      { $set: { value: cleanCats } },
      { upsert: true }
    );
  }

  if (Array.isArray(wards) && wards.length > 0) {
    const targetVillage = ['panchayat_admin', 'sachiv'].includes(officer.role)
      ? (officer.village || village || '')
      : (village || officer.village || '');
    const wardKey = buildWardConfigKey({
      state: state || officer.state || '',
      district: district || officer.district || '',
      village: targetVillage,
    });
    const cleanWards = Array.from(new Set(wards.map((w) => String(w).trim()).filter(Boolean)));
    await SystemConfig.findOneAndUpdate(
      { key: wardKey },
      { $set: { value: cleanWards } },
      { upsert: true }
    );
  }

  res.status(200).json({ success: true, message: 'Panchayat configuration updated' });
}));

// ==========================================
// 7. CSC APPLICATIONS & KRISHI CROP QUERIES
// ==========================================

router.get('/verify-certificate/:id', asyncHandler(async (req, res) => {
  const doc = await CitizenServiceLog.findById(req.params.id)
    .select('logType citizenName schemeOrCrop status village block district state expertReply createdAt updatedAt')
    .lean();
  if (!doc) return res.status(404).json({ message: 'Certificate record not found' });
  res.status(200).json({ data: doc });
}));

router.get('/csc-applications', auth, authorize('user', 'csc_operator', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const user = await User.findById(req.userData.userId).select('role village block district state').lean();
  const query = { logType: 'csc_application' };
  if (user?.role === 'user' || user?.role === 'csc_operator') query.createdBy = req.userData.userId;
  else if (['panchayat_admin', 'lekhpal'].includes(user?.role) && user.village) query.village = exactRx(user.village);
  else if (user?.role === 'lekhpal' && user.district) query.district = exactRx(user.district);
  else if (user?.role === 'block_admin' && user.block) {
    query.block = exactRx(user.block);
    if (user.district) query.district = exactRx(user.district);
  }
  else if (user?.role === 'district_admin' && user.district) query.district = exactRx(user.district);
  else if (user?.role === 'state_admin' && user.state) query.state = exactRx(user.state);
  const data = await CitizenServiceLog.find(query).sort({ createdAt: -1 }).limit(100).lean();
  res.status(200).json({ data });
}));

router.post('/csc-applications', auth, authorize('user', 'csc_operator', 'panchayat_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const user = await User.findById(req.userData.userId).select('name mobile village block district state').lean();
  const { citizenName, citizenMobile, schemeOrCrop, details, documents, village, district, state, block } = req.body;
  const finalName = (citizenName || user?.name || '').trim();
  const finalMobile = (citizenMobile || user?.mobile || '').trim();
  if (!finalName || !schemeOrCrop) {
    return res.status(400).json({ message: 'Citizen name and scheme/certificate name are required' });
  }
  const cleanDocs = Array.isArray(documents)
    ? documents.filter((d) => d && d.url).slice(0, 5).map((d) => ({ url: String(d.url).trim(), name: String(d.name || 'Document').trim() }))
    : [];
  const doc = await CitizenServiceLog.create({
    logType: 'csc_application',
    citizenName: finalName,
    citizenMobile: finalMobile,
    schemeOrCrop: String(schemeOrCrop).trim(),
    details: (details || '').trim(),
    documents: cleanDocs,
    status: 'Submitted',
    village: (village || user?.village || '').trim(),
    block: (block || user?.block || '').trim(),
    district: (district || user?.district || '').trim(),
    state: (state || user?.state || '').trim(),
    createdBy: req.userData.userId,
    handledBy: req.userData.userId,
  });
  res.status(201).json({ data: doc, message: 'Application submitted successfully' });
}));

router.put('/csc-applications/:id', auth, authorize('csc_operator', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { status, expertReply } = req.body;
  const filter = { _id: req.params.id, logType: 'csc_application' };
  if (req.userData.role === 'csc_operator') filter.createdBy = req.userData.userId;
  const doc = await CitizenServiceLog.findOneAndUpdate(
    filter,
    { $set: { ...(status ? { status } : {}), ...(expertReply !== undefined ? { expertReply } : {}), handledBy: req.userData.userId } },
    { new: true }
  );
  if (!doc) return res.status(404).json({ message: 'Application not found' });
  if (doc.createdBy && status) {
    try {
      const notif = await Notification.create({
        user: doc.createdBy,
        title: `${doc.schemeOrCrop}: ${status}`,
        message: expertReply || `Your application status has been updated to ${status}.`,
        type: 'scheme',
        relatedId: doc._id,
        actionLink: '/panchayat?tab=certificates',
      });
      const io = req.app?.get?.('io');
      if (io) io.to(String(doc.createdBy)).emit('notification', notif);
    } catch {}
  }
  res.status(200).json({ data: doc, message: 'Application updated' });
}));

// ==========================================
// 8. CITIZEN FEEDBACK / REOPEN COMPLAINT
// ==========================================

router.put('/:id/feedback', optionalAuth, asyncHandler(async (req, res) => {
  const { action, rating, feedback } = req.body;
  const complaint = await PanchayatComplaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

  if (action === 'reopen') {
    if (complaint.status !== 'Resolved') {
      return res.status(400).json({ message: 'Only resolved complaints can be reopened' });
    }
    complaint.status = 'Submitted';
    complaint.reopenCount = (complaint.reopenCount || 0) + 1;
    complaint.reopenedAt = new Date();
    if (feedback) complaint.citizenFeedback = String(feedback).trim();
    await complaint.save();
    await notifyPanchayatOfficers(req, complaint.village, {
      title: `Complaint Reopened: ${complaint.ticketId}`,
      message: complaint.citizenFeedback || `Citizen reopened ${complaint.category} complaint in ${complaint.village}.`,
      type: 'alert',
      relatedId: complaint._id,
      actionLink: '/panchayat-panel',
    });
    return res.status(200).json({ data: complaint, message: 'Complaint reopened for re-inspection' });
  }

  const numRating = Number(rating);
  if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5' });
  }
  complaint.citizenRating = numRating;
  if (feedback !== undefined) complaint.citizenFeedback = String(feedback).trim();
  await complaint.save();
  res.status(200).json({ data: complaint, message: 'Thank you for your feedback' });
}));

// ==========================================
// 9. GRAM SABHA MEETINGS & RESOLUTIONS
// ==========================================

router.get('/gram-sabha', asyncHandler(async (req, res) => {
  const { village, district, state } = req.query;
  const query = {};
  if (state) query.state = exactRx(state);
  if (district) query.district = exactRx(district);
  if (village) query.village = exactRx(village);
  const meetings = await GramSabhaMeeting.find(query).sort({ meetingDate: -1 }).limit(30).lean();
  res.status(200).json({ data: meetings });
}));

router.post('/gram-sabha', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { title, agenda, meetingDate, venue, village, district, state, block } = req.body;
  if (!title || !meetingDate) return res.status(400).json({ message: 'Meeting title and date are required' });
  const officer = await User.findById(req.userData.userId).select('role state district block village').lean();
  const targetVillage = ['panchayat_admin', 'sachiv'].includes(officer.role) ? officer.village : (village || officer.village || '');
  if (!targetVillage) return res.status(400).json({ message: 'Gram Panchayat / village is required' });

  const doc = await GramSabhaMeeting.create({
    title: title.trim(),
    agenda: (agenda || '').trim(),
    meetingDate: new Date(meetingDate),
    venue: (venue || 'Panchayat Bhawan').trim(),
    state: (state || officer.state || '').trim(),
    district: (district || officer.district || '').trim(),
    block: (block || officer.block || '').trim(),
    village: targetVillage.trim(),
    createdBy: req.userData.userId,
  });
  res.status(201).json({ data: doc, message: 'Gram Sabha meeting scheduled' });
}));

router.put('/gram-sabha/:id', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { status, resolutions, attendanceCount } = req.body;
  const doc = await GramSabhaMeeting.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        ...(status ? { status } : {}),
        ...(resolutions !== undefined ? { resolutions: String(resolutions).trim() } : {}),
        ...(attendanceCount !== undefined ? { attendanceCount: Number(attendanceCount) || 0 } : {}),
      },
    },
    { new: true }
  );
  if (!doc) return res.status(404).json({ message: 'Meeting not found' });
  res.status(200).json({ data: doc, message: 'Gram Sabha record updated' });
}));

// ==========================================
// 10. PANCHAYAT FUND LEDGER (GRANTS vs EXPENDITURE)
// ==========================================

router.get('/funds', asyncHandler(async (req, res) => {
  const { village, district, state, financialYear } = req.query;
  const query = {};
  if (state) query.state = exactRx(state);
  if (district) query.district = exactRx(district);
  if (village) query.village = exactRx(village);
  if (financialYear && financialYear !== 'all') query.financialYear = exactRx(financialYear);
  const entries = await PanchayatFundEntry.find(query).sort({ entryDate: -1 }).limit(100).lean();
  const totalGrants = entries.filter((e) => e.entryType === 'grant_received').reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const totalSpent = entries.filter((e) => e.entryType === 'expenditure').reduce((s, e) => s + (Number(e.amount) || 0), 0);
  res.status(200).json({
    data: entries,
    summary: { totalGrants, totalSpent, balance: totalGrants - totalSpent },
  });
}));

router.post('/funds', auth, authorize('panchayat_admin', 'sachiv', 'block_admin', 'district_admin', 'state_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { entryType, title, schemeSource, amount, referenceNo, entryDate, financialYear, voucherUrl, remarks, village, district, state, block } = req.body;
  if (!['grant_received', 'expenditure'].includes(entryType) || !title || !(Number(amount) >= 0)) {
    return res.status(400).json({ message: 'Valid entryType, title, and amount are required' });
  }
  const parsedDate = entryDate ? new Date(entryDate) : new Date();
  const fyStartYear = parsedDate.getMonth() >= 3 ? parsedDate.getFullYear() : parsedDate.getFullYear() - 1;
  const derivedFY = `${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, '0')}`;
  const officer = await User.findById(req.userData.userId).select('role state district block village').lean();
  const targetVillage = ['panchayat_admin', 'sachiv'].includes(officer.role) ? officer.village : (village || '');
  const targetDistrict = (district || officer.district || '').trim();
  if (!targetVillage && !['state_admin', 'district_admin', 'block_admin', 'admin', 'super_admin'].includes(officer.role)) {
    return res.status(400).json({ message: 'Gram Panchayat / village is required' });
  }
  if (!targetVillage && !targetDistrict) {
    return res.status(400).json({ message: 'Target District or Gram Panchayat is required' });
  }

  const doc = await PanchayatFundEntry.create({
    entryType,
    title: title.trim(),
    schemeSource: (schemeSource || '15th Finance Commission').trim(),
    amount: Number(amount),
    referenceNo: (referenceNo || '').trim(),
    entryDate: parsedDate,
    financialYear: (financialYear || derivedFY).trim(),
    voucherUrl: (voucherUrl || '').trim(),
    remarks: (remarks || '').trim(),
    state: (state || officer.state || '').trim(),
    district: targetDistrict,
    block: (block || officer.block || '').trim(),
    village: (targetVillage || '').trim(),
    createdBy: req.userData.userId,
  });
  if (doc.entryType === 'grant_received' && targetVillage) {
    await notifyPanchayatOfficers(req, targetVillage, {
      title: `Grant Released: ₹${Number(doc.amount || 0).toLocaleString('en-IN')}`,
      message: `${doc.title} (${doc.schemeSource}) allocated to ${targetVillage}.`,
      type: 'system',
      relatedId: doc._id,
      actionLink: '/panchayat-panel',
    });
  }
  res.status(201).json({ data: doc, message: 'Fund ledger entry recorded' });
}));

router.get('/crop-queries', auth, authorize('user', 'krishi_expert', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const user = await User.findById(req.userData.userId).select('role district').lean();
  const query = { logType: 'crop_query' };
  if (user?.role === 'user') query.createdBy = req.userData.userId;
  else if (user?.role === 'krishi_expert' && user.district) query.district = exactRx(user.district);
  const data = await CitizenServiceLog.find(query).sort({ createdAt: -1 }).limit(100).lean();
  res.status(200).json({ data });
}));

router.post('/crop-queries', auth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userData.userId).select('name mobile village block district state').lean();
  const { schemeOrCrop, details } = req.body;
  if (!schemeOrCrop || !details) {
    return res.status(400).json({ message: 'Crop name and issue details are required' });
  }
  const doc = await CitizenServiceLog.create({
    logType: 'crop_query',
    citizenName: user?.name || 'Farmer',
    citizenMobile: user?.mobile || '',
    schemeOrCrop,
    details,
    status: 'Submitted',
    village: user?.village || '',
    block: user?.block || '',
    district: user?.district || '',
    state: user?.state || '',
    createdBy: req.userData.userId,
  });
  res.status(201).json({ data: doc, message: 'Crop query submitted to Krishi Expert' });
}));

router.put('/crop-queries/:id', auth, authorize('krishi_expert', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { expertReply, status = 'Completed' } = req.body;
  if (!expertReply) return res.status(400).json({ message: 'Expert reply is required' });
  const doc = await CitizenServiceLog.findByIdAndUpdate(
    req.params.id,
    { $set: { expertReply, status, handledBy: req.userData.userId } },
    { new: true }
  );
  if (!doc) return res.status(404).json({ message: 'Crop query not found' });
  res.status(200).json({ data: doc, message: 'Expert advice saved' });
}));

// ==========================================
// 7. WARD BENEFICIARY SURVEY LOG & BLOCK FIELD INSPECTIONS
// ==========================================

router.get('/ward-surveys', auth, authorize('ward_member', 'sachiv', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId).select('role village district wardNumber').lean();
  const query = {};
  if (officer?.role === 'ward_member') {
    if (officer.village) query.village = exactRx(officer.village);
    if (officer.wardNumber) query.wardNumber = exactRx(officer.wardNumber);
  } else if (['sachiv', 'panchayat_admin', 'lekhpal'].includes(officer?.role)) {
    if (officer.village) query.village = exactRx(officer.village);
  } else if (req.query.village) {
    query.village = exactRx(req.query.village);
  } else if (officer?.district) {
    query.district = exactRx(officer.district);
  }
  const surveys = await WardSurvey.find(query).sort({ createdAt: -1 }).limit(150).lean();
  res.status(200).json({ data: surveys });
}));

router.post('/ward-surveys', auth, authorize('ward_member', 'sachiv', 'panchayat_admin', 'lekhpal', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { headName, mobile, wardNumber, familyMembers, rationCardType, schemes, eligibilityStatus, remarks, village } = req.body;
  if (!headName) return res.status(400).json({ message: 'Head of household name is required' });
  const officer = await User.findById(req.userData.userId).select('name role state district block village wardNumber').lean();
  const targetVillage = officer?.village || village;
  if (!targetVillage) return res.status(400).json({ message: 'Gram Panchayat / village is required' });

  const doc = await WardSurvey.create({
    headName: headName.trim(),
    mobile: (mobile || '').trim(),
    wardNumber: (wardNumber || officer?.wardNumber || '').trim(),
    familyMembers: Number(familyMembers) || 1,
    rationCardType: ['AAY', 'PHH', 'APL', 'None'].includes(rationCardType) ? rationCardType : 'PHH',
    schemes: Array.isArray(schemes) ? schemes : [],
    eligibilityStatus: ['Eligible', 'Enrolled', 'Pending Verification', 'Not Eligible'].includes(eligibilityStatus) ? eligibilityStatus : 'Eligible',
    remarks: (remarks || '').trim(),
    state: officer?.state || '',
    district: officer?.district || '',
    block: officer?.block || '',
    village: targetVillage.trim(),
    surveyedBy: req.userData.userId,
    surveyedByName: officer?.name || 'Ward Member',
  });
  res.status(201).json({ data: doc, message: 'Household survey logged' });
}));

router.put('/ward-surveys/:id', auth, authorize('ward_member', 'sachiv', 'panchayat_admin', 'lekhpal', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { eligibilityStatus, remarks, schemes } = req.body;
  const update = {};
  if (['Eligible', 'Enrolled', 'Pending Verification', 'Not Eligible'].includes(eligibilityStatus)) update.eligibilityStatus = eligibilityStatus;
  if (remarks !== undefined) update.remarks = String(remarks).trim();
  if (Array.isArray(schemes)) update.schemes = schemes;
  const doc = await WardSurvey.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
  if (!doc) return res.status(404).json({ message: 'Survey record not found' });
  res.status(200).json({ data: doc, message: 'Survey record updated' });
}));

router.get('/inspections', auth, authorize('block_admin', 'district_admin', 'state_admin', 'panchayat_admin', 'sachiv', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const officer = await User.findById(req.userData.userId).select('role state district block village').lean();
  const query = {};
  if (['panchayat_admin', 'sachiv'].includes(officer?.role) && officer.village) query.village = exactRx(officer.village);
  else if (officer?.role === 'block_admin' && officer.block) query.block = exactRx(officer.block);
  else if (officer?.role === 'district_admin' && officer.district) query.district = exactRx(officer.district);
  else if (req.query.block) query.block = exactRx(req.query.block);
  else if (req.query.district) query.district = exactRx(req.query.district);

  const inspections = await BlockInspection.find(query).sort({ visitDate: -1, createdAt: -1 }).limit(150).lean();
  res.status(200).json({ data: inspections });
}));

router.post('/inspections', auth, authorize('block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { village, inspectionType, visitDate, findings, actionRequired, rating, photo } = req.body;
  if (!village || !findings) return res.status(400).json({ message: 'Gram Panchayat and findings are required' });
  const officer = await User.findById(req.userData.userId).select('name state district block').lean();

  const doc = await BlockInspection.create({
    village: village.trim(),
    inspectionType: inspectionType || 'Vikas Karya',
    visitDate: visitDate ? new Date(visitDate) : new Date(),
    findings: findings.trim(),
    actionRequired: (actionRequired || '').trim(),
    rating: ['Satisfactory', 'Needs Improvement', 'Critical'].includes(rating) ? rating : 'Satisfactory',
    photo: (photo || '').trim(),
    state: officer?.state || '',
    district: officer?.district || '',
    block: officer?.block || '',
    inspectedBy: req.userData.userId,
    inspectedByName: officer?.name || 'Block Officer',
  });
  res.status(201).json({ data: doc, message: 'Field inspection visit logged' });
}));

// ==========================================
// 8. PANCHAYAT PUBLIC ASSETS REGISTER
// ==========================================

router.get('/assets', asyncHandler(async (req, res) => {
  const { village, district } = req.query;
  const query = {};
  if (village) query.village = exactRx(village);
  if (district) query.district = exactRx(district);
  const assets = await PanchayatAsset.find(query).sort({ createdAt: -1 }).limit(150).lean();
  res.status(200).json({ data: assets });
}));

router.post('/assets', auth, authorize('panchayat_admin', 'sachiv', 'ward_member', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { name, assetType, wardNumber, location, condition, remarks, village } = req.body;
  if (!name) return res.status(400).json({ message: 'Asset name is required' });
  const officer = await User.findById(req.userData.userId).select('state district block village').lean();
  const targetVillage = officer?.village || village;
  if (!targetVillage) return res.status(400).json({ message: 'Gram Panchayat / village is required' });

  const doc = await PanchayatAsset.create({
    name: name.trim(),
    assetType: assetType || 'Handpump / Water',
    wardNumber: (wardNumber || '').trim(),
    location: (location || '').trim(),
    condition: ['Working', 'Needs Repair', 'Non-Functional'].includes(condition) ? condition : 'Working',
    remarks: (remarks || '').trim(),
    state: officer?.state || '',
    district: officer?.district || '',
    block: officer?.block || '',
    village: targetVillage.trim(),
    updatedBy: req.userData.userId,
  });
  res.status(201).json({ data: doc, message: 'Public asset registered' });
}));

router.put('/assets/:id', auth, authorize('panchayat_admin', 'sachiv', 'ward_member', 'block_admin', 'district_admin', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { condition, remarks } = req.body;
  const update = { updatedBy: req.userData.userId };
  if (['Working', 'Needs Repair', 'Non-Functional'].includes(condition)) update.condition = condition;
  if (remarks !== undefined) update.remarks = String(remarks).trim();
  const doc = await PanchayatAsset.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
  if (!doc) return res.status(404).json({ message: 'Asset not found' });
  res.status(200).json({ data: doc, message: 'Asset condition updated' });
}));

module.exports = router;
