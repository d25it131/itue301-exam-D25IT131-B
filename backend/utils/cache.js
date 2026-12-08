const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

// TTL set to 60 seconds as required by Task 5
const appCache = new NodeCache({ stdTTL: 60 });

module.exports = {
  appCache,
  DOCTORS_CACHE_KEY,
};
