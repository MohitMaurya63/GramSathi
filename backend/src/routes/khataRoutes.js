const express = require('express');
const router = express.Router();
const KisanKhata = require('../models/KisanKhata');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/khata — Get logged-in farmer's Khata entries
router.get('/', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const entries = await KisanKhata.find({ user: userId }).sort({ createdAt: -1 }).limit(200);
  res.status(200).json({ data: entries });
}));

// POST /api/khata — Add a new Khata entry
router.post('/', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const { type, category, crop, amount, date, note } = req.body;
  if (!type || !category || !crop || !amount || !date) {
    return res.status(400).json({ message: 'Missing required Khata fields' });
  }
  const entry = await KisanKhata.create({
    user: userId,
    type,
    category,
    crop,
    amount: Number(amount),
    date,
    note: note || '',
  });
  res.status(201).json({ data: entry });
}));

// DELETE /api/khata/:id — Remove an entry belonging to logged-in user
router.delete('/:id', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const deleted = await KisanKhata.findOneAndDelete({ _id: req.params.id, user: userId });
  if (!deleted) return res.status(404).json({ message: 'Entry not found' });
  res.status(200).json({ message: 'Entry deleted' });
}));

module.exports = router;
