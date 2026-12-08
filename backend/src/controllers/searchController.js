const Tractor = require('../models/Tractor');
const JCB = require('../models/JCB');
const Labour = require('../models/Labour');
const Electrician = require('../models/Electrician');
const Plumber = require('../models/Plumber');
const DynamicServiceListing = require('../models/DynamicServiceListing');
const asyncHandler = require('../utils/asyncHandler');

const haversineMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

exports.getNearbyServices = asyncHandler(async (req, res) => {
  const { longitude, latitude, radius = 20, serviceType } = req.query;

  const lng = parseFloat(longitude);
  const lat = parseFloat(latitude);
  const coordinates = [lng, lat];
  const maxDistanceInMeters = parseFloat(radius) * 1000;

  const modelMap = {
    Tractor,
    JCB,
    Labour,
    Electrician,
    Plumber
  };

  const getGeoNearPipeline = (serviceName) => [
    {
      $geoNear: {
        near: { type: 'Point', coordinates },
        distanceField: 'distance',
        maxDistance: maxDistanceInMeters,
        spherical: true,
        query: { isAvailable: true, status: 'approved' }
      }
    },
    { $addFields: { serviceCategory: serviceName } },
    {
      $project: {
        _id: 1,
        serviceCategory: 1,
        distance: 1,
        village: 1,
        rating: 1,
        ratePerHour: 1,
        dailyRate: 1,
        visitCharge: 1,
        location: 1,
        owner: 1,
        user: 1
      }
    }
  ];

  const fetchDynamicNearby = async (filterType) => {
    const listings = await DynamicServiceListing.find({ isAvailable: true, status: 'approved' })
      .populate('category', 'name hindiName slug rateUnit')
      .lean();

    const mapped = [];
    for (const item of listings) {
      const cat = item.category;
      if (!cat) continue;
      if (filterType && cat.name !== filterType && cat.slug !== filterType) continue;

      const coords = item.location?.coordinates;
      const itemLng = Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)
        ? coords[0]
        : (item.village === 'Paraspur' ? 81.894 : 81.961);
      const itemLat = Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)
        ? coords[1]
        : (item.village === 'Paraspur' ? 27.081 : 27.133);

      const distance = haversineMeters(lat, lng, itemLat, itemLng);
      if (distance <= maxDistanceInMeters) {
        mapped.push({
          _id: item._id,
          serviceCategory: cat.name,
          categorySlug: cat.slug,
          title: item.title,
          providerName: item.providerName,
          distance,
          village: item.village,
          rating: item.rating || 0,
          rate: item.rate,
          rateUnit: cat.rateUnit || '/visit',
          location: { type: 'Point', coordinates: [itemLng, itemLat] },
          owner: item.owner
        });
      }
    }
    return mapped;
  };

  let results = [];

  if (serviceType) {
    if (modelMap[serviceType]) {
      results = await modelMap[serviceType].aggregate(getGeoNearPipeline(serviceType));
    } else {
      results = await fetchDynamicNearby(serviceType);
    }
  } else {
    const [tractors, jcbs, labours, electricians, plumbers, dynamicList] = await Promise.all([
      Tractor.aggregate(getGeoNearPipeline('Tractor')),
      JCB.aggregate(getGeoNearPipeline('JCB')),
      Labour.aggregate(getGeoNearPipeline('Labour')),
      Electrician.aggregate(getGeoNearPipeline('Electrician')),
      Plumber.aggregate(getGeoNearPipeline('Plumber')),
      fetchDynamicNearby(null)
    ]);

    results = [...tractors, ...jcbs, ...labours, ...electricians, ...plumbers, ...dynamicList];
    results.sort((a, b) => a.distance - b.distance);
  }

  res.status(200).json({ count: results.length, data: results });
});
