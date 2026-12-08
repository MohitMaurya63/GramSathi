const express = require('express');
const router = express.Router();
const ServiceCategory = require('../models/ServiceCategory');
const DynamicServiceListing = require('../models/DynamicServiceListing');
const Tractor = require('../models/Tractor');
const JCB = require('../models/JCB');
const Labour = require('../models/Labour');
const Electrician = require('../models/Electrician');
const Plumber = require('../models/Plumber');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

// Core built-in services live counts
router.get('/core-summary', async (req, res) => {
  try {
    const [tractor, jcb, labour, electrician, plumber] = await Promise.all([
      Tractor.countDocuments(),
      JCB.countDocuments(),
      Labour.countDocuments(),
      Electrician.countDocuments(),
      Plumber.countDocuments()
    ]);
    res.status(200).json({ data: { tractor, jcb, labour, electrician, plumber } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const makeSlug = (text = '') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `service-${Date.now()}`;

// ==========================================
// 1. DYNAMIC SERVICE CATEGORIES
// ==========================================

// Public: list active categories (or all when ?all=true for admin) with live listing counts
router.get('/categories', async (req, res) => {
  try {
    const includeInactive = req.query.all === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { hindiName: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const categories = await ServiceCategory.find(filter).sort({ createdAt: -1 }).lean();

    const counts = await DynamicServiceListing.aggregate([
      { $match: includeInactive ? {} : { status: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    counts.forEach((c) => {
      countMap[String(c._id)] = c.count;
    });

    const data = categories.map((cat) => ({
      ...cat,
      listingsCount: countMap[String(cat._id)] || 0
    }));

    res.status(200).json({ data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: create new service category
router.post('/categories', auth, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { name, hindiName, icon, color, rateUnit, description, isActive = true } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Service category name is required' });
    }

    let slug = makeSlug(name);
    const exists = await ServiceCategory.findOne({ slug });
    if (exists) {
      return res.status(400).json({ message: `Service category "${name}" already exists` });
    }

    const category = await ServiceCategory.create({
      name: name.trim(),
      hindiName: hindiName?.trim() || '',
      slug,
      icon: icon || 'Wrench',
      color: color || 'emerald',
      rateUnit: rateUnit || '/visit',
      description: description?.trim() || '',
      isActive: Boolean(isActive),
      createdBy: req.userData.userId
    });

    res.status(201).json({ message: 'Service category created successfully', data: category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: update service category
router.put('/categories/:id', auth, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { name, hindiName, icon, color, rateUnit, description, isActive } = req.body;
    const update = {};
    if (name !== undefined && name.trim()) {
      update.name = name.trim();
      update.slug = makeSlug(name);
    }
    if (hindiName !== undefined) update.hindiName = hindiName.trim();
    if (icon !== undefined) update.icon = icon;
    if (color !== undefined) update.color = color;
    if (rateUnit !== undefined) update.rateUnit = rateUnit;
    if (description !== undefined) update.description = description.trim();
    if (isActive !== undefined) update.isActive = Boolean(isActive);

    const category = await ServiceCategory.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true
    });
    if (!category) return res.status(404).json({ message: 'Service category not found' });

    res.status(200).json({ message: 'Service category updated successfully', data: category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: delete service category & its listings
router.delete('/categories/:id', auth, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const category = await ServiceCategory.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ message: 'Service category not found' });

    await DynamicServiceListing.deleteMany({ category: req.params.id });
    res.status(200).json({ message: 'Service category and its listings deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==========================================
// 2. DYNAMIC SERVICE LISTINGS
// ==========================================

// Provider: get my own dynamic service listings
router.get('/my-listings', auth, async (req, res) => {
  try {
    const data = await DynamicServiceListing.find({ owner: req.userData.userId })
      .populate('category', 'name hindiName slug icon color rateUnit')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Public: list service listings with optional filters
router.get('/listings', async (req, res) => {
  try {
    const {
      category,
      slug,
      search,
      village,
      district,
      state,
      isAvailable,
      minPrice,
      maxPrice,
      minRating,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};
    if (category && category !== 'all') {
      query.category = category;
    } else if (slug) {
      const catDoc = await ServiceCategory.findOne({ slug }).lean();
      if (!catDoc) return res.status(200).json({ data: [], pagination: { total: 0, pages: 1, current: 1, limit: 20 } });
      query.category = catDoc._id;
    }

    if (req.query.includeAll !== 'true') {
      query.status = 'approved';
    }
    if (village) query.village = { $regex: village, $options: 'i' };
    if (district) query.district = { $regex: district, $options: 'i' };
    if (state) query.state = { $regex: state, $options: 'i' };
    if (isAvailable === 'true') query.isAvailable = true;
    if (isAvailable === 'false') query.isAvailable = false;
    if (minPrice || maxPrice) {
      query.rate = {};
      if (minPrice) query.rate.$gte = Number(minPrice);
      if (maxPrice) query.rate.$lte = Number(maxPrice);
    }
    if (minRating) query.rating = { $gte: Number(minRating) };
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { providerName: { $regex: search, $options: 'i' } },
        { village: { $regex: search, $options: 'i' } },
        { district: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [data, total] = await Promise.all([
      DynamicServiceListing.find(query)
        .populate('category', 'name hindiName slug icon color rateUnit')
        .populate('owner', 'name mobile verification')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      DynamicServiceListing.countDocuments(query)
    ]);

    res.status(200).json({
      data,
      pagination: {
        total,
        pages: Math.max(1, Math.ceil(total / limitNum)),
        current: pageNum,
        limit: limitNum
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create listing (Admin, Super Admin, or Provider)
router.post('/listings', auth, authorize('provider', 'admin', 'super_admin'), async (req, res) => {
  try {
    const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
    const {
      category,
      title,
      providerName,
      mobile,
      rate,
      experienceYears,
      description,
      village,
      block,
      district,
      state,
      isAvailable = true,
      status
    } = req.body;

    if (!category || !title || !village || rate === undefined) {
      return res.status(400).json({ message: 'Category, title, village, and rate are required' });
    }

    const listing = await DynamicServiceListing.create({
      category,
      owner: req.userData.userId,
      title: title.trim(),
      providerName: providerName?.trim() || '',
      mobile: mobile?.trim() || '',
      rate: Number(rate),
      experienceYears: Number(experienceYears) || 0,
      description: description?.trim() || '',
      village: village.trim(),
      block: block?.trim() || '',
      district: district?.trim() || '',
      state: state?.trim() || '',
      isAvailable: Boolean(isAvailable),
      status: isAdmin ? status || 'approved' : 'pending'
    });

    res.status(201).json({ message: 'Service listing created successfully', data: listing });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update listing (Owner or Admin/Super Admin)
router.put('/listings/:id', auth, authorize('provider', 'admin', 'super_admin'), async (req, res) => {
  try {
    const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
    const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.userData.userId };

    const listing = await DynamicServiceListing.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true
    });
    if (!listing) return res.status(404).json({ message: 'Listing not found or unauthorized' });

    res.status(200).json({ message: 'Service listing updated successfully', data: listing });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete listing (Owner or Admin/Super Admin)
router.delete('/listings/:id', auth, authorize('provider', 'admin', 'super_admin'), async (req, res) => {
  try {
    const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
    const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.userData.userId };

    const listing = await DynamicServiceListing.findOneAndDelete(filter);
    if (!listing) return res.status(404).json({ message: 'Listing not found or unauthorized' });

    res.status(200).json({ message: 'Service listing deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
