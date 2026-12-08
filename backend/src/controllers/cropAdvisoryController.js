const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

const ADVISORIES = {
  Kharif: {
    months: ["June", "July", "August", "September"],
    crops: ["Rice (धान)", "Maize (मक्का)", "Bajra (बाजरा)", "Cotton (कपास)", "Soybean (सोयाबीन)"],
    advice: "Monsoon has started. Ensure proper field drainage to avoid logging. Apply urea and zinc supplements for healthy rice transplanting. Sowing should be done with treated seeds to prevent root rot."
  },
  Rabi: {
    months: ["October", "November", "December", "January", "February"],
    crops: ["Wheat (गेंहू)", "Mustard (सरसों)", "Barley (जौ)", "Gram (चना)", "Potato (आलू)"],
    advice: "Sow wheat crops early to escape terminal heat. Keep soil moist with timed watering (irrigation at Crown Root Initiation stage, 21 days after sowing, is critical). Watch out for Yellow Rust in wheat leaves."
  },
  Zaid: {
    months: ["March", "April", "May"],
    crops: ["Watermelon (तरबूज)", "Cucumber (खीरा)", "Moong Dal (मूंग)", "Sunflower (सूरजमुखी)"],
    advice: "Summer season crop advisory: Ensure frequent irrigation at intervals of 5-7 days. Focus on mulch farming to preserve soil moisture. Spray bio-pesticides for sucking pest control."
  }
};

exports.getAdvisory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userData.userId);
  const locationText = user ? `${user.village}, ${user.district}, ${user.state}` : "Uttar Pradesh";

  // Match current month to farming season
  const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
  let season = "Kharif"; // default

  for (const [key, value] of Object.entries(ADVISORIES)) {
    if (value.months.includes(currentMonth)) {
      season = key;
      break;
    }
  }

  const advisoryData = ADVISORIES[season];

  res.status(200).json({
    region: locationText,
    month: currentMonth,
    season,
    recommendedCrops: advisoryData.crops,
    advice: advisoryData.advice,
    allSeasons: ADVISORIES
  });
});
