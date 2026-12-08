const JCB = require('../models/JCB');
const { buildSearchQuery } = require('../utils/searchBuilder');
const asyncHandler = require('../utils/asyncHandler');

exports.createJCB = asyncHandler(async (req, res) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
  const jcb = new JCB({
    ...req.body,
    owner: (isAdmin && req.body.owner) ? req.body.owner : req.userData.userId,
    ...(isAdmin && !req.body.status ? { status: 'approved' } : {})
  });
  await jcb.save();
  res.status(201).json(jcb);
});

exports.getJCBs = asyncHandler(async (req, res) => {
  const { mongoQuery, pagination } = buildSearchQuery(req.query, 'ratePerHour');
  const { paginateQuery } = require('../utils/paginate');
  
  const result = await paginateQuery(JCB, mongoQuery, pagination, {
    populate: { path: 'owner', select: 'name mobile profileImage verification' }
  });
  
  res.status(200).json(result);
});

exports.getJCBById = asyncHandler(async (req, res) => {
  const jcb = await JCB.findById(req.params.id).populate('owner', 'name mobile profileImage verification');
  if (!jcb) return res.status(404).json({ message: 'JCB not found' });
  res.status(200).json(jcb);
});

exports.updateJCB = asyncHandler(async (req, res) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
  const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.userData.userId };
  const jcb = await JCB.findOneAndUpdate(
    filter,
    req.body,
    { new: true, runValidators: true }
  );
  if (!jcb) return res.status(404).json({ message: 'JCB not found or unauthorized' });
  res.status(200).json(jcb);
});

exports.deleteJCB = asyncHandler(async (req, res) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.userData.role);
  const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.userData.userId };
  const jcb = await JCB.findOneAndDelete(filter);
  if (!jcb) return res.status(404).json({ message: 'JCB not found or unauthorized' });
  res.status(200).json({ message: 'JCB deleted successfully' });
});
