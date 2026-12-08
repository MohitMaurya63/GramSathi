const BusinessListing = require('../models/BusinessListing');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');

exports.createBusiness = asyncHandler(async (req, res) => {
  const { businessName, category, phone, ownerName, village, district, state, description, imageUrl } = req.body;

  if (!businessName || !category || !phone || !ownerName || !village || !district || !state || !description) {
    return res.status(400).json({ message: "All mandatory fields are required" });
  }

  const business = new BusinessListing({
    businessName,
    category,
    phone,
    ownerName,
    village,
    district,
    state,
    description,
    imageUrl,
    userId: req.userData.userId
  });

  await business.save();

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'BUSINESS_CREATE',
    details: `Registered business: ${businessName} under category ${category}`
  });

  res.status(201).json({ message: "Business registered successfully", business });
});

exports.getBusinesses = asyncHandler(async (req, res) => {
  const { search, category, village, district } = req.query;
  const filter = { isActive: true };

  if (category) filter.category = category;
  if (village) filter.village = { $regex: new RegExp(village, 'i') };
  if (district) filter.district = { $regex: new RegExp(district, 'i') };

  if (search) {
    filter.$text = { $search: search };
  }

  const listings = await BusinessListing.find(filter).sort({ createdAt: -1 });
  res.status(200).json(listings);
});

exports.deleteBusiness = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const listing = await BusinessListing.findOneAndDelete({ _id: id, userId: req.userData.userId });

  if (!listing) {
    return res.status(404).json({ message: "Listing not found or unauthorized" });
  }

  logActivity({
    req,
    userId: req.userData.userId,
    action: 'BUSINESS_DELETE',
    details: `Deleted business listing: ${listing.businessName}`
  });

  res.status(200).json({ message: "Business listing deleted successfully" });
});
