const Electrician = require('../models/Electrician');
const { buildSearchQuery } = require('../utils/searchBuilder');
const asyncHandler = require('../utils/asyncHandler');

exports.createElectrician = asyncHandler(async (req, res) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
  const electrician = new Electrician({
    ...req.body,
    user: (isAdmin && req.body.user) ? req.body.user : req.userData.userId,
    ...(isAdmin && !req.body.status ? { status: 'approved' } : {})
  });
  await electrician.save();
  res.status(201).json(electrician);
});

exports.getElectricians = asyncHandler(async (req, res) => {
  const { mongoQuery, pagination } = buildSearchQuery(req.query, 'visitCharge');
  const { paginateQuery } = require('../utils/paginate');

  const result = await paginateQuery(Electrician, mongoQuery, pagination, {
    populate: { path: 'user', select: 'name mobile profileImage verification' }
  });
  
  res.status(200).json(result);
});

exports.getElectricianById = asyncHandler(async (req, res) => {
  const electrician = await Electrician.findById(req.params.id).populate('user', 'name mobile profileImage verification');
  if (!electrician) return res.status(404).json({ message: 'Electrician not found' });
  res.status(200).json(electrician);
});

exports.updateElectrician = asyncHandler(async (req, res) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
  const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, user: req.userData.userId };
  const electrician = await Electrician.findOneAndUpdate(
    filter,
    req.body,
    { new: true, runValidators: true }
  );
  if (!electrician) return res.status(404).json({ message: 'Not found or unauthorized' });
  res.status(200).json(electrician);
});

exports.deleteElectrician = asyncHandler(async (req, res) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
  const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, user: req.userData.userId };
  const electrician = await Electrician.findOneAndDelete(filter);
  if (!electrician) return res.status(404).json({ message: 'Not found or unauthorized' });
  res.status(200).json({ message: 'Deleted successfully' });
});
