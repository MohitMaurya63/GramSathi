const admin = require('firebase-admin');
const { getApps, initializeApp, cert } = require('firebase-admin/app');
const fs = require('fs');
const path = require('path');

const serviceAccountPath = path.join(__dirname, '../../firebase-service-account.json');

let isInitialized = false;

try {
  let serviceAccount = null;
  if (fs.existsSync(serviceAccountPath)) {
    serviceAccount = require(serviceAccountPath);
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }

  if (serviceAccount) {
    if (getApps().length === 0) {
      initializeApp({
        credential: cert(serviceAccount)
      });
    }
    isInitialized = true;
    console.log('Firebase Admin initialized successfully.');
  } else {
    console.warn('WARNING: firebase-service-account.json / FIREBASE_SERVICE_ACCOUNT_JSON not found. Push notifications will be disabled.');
  }
} catch (error) {
  console.error('Firebase Admin initialization error:', error.message);
}

module.exports = {
  admin,
  isInitialized
};
