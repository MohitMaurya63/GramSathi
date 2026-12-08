const axios = require('axios');

/**
 * Production SMS & WhatsApp Notification Service (India)
 * - Fast2SMS for OTP & Transactional SMS (set FAST2SMS_API_KEY in .env)
 * - Meta WhatsApp Cloud API for Booking Alerts (set WHATSAPP_TOKEN & WHATSAPP_PHONE_ID in .env)
 * Falls back gracefully to console log in dev when keys are not configured.
 */

const normalizeIndianPhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(-10);
};

exports.sendSMS = async ({ phone, message }) => {
  const cleanPhone = normalizeIndianPhone(phone);
  if (!cleanPhone || cleanPhone.length !== 10) {
    return { sent: false, reason: 'Invalid 10-digit Indian mobile number' };
  }

  const apiKey = process.env.FAST2SMS_API_KEY;
  if (!apiKey) {
    console.info(`[SMS-DEV-FALLBACK] To +91${cleanPhone}: ${message}`);
    return { sent: false, simulated: true, reason: 'FAST2SMS_API_KEY not configured' };
  }

  try {
    const res = await axios.post(
      'https://www.fast2sms.com/dev/bulkV2',
      {
        route: 'q',
        message,
        language: 'english',
        flash: 0,
        numbers: cleanPhone
      },
      {
        headers: {
          authorization: apiKey,
          'Content-Type': 'application/json'
        },
        timeout: 8000
      }
    );
    return { sent: true, provider: 'fast2sms', data: res.data };
  } catch (err) {
    console.error('Fast2SMS error:', err.response?.data || err.message);
    return { sent: false, reason: err.message };
  }
};

exports.sendWhatsAppAlert = async ({ phone, text }) => {
  const cleanPhone = normalizeIndianPhone(phone);
  if (!cleanPhone || cleanPhone.length !== 10) {
    return { sent: false, reason: 'Invalid mobile number' };
  }

  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  if (!token || !phoneId) {
    console.info(`[WHATSAPP-DEV-FALLBACK] To 91${cleanPhone}: ${text}`);
    return { sent: false, simulated: true, reason: 'WHATSAPP_TOKEN / WHATSAPP_PHONE_ID not configured' };
  }

  try {
    const res = await axios.post(
      `https://graph.facebook.com/v19.0/${phoneId}/messages`,
      {
        messaging_product: 'whatsapp',
        to: `91${cleanPhone}`,
        type: 'text',
        text: { body: text }
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 8000
      }
    );
    return { sent: true, provider: 'whatsapp-cloud', data: res.data };
  } catch (err) {
    console.error('WhatsApp Cloud API error:', err.response?.data || err.message);
    return { sent: false, reason: err.message };
  }
};
