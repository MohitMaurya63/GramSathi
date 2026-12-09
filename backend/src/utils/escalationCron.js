const cron = require('node-cron');
const PanchayatComplaint = require('../models/PanchayatComplaint');
const Notification = require('../models/Notification');
const User = require('../models/User');

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactRx = (s = '') => new RegExp(`^${escapeRegex(s.trim())}$`, 'i');

const runSlaEscalation = async (io = null) => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fifteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);

  let escalatedToBlock = 0;
  let escalatedToDistrict = 0;

  try {
    // 1. Level 0 -> Level 1 (Block BDO) after 7 days in Submitted
    const blockTargets = await PanchayatComplaint.find({
      status: 'Submitted',
      $or: [{ escalationLevel: 0 }, { escalationLevel: { $exists: false } }],
      createdAt: { $lte: sevenDaysAgo },
    }).limit(100);

    for (const c of blockTargets) {
      c.escalationLevel = 1;
      c.escalatedAt = now;
      await c.save();
      escalatedToBlock++;
      if (c.block && c.district) {
        const bdos = await User.find({
          role: 'block_admin',
          district: exactRx(c.district),
          block: exactRx(c.block),
        }).select('_id').lean();
        if (bdos.length) {
          const docs = await Notification.insertMany(bdos.map((b) => ({
            user: b._id,
            title: `SLA Escalated to Block: ${c.ticketId}`,
            message: `${c.category} complaint in ${c.village} has been pending >7 days.`,
            type: 'alert',
            relatedId: c._id,
            actionLink: '/block-panel',
          })));
          if (io) docs.forEach((d) => io.to(String(d.user)).emit('notification', d));
        }
      }
    }

    // 2. Level 1 -> Level 2 (District DM) after 15 days in Submitted
    const districtTargets = await PanchayatComplaint.find({
      status: 'Submitted',
      escalationLevel: 1,
      createdAt: { $lte: fifteenDaysAgo },
    }).limit(100);

    for (const c of districtTargets) {
      c.escalationLevel = 2;
      c.escalatedAt = now;
      await c.save();
      escalatedToDistrict++;
      if (c.district) {
        const dms = await User.find({
          role: 'district_admin',
          district: exactRx(c.district),
        }).select('_id').lean();
        if (dms.length) {
          const docs = await Notification.insertMany(dms.map((d) => ({
            user: d._id,
            title: `SLA Escalated to District: ${c.ticketId}`,
            message: `${c.category} complaint in ${c.village} has been pending >15 days.`,
            type: 'alert',
            relatedId: c._id,
            actionLink: '/district-panel',
          })));
          if (io) docs.forEach((n) => io.to(String(n.user)).emit('notification', n));
        }
      }
    }
  } catch (err) {
    console.error('SLA escalation cron error:', err.message);
  }

  return { escalatedToBlock, escalatedToDistrict };
};

const startEscalationCron = (io = null) => {
  // Run every day at 07:00 AM IST
  cron.schedule('0 7 * * *', () => {
    runSlaEscalation(io);
  }, { timezone: 'Asia/Kolkata' });
};

module.exports = { runSlaEscalation, startEscalationCron };
