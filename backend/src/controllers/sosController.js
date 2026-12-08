const User = require('../models/User');
const Notification = require('../models/Notification');
const SOSLog = require('../models/SOSLog');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');

// ─── Twilio SMS Service ────────────────────────────────────────────────────
const getSMSClient = () => {
  const {
    TWILIO_ACCOUNT_SID,
    TWILIO_API_KEY_SID,
    TWILIO_API_KEY_SECRET,
    TWILIO_AUTH_TOKEN
  } = process.env;

  const hasApiKey = TWILIO_API_KEY_SID && TWILIO_API_KEY_SECRET &&
    !TWILIO_API_KEY_SID.includes('your') && !TWILIO_API_KEY_SECRET.includes('your');

  const hasAuthToken = TWILIO_AUTH_TOKEN && !TWILIO_AUTH_TOKEN.includes('your');

  const hasAccountSid = TWILIO_ACCOUNT_SID && !TWILIO_ACCOUNT_SID.includes('your');

  if (!hasAccountSid || (!hasApiKey && !hasAuthToken)) {
    return null; // Simulation mode
  }

  const twilio = require('twilio');

  if (hasApiKey) {
    // API Key authentication (SK... + Secret) — more secure
    return twilio(TWILIO_API_KEY_SID, TWILIO_API_KEY_SECRET, {
      accountSid: TWILIO_ACCOUNT_SID
    });
  }

  // Fallback: Account SID + Auth Token
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
};

const sendSMSAlert = async (to, message) => {
  const client = getSMSClient();
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!client || !fromNumber || fromNumber === 'PENDING_GET_FROM_CONSOLE') {
    // Simulation mode — log only
    console.log(`\n📱 [SIMULATED SMS] → ${to}`);
    console.log(`   MESSAGE: ${message}`);
    return { status: 'simulated', to };
  }

  try {
    const result = await client.messages.create({
      body: message,
      from: fromNumber,
      to
    });
    console.log(`✅ [SMS SENT] → ${to} | SID: ${result.sid}`);
    return { status: 'sent', to, sid: result.sid };
  } catch (err) {
    console.error(`❌ [SMS FAILED] → ${to}:`, err.message);
    return { status: 'failed', to, error: err.message };
  }
};

