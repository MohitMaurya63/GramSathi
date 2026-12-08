const express = require('express');
const router = express.Router();
const SupportMessage = require('../models/SupportMessage');
const optionalAuth = require('../middleware/optionalAuth');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/support — Submit a support / help message
router.post('/', optionalAuth, asyncHandler(async (req, res) => {
  const { name, phone, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ message: 'Name and message are required' });
  }
  const doc = await SupportMessage.create({
    user: req.user?.id || req.user?._id || undefined,
    name,
    phone: phone || '',
    message,
  });
  res.status(201).json({ data: doc, message: 'Support message submitted' });
}));

// GET /api/support — Admin view of support messages
router.get('/', auth, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const messages = await SupportMessage.find().sort({ createdAt: -1 }).limit(100);
  res.status(200).json({ data: messages });
}));

// PUT /api/support/:id — Update support ticket status
router.put('/:id', auth, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { status } = req.body;
  const updated = await SupportMessage.findByIdAndUpdate(
    req.params.id,
    { status: status || 'resolved' },
    { new: true }
  );
  if (!updated) return res.status(404).json({ message: 'Support message not found' });
  res.status(200).json({ data: updated, message: 'Support ticket updated' });
}));

// DELETE /api/support/:id — Delete support ticket
router.delete('/:id', auth, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const deleted = await SupportMessage.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: 'Support message not found' });
  res.status(200).json({ message: 'Support ticket deleted' });
}));

module.exports = router;
