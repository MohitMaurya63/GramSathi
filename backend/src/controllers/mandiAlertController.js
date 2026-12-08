const MandiAlert = require('../models/MandiAlert');
const MandiCache = require('../models/MandiCache');
const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');

exports.createAlert = asyncHandler(async (req, res) => {
  const { cropName, targetPrice, alertType } = req.body;

  if (!cropName || !targetPrice || !alertType) {
    return res.status(400).json({ message: "Crop name, target price, and alert type are required" });
  }

  const alert = new MandiAlert({
    userId: req.userData.userId,
    cropName,
    targetPrice: parseFloat(targetPrice),
    alertType,
    status: 'active'
  });

  await alert.save();

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'MANDI_ALERT_CREATE',
    details: `Created Mandi Price Alert for ${cropName} when price is ${alertType} ₹${targetPrice}`
  });

  res.status(201).json({ message: "Mandi price alert registered successfully", alert });
});

exports.getAlerts = asyncHandler(async (req, res) => {
  // Return empty array for unauthenticated users (public access)
  if (!req.userData) {
    return res.status(200).json([]);
  }
  const alerts = await MandiAlert.find({ userId: req.userData.userId }).sort({ createdAt: -1 });
  res.status(200).json(alerts);
});

exports.deleteAlert = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const alert = await MandiAlert.findOneAndDelete({ _id: id, userId: req.userData.userId });

  if (!alert) {
    return res.status(404).json({ message: "Alert not found or unauthorized" });
  }

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'MANDI_ALERT_DELETE',
    details: `Deleted Mandi Price Alert for ${alert.cropName}`
  });

  res.status(200).json({ message: "Alert deleted successfully" });
});

// Trigger checks matching active alerts with latest cached mandi prices
exports.checkMandiAlerts = async () => {
  try {
    const activeAlerts = await MandiAlert.find({ status: 'active' });
    if (activeAlerts.length === 0) return;

    console.log(`[MandiAlertService] Checking ${activeAlerts.length} active Mandi alerts...`);

    for (const alert of activeAlerts) {
      // Find latest modal price for this crop
      const latestPrice = await MandiCache.findOne({ 
        cropName: { $regex: new RegExp(alert.cropName, 'i') } 
      }).sort({ date: -1 });

      if (!latestPrice) continue;

      const currentPrice = latestPrice.modalPrice;
      let isTriggered = false;

      if (alert.alertType === 'above' && currentPrice >= alert.targetPrice) {
        isTriggered = true;
      } else if (alert.alertType === 'below' && currentPrice <= alert.targetPrice) {
        isTriggered = true;
      }

      if (isTriggered) {
        // Update alert status
        alert.status = 'triggered';
        await alert.save();

        const messageText = `Mandi Alert Triggered: ${alert.cropName} price is now ₹${currentPrice} in ${latestPrice.marketName}, which is ${alert.alertType} your target price of ₹${alert.targetPrice}!`;

        // Create in-app notification
        const notification = new Notification({
          user: alert.userId,
          title: "Mandi Price Alert (मंडी भाव अलर्ट)",
          message: messageText,
          type: "system",
          isRead: false
        });
        await notification.save();

        // Print/log simulated dispatch
        console.log(`\n========================================`);
        console.log(`SIMULATED SMS/EMAIL DISPATCH TO USER [ID: ${alert.userId}]:`);
        console.log(`MESSAGE: ${messageText}`);
        console.log(`========================================\n`);

        await logActivity({
          userId: alert.userId,
          action: 'MANDI_ALERT_TRIGGERED',
          details: messageText,
          metadata: { cropName: alert.cropName, targetPrice: alert.targetPrice, currentPrice }
        });
      }
    }
  } catch (error) {
    console.error("[MandiAlertService] Error during alert check:", error.message);
  }
};
