require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const PanchayatComplaint = require('../src/models/PanchayatComplaint');
const PanchayatWork = require('../src/models/PanchayatWork');
const CitizenServiceLog = require('../src/models/CitizenServiceLog');
const Tractor = require('../src/models/Tractor');
const JCB = require('../src/models/JCB');
const Labour = require('../src/models/Labour');
const Electrician = require('../src/models/Electrician');
const Plumber = require('../src/models/Plumber');
const Booking = require('../src/models/Booking');
const EmergencyContact = require('../src/models/EmergencyContact');
const LocalJob = require('../src/models/LocalJob');
const MarketplaceListing = require('../src/models/MarketplaceListing');
const LostFound = require('../src/models/LostFound');
const BusinessListing = require('../src/models/BusinessListing');
const ServiceCategory = require('../src/models/ServiceCategory');
const DynamicServiceListing = require('../src/models/DynamicServiceListing');

const DEFAULT_PASS = 'GramSathi@123';

const ROLE_USERS = [
  {
    name: 'Rajeshwari Prasad Tiwari',
    email: 'admin@gramsathi.in',
    mobile: '9839000001',
    role: 'admin',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur',
    wardNumber: 'Ward 1'
  },
  {
    name: 'Dr. Arvind Kumar Singh',
    email: 'state@gramsathi.in',
    mobile: '9839000002',
    role: 'state_admin',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    block: 'Chinhat',
    village: 'Gomti Nagar'
  },
  {
    name: 'Neha Verma IAS',
    email: 'district@gramsathi.in',
    mobile: '9839000003',
    role: 'district_admin',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Gonda HQ'
  },
  {
    name: 'Suresh Chandra Yadav (BDO)',
    email: 'block@gramsathi.in',
    mobile: '9839000004',
    role: 'block_admin',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Paraspur'
  },
  {
    name: 'Ramesh Kumar Mishra',
    email: 'pradhan@gramsathi.in',
    mobile: '9839000005',
    role: 'panchayat_admin',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur',
    wardNumber: 'Ward 1'
  },
  {
    name: 'Anil Kumar Shukla',
    email: 'sachiv@gramsathi.in',
    mobile: '9839000006',
    role: 'sachiv',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur',
    wardNumber: 'Ward 2'
  },
  {
    name: 'Sunita Devi',
    email: 'ward@gramsathi.in',
    mobile: '9839000007',
    role: 'ward_member',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur',
    wardNumber: 'Ward 3'
  },
  {
    name: 'Harishankar Dubey',
    email: 'lekhpal@gramsathi.in',
    mobile: '9839000008',
    role: 'lekhpal',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur'
  },
  {
    name: 'Vikram Singh (VLE)',
    email: 'csc@gramsathi.in',
    mobile: '9839000009',
    role: 'csc_operator',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur'
  },
  {
    name: 'Dr. Pankaj Pandey',
    email: 'krishi@gramsathi.in',
    mobile: '9839000010',
    role: 'krishi_expert',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur'
  },
  {
    name: 'Rekha Sharma (ASHA)',
    email: 'health@gramsathi.in',
    mobile: '9839000011',
    role: 'health_worker',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur'
  },
  {
    name: 'Mahendra Pratap Singh',
    email: 'provider@gramsathi.in',
    mobile: '9839000012',
    role: 'provider',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur',
    wardNumber: 'Ward 4'
  },
  {
    name: 'Ramkripal Verma',
    email: 'kisan@gramsathi.in',
    mobile: '9839000013',
    role: 'user',
    state: 'Uttar Pradesh',
    district: 'Gonda',
    block: 'Paraspur',
    village: 'Andupur',
    wardNumber: 'Ward 3'
  }
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gramsathi');
  console.log('Connected to MongoDB');

  const userMap = {};
  for (const u of ROLE_USERS) {
    let existing = await User.findOne({ email: u.email });
    if (!existing) {
      existing = new User({
        ...u,
        password: DEFAULT_PASS,
        status: 'active',
        verification: u.role !== 'user' && u.role !== 'admin' ? { requestedRole: u.role, status: 'approved', verifiedAt: new Date() } : { status: 'unsubmitted' }
      });
      await existing.save();
    }
    userMap[u.role] = existing;
  }

  const citizen = userMap.user;
  const pradhan = userMap.panchayat_admin;
  const provider = userMap.provider;
  const csc = userMap.csc_operator;

  // 1. Seed realistic Panchayat Complaints if < 4 exist
  if ((await PanchayatComplaint.countDocuments()) < 4) {
    const sampleComplaints = [
      {
        ticketId: 'GS-2026-1001',
        user: citizen._id,
        reporterName: citizen.name,
        reporterMobile: citizen.mobile,
        category: 'Water / Handpump',
        state: 'Uttar Pradesh',
        district: 'Gonda',
        block: 'Paraspur',
        village: 'Andupur',
        wardNumber: 'Ward 3',
        description: 'Primary school ke paas India Mark II handpump 4 din se kharab hai.',
        status: 'Submitted'
      },
      {
        ticketId: 'GS-2026-1002',
        user: citizen._id,
        reporterName: citizen.name,
        reporterMobile: citizen.mobile,
        category: 'Road / Kharanja',
        state: 'Uttar Pradesh',
        district: 'Gonda',
        block: 'Paraspur',
        village: 'Andupur',
        wardNumber: 'Ward 2',
        description: 'Purab mohalla link road par jal-bharav aur gaddhe ki marammat zaroori hai.',
        status: 'In Progress',
        officialRemark: 'JE aur Ward member dwara sthal nirikshan kar liya gaya hai.'
      },
      {
        ticketId: 'GS-2026-1003',
        user: citizen._id,
        reporterName: 'Kamla Devi',
        reporterMobile: '9839000099',
        category: 'Electricity / Streetlight',
        state: 'Uttar Pradesh',
        district: 'Gonda',
        block: 'Paraspur',
        village: 'Andupur',
        wardNumber: 'Ward 1',
        description: 'Panchayat Bhawan chauraha ki solar streetlight battery badal di gayi.',
        status: 'Resolved',
        officialRemark: 'Nayi LED solar light lagwa di gayi hai.',
        resolvedBy: pradhan._id,
        resolvedAt: new Date()
      },
      {
        ticketId: 'GS-2026-1004',
        user: citizen._id,
        reporterName: 'Brijesh Kumar',
        reporterMobile: '9839000098',
        category: 'Sanitation / Nali',
        state: 'Uttar Pradesh',
        district: 'Gonda',
        block: 'Paraspur',
        village: 'Andupur',
        wardNumber: 'Ward 3',
        description: 'Ward 3 mukhya nali ki safai aur kachra uthan.',
        status: 'Resolved',
        resolvedBy: pradhan._id,
        resolvedAt: new Date()
      }
    ];
    for (const c of sampleComplaints) {
      await PanchayatComplaint.updateOne({ ticketId: c.ticketId }, { $setOnInsert: c }, { upsert: true });
    }
  }

  // 2. Seed Panchayat Vikas Karya if empty
  if ((await PanchayatWork.countDocuments()) === 0) {
    await PanchayatWork.insertMany([
      {
        title: 'Andupur Link Road Interlocking Kharanja (450m)',
        category: 'Road / Kharanja',
        budget: 485000,
        spent: 310000,
        progress: 65,
        status: 'Ongoing',
        contractor: 'Maa Durga Gramin Nirman',
        village: 'Andupur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        wardNumber: 'Ward 2',
        createdBy: pradhan._id
      },
      {
        title: 'Solar High-Mast Streetlight Installation (12 Units)',
        category: 'Solar / Streetlight',
        budget: 240000,
        spent: 240000,
        progress: 100,
        status: 'Completed',
        contractor: 'Awadh Solar Solutions',
        village: 'Andupur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        wardNumber: 'Ward 1',
        createdBy: pradhan._id
      }
    ]);
  }

  // 3. Seed CSC & Krishi Logs if empty
  if ((await CitizenServiceLog.countDocuments()) === 0) {
    await CitizenServiceLog.insertMany([
      {
        logType: 'csc_application',
        citizenName: 'Ramkripal Verma',
        citizenMobile: '9839000013',
        schemeOrCrop: 'PM-KISAN e-KYC & Land Seeding',
        details: 'Khatauni upload aur Aadhaar e-KYC verified',
        status: 'Approved',
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        createdBy: csc._id,
        handledBy: csc._id
      },
      {
        logType: 'csc_application',
        citizenName: 'Savitri Devi',
        citizenMobile: '9839000055',
        schemeOrCrop: 'Ayushman Bharat Golden Card',
        details: 'Family ID verification in progress',
        status: 'In Review',
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        createdBy: csc._id,
        handledBy: csc._id
      },
      {
        logType: 'crop_query',
        citizenName: 'Ramkripal Verma',
        citizenMobile: '9839000013',
        schemeOrCrop: 'Wheat (HD-2967)',
        details: 'Patti par peela-pan aur rust ke lakshan dikh rahe hain, upay batayein.',
        status: 'Submitted',
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        createdBy: citizen._id
      }
    ]);
  }

  // 4. Seed Tractor, JCB, Labour, Electrician, Plumber & Bookings if empty
  let tractor = await Tractor.findOne({ owner: provider._id });
  if (!tractor) {
    tractor = await Tractor.create({
      owner: provider._id,
      tractorType: 'Mahindra 575 DI XP Plus (Rotavator + Trolley)',
      ratePerHour: 750,
      village: 'Andupur',
      block: 'Paraspur',
      district: 'Gonda',
      state: 'Uttar Pradesh',
      status: 'approved',
      isAvailable: true
    });
  }

  const ensureProviderUser = async (name, email, mobile, village = 'Andupur') => {
    let u = await User.findOne({ email });
    if (!u) {
      u = new User({
        name,
        email,
        mobile,
        role: 'provider',
        state: 'Uttar Pradesh',
        district: 'Gonda',
        block: 'Paraspur',
        village,
        wardNumber: 'Ward 2',
        password: DEFAULT_PASS,
        status: 'active',
        verification: { requestedRole: 'provider', status: 'approved', verifiedAt: new Date() }
      });
      await u.save();
    }
    return u;
  };

  const jcbProvider1 = await ensureProviderUser('Suresh Yadav', 'jcb.suresh@gramsathi.in', '9839000101', 'Andupur');
  const jcbProvider2 = await ensureProviderUser('Dinesh Kumar Mishra', 'jcb.dinesh@gramsathi.in', '9839000102', 'Paraspur');
  const labourProvider1 = await ensureProviderUser('Ramesh Kumar', 'labour.ramesh@gramsathi.in', '9839000103', 'Andupur');
  const labourProvider2 = await ensureProviderUser('Shankar Lal', 'labour.shankar@gramsathi.in', '9839000104', 'Paraspur');
  const labourProvider3 = await ensureProviderUser('Babloo Nishad', 'labour.babloo@gramsathi.in', '9839000105', 'Andupur');
  const elecProvider1 = await ensureProviderUser('Anil Kumar Verma', 'elec.anil@gramsathi.in', '9839000106', 'Andupur');
  const elecProvider2 = await ensureProviderUser('Pradeep Shukla', 'elec.pradeep@gramsathi.in', '9839000107', 'Paraspur');
  const plumberProvider1 = await ensureProviderUser('Santosh Kumar Tiwari', 'plumber.santosh@gramsathi.in', '9839000108', 'Andupur');
  const plumberProvider2 = await ensureProviderUser('Mukesh Prajapati', 'plumber.mukesh@gramsathi.in', '9839000109', 'Paraspur');

  if ((await JCB.countDocuments()) === 0) {
    await JCB.insertMany([
      {
        owner: jcbProvider1._id,
        jcbType: 'JCB 3DX Super Backhoe Loader',
        ratePerHour: 1200,
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.8,
        status: 'approved',
        isAvailable: true
      },
      {
        owner: jcbProvider2._id,
        jcbType: 'JCB 3DX EcoXcellence (Khai & Samtal)',
        ratePerHour: 1100,
        village: 'Paraspur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.6,
        status: 'approved',
        isAvailable: true
      }
    ]);
  } else {
    await JCB.updateOne({ jcbType: 'JCB 3DX Super Backhoe Loader' }, { $set: { owner: jcbProvider1._id } });
    await JCB.updateOne({ jcbType: 'JCB 3DX EcoXcellence (Khai & Samtal)' }, { $set: { owner: jcbProvider2._id } });
  }

  if ((await Labour.countDocuments()) === 0) {
    await Labour.insertMany([
      {
        user: labourProvider1._id,
        skillType: 'skilled',
        dailyRate: 650,
        experienceYears: 6,
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.7,
        status: 'approved',
        isAvailable: true
      },
      {
        user: labourProvider2._id,
        skillType: 'semi-skilled',
        dailyRate: 500,
        experienceYears: 4,
        village: 'Paraspur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.5,
        status: 'approved',
        isAvailable: true
      },
      {
        user: labourProvider3._id,
        skillType: 'unskilled',
        dailyRate: 400,
        experienceYears: 3,
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.4,
        status: 'approved',
        isAvailable: true
      }
    ]);
  } else {
    await Labour.updateOne({ skillType: 'skilled', dailyRate: 650 }, { $set: { user: labourProvider1._id } });
    await Labour.updateOne({ skillType: 'semi-skilled', dailyRate: 500 }, { $set: { user: labourProvider2._id } });
    await Labour.updateOne({ skillType: 'unskilled', dailyRate: 400 }, { $set: { user: labourProvider3._id } });
  }

  if ((await Electrician.countDocuments()) === 0) {
    await Electrician.insertMany([
      {
        user: elecProvider1._id,
        specialization: 'House Wiring, Inverter & Submersible Motor Repair',
        visitCharge: 200,
        experienceYears: 7,
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.9,
        status: 'approved',
        isAvailable: true
      },
      {
        user: elecProvider2._id,
        specialization: '3-Phase Tube Well Starter & Solar Panel Setup',
        visitCharge: 250,
        experienceYears: 5,
        village: 'Paraspur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.6,
        status: 'approved',
        isAvailable: true
      }
    ]);
  } else {
    await Electrician.updateOne({ visitCharge: 200 }, { $set: { user: elecProvider1._id } });
    await Electrician.updateOne({ visitCharge: 250 }, { $set: { user: elecProvider2._id } });
  }

  if ((await Plumber.countDocuments()) === 0) {
    await Plumber.insertMany([
      {
        user: plumberProvider1._id,
        specialization: 'Handpump, Submersible Pipe Fitting & Overhead Tank',
        visitCharge: 180,
        experienceYears: 6,
        village: 'Andupur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.8,
        status: 'approved',
        isAvailable: true
      },
      {
        user: plumberProvider2._id,
        specialization: 'Bathroom Fitting, Borewell Line & Leakage Repair',
        visitCharge: 220,
        experienceYears: 4,
        village: 'Paraspur',
        block: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        rating: 4.5,
        status: 'approved',
        isAvailable: true
      }
    ]);
  } else {
    await Plumber.updateOne({ visitCharge: 180 }, { $set: { user: plumberProvider1._id } });
    await Plumber.updateOne({ visitCharge: 220 }, { $set: { user: plumberProvider2._id } });
  }

  if ((await Booking.countDocuments()) === 0) {
    await Booking.insertMany([
      {
        user: citizen._id,
        serviceType: 'Tractor',
        providerId: tractor._id,
        providerUserId: provider._id,
        bookingDate: new Date(),
        durationHours: 3,
        totalAmount: 2250,
        address: 'Ward 3, Near Shiv Mandir, Andupur, Gonda',
        status: 'completed',
        paymentMethod: 'UPI Direct',
        paymentStatus: 'paid',
        notes: '2 bigha khet ki jutai (Rotavator)'
      },
      {
        user: citizen._id,
        serviceType: 'Tractor',
        providerId: tractor._id,
        providerUserId: provider._id,
        bookingDate: new Date(Date.now() + 86400000),
        durationHours: 2,
        totalAmount: 1500,
        address: 'Ward 2, Andupur, Paraspur, Gonda',
        status: 'pending',
        paymentMethod: 'Cash',
        paymentStatus: 'unpaid',
        notes: 'Gehu buai ke liye'
      }
    ]);
  }

  // 5. Seed Emergency Contacts if empty
  if ((await EmergencyContact.countDocuments()) === 0) {
    await EmergencyContact.insertMany([
      { name: 'UP Police Emergency Dial 112', category: 'Police', number: '112', village: 'Andupur', district: 'Gonda', status: 'active' },
      { name: '108 Government Ambulance', category: 'Ambulance', number: '108', village: 'Andupur', district: 'Gonda', status: 'active' },
      { name: 'CHC Paraspur Health Center', category: 'Hospital', number: '05262-242108', village: 'Paraspur', district: 'Gonda', status: 'active' },
      { name: 'Paraspur Power Sub-Station', category: 'Electricity', number: '1912', village: 'Paraspur', district: 'Gonda', status: 'active' }
    ]);
  }

  // 6. Seed Local Jobs & Marketplace if empty
  if ((await LocalJob.countDocuments()) === 0) {
    await LocalJob.insertMany([
      {
        role: 'Tractor & Harvester Operator',
        company: 'Andupur Krishi Seva Kendra',
        location: 'Paraspur, Gonda',
        salary: '₹14,000 / month',
        type: 'Full Time',
        qualification: 'Valid Tractor Driving License & 2 yrs exp',
        desc: 'Seasonal rotavator, cultivator and trolley operation across nearby panchayats.',
        contactPhone: '9839000012'
      },
      {
        role: 'CSC Computer & Data Entry Assistant',
        company: 'Jan Seva Kendra Andupur',
        location: 'Andupur, Gonda',
        salary: '₹9,500 / month',
        type: 'Full Time',
        qualification: '12th Pass + CCC / Hindi-English Typing',
        desc: 'Assist villagers with PM-KISAN, Ayushman, income/caste certificates.',
        contactPhone: '9839000009'
      }
    ]);
  }

  if ((await MarketplaceListing.countDocuments()) === 0) {
    await MarketplaceListing.insertMany([
      {
        title: 'Certified Wheat Seed (HD-2967) - 40kg Bag',
        price: '₹1,450 / bag',
        location: 'Andupur, Paraspur, Gonda',
        category: 'Agriculture',
        sellerName: 'Mahendra Pratap Singh',
        contactPhone: '9839000012',
        description: 'High-yield disease-resistant certified wheat seed, fresh harvest.'
      },
      {
        title: 'Murrah Buffalo (2nd Lactation, 14L Milk/day)',
        price: '₹78,000',
        location: 'Paraspur, Gonda',
        category: 'Livestock',
        sellerName: 'Ramkripal Verma',
        contactPhone: '9839000013',
        description: 'Healthy Murrah buffalo with calf, vaccinated and good milking record.'
      }
    ]);
  }

  if ((await LostFound.countDocuments()) === 0) {
    await LostFound.insertMany([
      {
        user: citizen._id,
        type: 'lost',
        title: 'Aadhaar & Bank Passbook Blue Folder',
        description: 'Paraspur Bazar se Andupur aate samay chauraha ke paas blue plastic folder gir gaya hai.',
        category: 'Documents',
        location: 'Paraspur Bazar, Gonda',
        date: new Date(),
        contactName: citizen.name,
        contactNumber: citizen.mobile,
        status: 'active'
      },
      {
        user: provider._id,
        type: 'found',
        title: 'Hero Splendor Bike Key (Red Keychain)',
        description: 'Andupur Primary School ke bahar subah ek bike ki chabi mili hai.',
        category: 'Keys / Vehicle',
        location: 'Near Primary School, Andupur',
        date: new Date(),
        contactName: provider.name,
        contactNumber: provider.mobile,
        status: 'active'
      }
    ]);
  }

  if ((await BusinessListing.countDocuments()) === 0) {
    await BusinessListing.insertMany([
      {
        businessName: 'Tiwari Krishi Kendra & Beej Bhandar',
        category: 'Seeds & Fertilizer',
        phone: '9839000121',
        ownerName: 'Vinod Kumar Tiwari',
        village: 'Andupur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        description: 'Certified wheat/paddy seeds, Urea, DAP, Zinc & genuine pesticides at govt rates.',
        userId: provider._id,
        isActive: true
      },
      {
        businessName: 'Maurya Jan Aushadhi & Medical Store',
        category: 'Medical / Pharmacy',
        phone: '9839000122',
        ownerName: 'Dr. Ramesh Maurya',
        village: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        description: 'Generic & branded medicines, BP/sugar checkup & first-aid available daily 8 AM - 9 PM.',
        userId: provider._id,
        isActive: true
      },
      {
        businessName: 'Jan Seva Kendra & CSC Andupur',
        category: 'CSC / Online Services',
        phone: '9839000009',
        ownerName: csc.name,
        village: 'Andupur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        description: 'Aadhaar update, Ration card, PM-KISAN eKYC, Income/Caste/Domicile certificates & banking.',
        userId: csc._id,
        isActive: true
      },
      {
        businessName: 'Shahi Tractor & Diesel Pump Repair',
        category: 'Repair & Workshop',
        phone: '9839000124',
        ownerName: 'Harishankar Vishwakarma',
        village: 'Paraspur',
        district: 'Gonda',
        state: 'Uttar Pradesh',
        description: 'Tractor engine servicing, rotavator blade welding & submersible motor winding.',
        userId: provider._id,
        isActive: true
      }
    ]);
  }

  const gondaCoords = { type: 'Point', coordinates: [81.961, 27.133] };
  const paraspurCoords = { type: 'Point', coordinates: [81.894, 27.081] };
  await Promise.all([
    Tractor.updateMany({ 'location.coordinates': [0, 0] }, { $set: { location: gondaCoords } }),
    JCB.updateMany({ 'location.coordinates': [0, 0], village: 'Andupur' }, { $set: { location: gondaCoords } }),
    JCB.updateMany({ 'location.coordinates': [0, 0], village: 'Paraspur' }, { $set: { location: paraspurCoords } }),
    Labour.updateMany({ 'location.coordinates': [0, 0], village: 'Andupur' }, { $set: { location: gondaCoords } }),
    Labour.updateMany({ 'location.coordinates': [0, 0], village: 'Paraspur' }, { $set: { location: paraspurCoords } }),
    Electrician.updateMany({ 'location.coordinates': [0, 0], village: 'Andupur' }, { $set: { location: gondaCoords } }),
    Electrician.updateMany({ 'location.coordinates': [0, 0], village: 'Paraspur' }, { $set: { location: paraspurCoords } }),
    Plumber.updateMany({ 'location.coordinates': [0, 0], village: 'Andupur' }, { $set: { location: gondaCoords } }),
    Plumber.updateMany({ 'location.coordinates': [0, 0], village: 'Paraspur' }, { $set: { location: paraspurCoords } }),
  ]);

  // 6. Seed Dynamic Village Service Categories & Listings if empty
  const villageCategories = [
    {
      name: 'Harvester & Thresher',
      hindiName: 'हार्वेस्टर / थ्रेशर',
      slug: 'harvester-thresher',
      icon: 'Sprout',
      color: 'emerald',
      rateUnit: '/hr',
      description: 'Combine harvester, wheat thresher & paddy reaper booking',
      listings: [
        { title: 'Kartar Combine Harvester (Gehu / Dhan)', providerName: 'Balwant Singh', mobile: '9839000201', rate: 1800, experienceYears: 8, village: 'Andupur', description: 'Fast grain harvesting with clean threshing, available across Paraspur block.' },
        { title: 'Multicrop Tractor Thresher', providerName: 'Rakesh Kumar Yadav', mobile: '9839000202', rate: 950, experienceYears: 5, village: 'Paraspur', description: 'Wheat, mustard & gram threshing at doorstep.' }
      ]
    },
    {
      name: 'Borewell & Submersible',
      hindiName: 'बोरवेल / सबमर्सिबल',
      slug: 'borewell-submersible',
      icon: 'Droplets',
      color: 'sky',
      rateUnit: '/visit',
      description: 'Borewell drilling, motor lowering & tubewell repair',
      listings: [
        { title: 'Deep Borewell & Submersible Fitting', providerName: 'Kanhaiya Lal Nishad', mobile: '9839000203', rate: 500, experienceYears: 9, village: 'Andupur', description: '1.5HP to 5HP submersible pump installation & pipe extraction.' },
        { title: 'Tube Well & Handpump Boring', providerName: 'Ramashankar Verma', mobile: '9839000204', rate: 450, experienceYears: 7, village: 'Paraspur', description: 'Complete agricultural boring and India Mark II handpump repair.' }
      ]
    },
    {
      name: 'Solar & Inverter',
      hindiName: 'सोलर व इन्वर्टर',
      slug: 'solar-inverter',
      icon: 'Sun',
      color: 'amber',
      rateUnit: '/visit',
      description: 'Solar panel setup, solar pump & inverter battery service',
      listings: [
        { title: 'Solar Pump & Rooftop Panel Technician', providerName: 'Vivek Kumar Shukla', mobile: '9839000205', rate: 300, experienceYears: 6, village: 'Andupur', description: 'PM-KUSUM solar pump servicing, inverter wiring & battery check.' },
        { title: 'Luminous / Microtek Inverter & Solar Setup', providerName: 'Sandeep Tiwari', mobile: '9839000206', rate: 250, experienceYears: 4, village: 'Paraspur', description: 'Home solar panel fitting and battery maintenance.' }
      ]
    },
    {
      name: 'Veterinary Doctor',
      hindiName: 'पशु चिकित्सक',
      slug: 'veterinary-doctor',
      icon: 'Stethoscope',
      color: 'rose',
      rateUnit: '/visit',
      description: 'Home visit for cow, buffalo & goat treatment and AI',
      listings: [
        { title: 'Pashu Chikitsak (Cow / Buffalo Specialist)', providerName: 'Dr. Ajay Pratap Verma', mobile: '9839000207', rate: 350, experienceYears: 10, village: 'Andupur', description: '24x7 emergency livestock treatment, vaccination & artificial insemination.' },
        { title: 'Dairy Cattle Health & Vaccination Visit', providerName: 'Dr. Manoj Kumar', mobile: '9839000208', rate: 300, experienceYears: 6, village: 'Paraspur', description: 'Fever, mastitis, calving care and deworming at farm.' }
      ]
    },
    {
      name: 'Transport & Pickup',
      hindiName: 'पिकअप / माल ढुलाई',
      slug: 'transport-pickup',
      icon: 'Truck',
      color: 'amber',
      rateUnit: '/hr',
      description: 'Bolero Pickup, Tata Ace & trolley for mandi crop transport',
      listings: [
        { title: 'Bolero Pickup (Grain & Fertilizer Transport)', providerName: 'guddu Khan', mobile: '9839000209', rate: 600, experienceYears: 7, village: 'Andupur', description: 'Direct farm-to-mandi grain sacks, sand, brick & fertilizer transport.' },
        { title: 'Tata Ace Chhota Hathi (Local Shifting)', providerName: 'Pappu Chauhan', mobile: '9839000210', rate: 450, experienceYears: 5, village: 'Paraspur', description: 'Fast local delivery across Gonda, Paraspur & nearby markets.' }
      ]
    },
    {
      name: 'Mason / Rajmistri',
      hindiName: 'राजमिस्त्री',
      slug: 'mason-rajmistri',
      icon: 'Hammer',
      color: 'orange',
      rateUnit: '/day',
      description: 'House construction, plaster, tiles & boundary wall work',
      listings: [
        { title: 'Experienced Rajmistri (Pucca Makan & Plaster)', providerName: 'Ramferan Prajapati', mobile: '9839000211', rate: 750, experienceYears: 12, village: 'Andupur', description: 'Brickwork, RCC slab, plaster & flooring with helper team.' },
        { title: 'Tiles, Marble & Bathroom Construction Mistri', providerName: 'Satyendra Kumar', mobile: '9839000212', rate: 800, experienceYears: 8, village: 'Paraspur', description: 'Clean tile fitting, kitchen slab & waterproofing work.' }
      ]
    },
    {
      name: 'Carpenter & Painter',
      hindiName: 'बढ़ई व पेंटर',
      slug: 'carpenter-painter',
      icon: 'Paintbrush',
      color: 'orange',
      rateUnit: '/day',
      description: 'Wooden doors, windows, furniture, putty & house painting',
      listings: [
        { title: 'Wood Carpenter (Darwaza, Khidki & Furniture)', providerName: 'Harishankar Vishwakarma', mobile: '9839000213', rate: 700, experienceYears: 11, village: 'Andupur', description: 'Teak/sheesham door frames, beds, almirah & repair.' },
        { title: 'Wall Putty & Exterior House Painter', providerName: 'Dharmendra Kumar', mobile: '9839000214', rate: 650, experienceYears: 6, village: 'Paraspur', description: 'Asian/Berger putty, primer & waterproof exterior paint.' }
      ]
    },
    {
      name: 'Tent, DJ & Catering',
      hindiName: 'टेंट, डीजे व हलवाई',
      slug: 'tent-dj-catering',
      icon: 'Tent',
      color: 'rose',
      rateUnit: '/fixed',
      description: 'Wedding tent, sound DJ, generator & halwai booking',
      listings: [
        { title: 'Maa Durga Tent House, Light & Generator', providerName: 'Pawan Kumar Gupta', mobile: '9839000215', rate: 5500, experienceYears: 10, village: 'Andupur', description: 'Complete wedding pandal, chairs, lighting & silent DG set.' },
        { title: 'Shahi Halwai & Village Event Catering', providerName: 'Brijmohan Halwai', mobile: '9839000216', rate: 3500, experienceYears: 14, village: 'Paraspur', description: 'Pure desi ghee sweets, poori-sabzi & marriage feast team.' }
      ]
    },
    {
      name: 'Mechanic & Welding',
      hindiName: 'मैकेनिक व वेल्डिंग',
      slug: 'mechanic-welding',
      icon: 'Wrench',
      color: 'indigo',
      rateUnit: '/visit',
      description: 'Tractor, bike, diesel engine & iron gate welding repair',
      listings: [
        { title: 'Mobile Tractor & Diesel Engine Mechanic', providerName: 'Irfan Ahmad', mobile: '9839000217', rate: 300, experienceYears: 9, village: 'Andupur', description: 'On-farm tractor breakdown, pump set & thresher repair.' },
        { title: 'Iron Gate, Grill & Trolley Welding', providerName: 'Raju Lohar', mobile: '9839000218', rate: 350, experienceYears: 7, village: 'Paraspur', description: 'Portable welding machine for farm implements & gates.' }
      ]
    },
    {
      name: 'Bolero / Taxi Booking',
      hindiName: 'टैक्सी / बोलेरो',
      slug: 'bolero-taxi',
      icon: 'Car',
      color: 'indigo',
      rateUnit: '/day',
      description: 'Bolero, Scorpio & Ertiga for hospital, station & wedding',
      listings: [
        { title: '7-Seater Bolero Neo AC (24x7 Village Taxi)', providerName: 'Amit Kumar Singh', mobile: '9839000219', rate: 1800, experienceYears: 6, village: 'Andupur', description: 'Gonda, Ayodhya, Lucknow airport & emergency hospital travel.' },
        { title: 'Swift Dzire / Ertiga Family Cab', providerName: 'Nitin Mishra', mobile: '9839000220', rate: 1600, experienceYears: 5, village: 'Paraspur', description: 'Clean AC cab for outstation & family functions.' }
      ]
    }
  ];

  for (const catDef of villageCategories) {
    let cat = await ServiceCategory.findOne({ slug: catDef.slug });
    if (!cat) {
      cat = await ServiceCategory.create({
        name: catDef.name,
        hindiName: catDef.hindiName,
        slug: catDef.slug,
        icon: catDef.icon,
        color: catDef.color,
        rateUnit: catDef.rateUnit,
        description: catDef.description,
        isActive: true
      });
    }
    const existingCount = await DynamicServiceListing.countDocuments({ category: cat._id });
    if (existingCount === 0) {
      await DynamicServiceListing.insertMany(
        catDef.listings.map((l) => ({
          category: cat._id,
          owner: provider._id,
          title: l.title,
          providerName: l.providerName,
          mobile: l.mobile,
          rate: l.rate,
          experienceYears: l.experienceYears,
          description: l.description,
          village: l.village,
          block: 'Paraspur',
          district: 'Gonda',
          state: 'Uttar Pradesh',
          isAvailable: true,
          rating: 4.7,
          status: 'approved'
        }))
      );
    }
  }

  console.log('✅ All 14 role accounts and realistic domain data seeded successfully!');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
