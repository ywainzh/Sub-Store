'use strict';

const path = require('node:path');
const { atomicJson } = require('./contract.cjs');

function persistMuseCache(app, cache, env = process.env) {
    // Commit subscriptions and membership together. Only expose the new cache
    // after the single data file has been durably replaced; root/auth are untouched.
    const file = path.join(env.SUB_STORE_DATA_BASE_PATH || '.', 'sub-store.json');
    atomicJson(file, cache);
    app.cache = cache;
}

module.exports = { persistMuseCache };
