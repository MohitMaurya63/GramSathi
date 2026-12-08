const SchemeSyncService = require('../services/SchemeSyncService');

// Hardcoded schemes removed — initializes from live public API only if DB is empty
const seedSchemes = async () => {
  await SchemeSyncService.syncIfEmpty();
};

module.exports = seedSchemes;