// ─── Trigger SOS ──────────────────────────────────────────────────────────
exports.triggerSOS = asyncHandler(async (req, res) => {
  const { latitude, longitude, address } = req.body;

  // User can be null if not logged in (optionalAuth)
  const user = req.userData ? await User.findById(req.userData.userId) : null;

  const userName = user?.name || 'Anonymous Resident';
  const userMobile = user?.mobile || null;
  const userVillage = user?.village || 'Unknown Village';
  const userDistrict = user?.district || 'Unknown District';

  const alertSMS = `🚨 GRAMSATHI EMERGENCY SOS 🚨\n${userName} (${userMobile || 'No Mobile'}) from ${userVillage}, ${userDistrict} has triggered PANIC ALERT!\nGPS: https://maps.google.com/?q=${latitude},${longitude}\nPlease respond immediately!`;

  // ── 1. Save SOS log to database ──────────────────────────────────────
  const sosLog = new SOSLog({
    userId: user?._id || null,
    userName,
    userMobile,
    userVillage,
    userDistrict,
    latitude: parseFloat(latitude) || 0,
    longitude: parseFloat(longitude) || 0,
    address: address || '',
    status: 'sent',
    smsStatus: 'pending'
  });

  // ── 2. Notify in-app: super admins ALWAYS + district admins/providers ─
  const superAdmins = await User.find({ role: 'super_admin' }).limit(10);

  const districtAdmins = userDistrict !== 'Unknown District'
    ? await User.find({
        role: { $in: ['admin', 'provider'] },
        district: userDistrict
      }).limit(20)
    : [];

  // Merge unique recipients
  const recipientMap = new Map();
  [...superAdmins, ...districtAdmins].forEach(r => recipientMap.set(r._id.toString(), r));
  const alertRecipients = Array.from(recipientMap.values());

  sosLog.respondersNotified = alertRecipients.length;

  // Create in-app notifications with actionLink to SOS History
  const notifPromises = alertRecipients.map(recipient =>
    new Notification({
      user: recipient._id,
      title: '🚨 URGENT SOS ALERT (आपातकालीन संदेश)',
      message: `Emergency by ${userName} from ${userVillage}, ${userDistrict}. GPS: (${latitude}, ${longitude}). Click to view details.`,
      type: 'sos',
      actionLink: '/sos-history',
      isRead: false
    }).save()
  );
  await Promise.all(notifPromises);

  // Also notify the SOS user themselves (if logged in)
  if (user) {
    await new Notification({
      user: user._id,
      title: '✅ Your SOS Alert Was Sent',
      message: `Your emergency SOS alert has been dispatched. ${alertRecipients.length} local responders notified. Stay calm and wait for help.`,
      type: 'sos',
      actionLink: '/sos-history',
      isRead: false
    }).save();
  }

  // ── 3. Send SMS to admins with mobile numbers ─────────────────────
  const adminMobiles = alertRecipients
    .filter(r => r.mobile)
    .map(r => r.mobile);

  // Also include emergency contact numbers from env
  const emergencyContacts = process.env.SOS_EMERGENCY_CONTACTS
    ? process.env.SOS_EMERGENCY_CONTACTS.split(',').map(n => n.trim())
    : [];

  const allSMSTargets = [...new Set([...adminMobiles, ...emergencyContacts])];
  sosLog.smsSentTo = allSMSTargets;

  let smsResults = [];
  if (allSMSTargets.length > 0) {
    smsResults = await Promise.all(allSMSTargets.map(mobile => sendSMSAlert(mobile, alertSMS)));
    const allSent = smsResults.every(r => r.status === 'sent');
    const allSimulated = smsResults.every(r => r.status === 'simulated');
    sosLog.smsStatus = allSent ? 'sent' : allSimulated ? 'simulated' : 'partial';
  } else {
    sosLog.smsStatus = 'simulated';
    // Log for development
    console.log('\n🚨🚨🚨 EMERGENCY PANIC BROADCAST 🚨🚨🚨');
    console.log(`[USER]: ${userName} | Mobile: ${userMobile}`);
    console.log(`[LOCATION]: ${userVillage}, ${userDistrict}`);
    console.log(`[GPS]: Lat ${latitude}, Lng ${longitude}`);
    console.log(`[RESPONDERS NOTIFIED]: ${alertRecipients.length}`);
    console.log('[NOTE]: Add TWILIO credentials to .env and SOS_EMERGENCY_CONTACTS for real SMS');
    console.log('🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨🚨\n');
  }

  await sosLog.save();

  // ── 4. Send Email Alert ───────────────────────────────────────────────
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const mapsLink = latitude && longitude
      ? `https://maps.google.com/?q=${latitude},${longitude}`
      : 'GPS not available';

    const emailHTML = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #dc2626, #9f1239); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">🚨 SOS EMERGENCY ALERT</h1>
          <p style="color: #fca5a5; margin: 8px 0 0;">GramSathi Emergency System</p>
        </div>
        <div style="background: #fff7f7; border: 1px solid #fecaca; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #7f1d1d; width: 40%;">👤 Name:</td>
              <td style="padding: 8px 0; color: #1e293b;">${userName}</td>
            </tr>
            <tr style="background: #fee2e2;">
              <td style="padding: 8px 4px; font-weight: bold; color: #7f1d1d;">📱 Mobile:</td>
              <td style="padding: 8px 4px; color: #1e293b;">${userMobile || 'Not provided'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #7f1d1d;">📍 Village:</td>
              <td style="padding: 8px 0; color: #1e293b;">${userVillage}, ${userDistrict}</td>
            </tr>
            <tr style="background: #fee2e2;">
              <td style="padding: 8px 4px; font-weight: bold; color: #7f1d1d;">🗺️ GPS:</td>
              <td style="padding: 8px 4px;">
                <a href="${mapsLink}" style="color: #2563eb; font-weight: bold;">View on Google Maps</a><br>
                <span style="font-size: 12px; color: #64748b;">Lat: ${latitude}, Lng: ${longitude}</span>
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #7f1d1d;">⏰ Time:</td>
              <td style="padding: 8px 0; color: #1e293b;">${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (IST)</td>
            </tr>
            <tr style="background: #fee2e2;">
              <td style="padding: 8px 4px; font-weight: bold; color: #7f1d1d;">👮 Notified:</td>
              <td style="padding: 8px 4px; color: #1e293b;">${alertRecipients.length} local responders</td>
            </tr>
          </table>

          <div style="margin-top: 20px; text-align: center;">
            <a href="${process.env.FRONTEND_URL}/sos-history" 
               style="background: #dc2626; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">
              📋 View SOS Alert Log
            </a>
          </div>

          <p style="margin-top: 20px; font-size: 12px; color: #94a3b8; text-align: center;">
            This is an automated emergency alert from GramSathi Platform.<br>
            Please respond immediately if you are the assigned responder.
          </p>
        </div>
      </div>
    `;

    const adminEmails = alertRecipients.filter(r => r.email).map(r => r.email);
    const allEmailTargets = [...new Set([
      ...adminEmails,
      process.env.EMAIL_USER // Always notify system admin
    ])].filter(Boolean);

    await transporter.sendMail({
      from: `"GramSathi SOS 🚨" <${process.env.EMAIL_USER}>`,
      to: allEmailTargets.join(', '),
      subject: `🚨 SOS EMERGENCY — ${userName} from ${userVillage}, ${userDistrict}`,
      html: emailHTML
    });

    console.log(`✅ [EMAIL SENT] SOS alert emailed to: ${allEmailTargets.join(', ')}`);
  } catch (emailErr) {
    console.error('❌ [EMAIL FAILED]:', emailErr.message);
    // Non-fatal — SOS was still saved and in-app notifications sent
  }

  // ── 5. Log activity ──────────────────────────────────────────────────
  await logActivity({
    req,
    userId: user?._id,
    action: 'EMERGENCY_SOS_TRIGGERED',
    details: `SOS triggered by ${userName} from ${userVillage}, ${userDistrict}. Responders: ${alertRecipients.length}`,
    metadata: { latitude, longitude, sosLogId: sosLog._id }
  });

  res.status(200).json({
    message: 'SOS alert triggered. Emergency responders and admins have been notified.',
    sosId: sosLog._id,
    respondersNotified: alertRecipients.length,
    smsStatus: sosLog.smsStatus,
    coordinates: { latitude, longitude }
  });
});

// ─── Get SOS Logs (Admin + Health Worker village-scoped + own user) ─────────
exports.getSOSLogs = asyncHandler(async (req, res) => {
  const { role, userId } = req.userData;
  const { page = 1, limit = 20, status } = req.query;

  const query = {};
  if (role === 'health_worker') {
    const hw = await User.findById(userId).select('village district').lean();
    if (hw?.village) {
      query.village = new RegExp(`^${hw.village.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    } else if (hw?.district) {
      query.district = new RegExp(`^${hw.district.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    } else {
      query.userId = userId;
    }
  } else if (role !== 'admin' && role !== 'super_admin') {
    query.userId = userId; // Users can only see their own
  }
  if (status) query.status = status;

  const logs = await SOSLog.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

  const total = await SOSLog.countDocuments(query);

  res.status(200).json({ logs, total, page: parseInt(page) });
});

// ─── Update SOS Log Status (Admin only) ──────────────────────────────────
exports.updateSOSStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body;

  const log = await SOSLog.findByIdAndUpdate(
    id,
    {
      status,
      notes,
      ...(status === 'resolved' && { resolvedAt: new Date(), resolvedBy: req.userData.userId })
    },
    { new: true }
  );

  if (!log) return res.status(404).json({ message: 'SOS log not found' });

  res.status(200).json({ message: 'SOS status updated', log });
});
