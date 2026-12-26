'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { persistMuseCache } = require('../../backend/src/management/muse-store.cjs');

test('Muse persistence saves subscription and membership together while preserving unrelated state', t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'muse-persist-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    const app = { cache: { old: true } };
    fs.writeFileSync(path.join(directory, 'root.json'), 'private-root');
    const cache = { subs: [{ name: 'Muse-A' }], collections: [{ name: '大海的海', subscriptions: ['Muse-A'] }], files: [{ name: 'Clash-Full' }], tokens: [{ name: 'original' }] };
    persistMuseCache(app, cache, { SUB_STORE_DATA_BASE_PATH: directory });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, 'sub-store.json'))), cache);
    assert.equal(app.cache, cache);
    assert.equal(fs.readFileSync(path.join(directory, 'root.json'), 'utf8'), 'private-root');
    assert.deepEqual(fs.readdirSync(directory).sort(), ['root.json', 'sub-store.json']);
});

test('failed Muse persistence leaves the in-memory subscriptions and membership unchanged', () => {
    const original = { subs: [], collections: [] };
    const app = { cache: original };
    assert.throws(() => persistMuseCache(app, { subs: [{ name: 'Muse-A' }] }, { SUB_STORE_DATA_BASE_PATH: path.join(os.tmpdir(), 'muse-absent-' + Date.now(), 'missing') }));
    assert.equal(app.cache, original);
});
