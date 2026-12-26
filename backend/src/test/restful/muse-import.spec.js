import { expect } from 'chai';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import { before, after, beforeEach, afterEach, describe, it } from 'mocha';
import $ from '@/core/app';
import registerMuseImport, { importMuseNodes } from '@/restful/muse-import';
import { produceArtifact } from '@/utils/produce-artifact';
import YAML from '@/utils/yaml';

const { newCredentials } = require('../../management/auth-store.cjs');
const { registerAuth } = require('../../management/auth.cjs');
const { createMuseAuth } = require('../../management/muse-auth.cjs');
const museStore = require('../../management/muse-store.cjs');
const { parseMusePayload, MUSE_YAML_TYPES, MUSE_MAX_BYTES } = require('../../management/muse-payload.cjs');
const token = crypto.randomBytes(32).toString('base64url');
const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
const node = (name = 'Muse-US-test') => ({ name, type: 'vless', server: 'example.com', port: 443, uuid: '11111111-1111-4111-8111-111111111111', tls: true, servername: 'example.com', network: 'tcp' });
const requestBody = (nodes = [node()], extra = {}) => ({ name: 'Muse-Test', nodes, ...extra });
let saved, writes, root, secrets, env, server, base;

function fixture() {
    return {
        subs: [], collections: [{ name: '大海的海', enabled: true, subscriptions: [] }], tokens: [{ name: 'keep-original-share-token' }],
        files: [{ name: 'Clash-Full', type: 'mihomoConfig', sourceType: 'local', content: YAML.dump({ mode: 'rule', proxies: [], 'proxy-groups': [{ name: '全部节点', type: 'select', 'include-all-proxies': true }, { name: '自动-全部节点', type: 'url-test', 'include-all-proxies': true, url: 'https://cp.cloudflare.com/generate_204', interval: 180 }, { name: '默认节点', type: 'select', proxies: ['全部节点'] }], rules: ['MATCH,默认节点'] }), process: [
            { type: 'Add Proxies From Subscription Operator', args: { sourceType: 'collection', sourceName: '大海的海', position: 'replace' } },
            { type: 'Script Operator', args: { mode: 'script', content: fs.readFileSync(path.resolve(__dirname, '../../../../scripts/dynamic-region-groups.js'), 'utf8') } },
        ] }],
    };
}

async function upload(body, authorization = token, endpoint = '/api/integrations/muse/nodes') {
    const response = await fetch(base + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authorization ? { Authorization: `Bearer ${authorization}` } : {}) }, body: JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
}

async function uploadYaml(body, type = 'application/yaml', authorization = token) {
    const response = await fetch(base + '/api/integrations/muse/nodes', { method: 'POST', headers: { 'Content-Type': type, Authorization: `Bearer ${authorization}` }, body: typeof body === 'string' ? body : YAML.dump(body) });
    return { status: response.status, data: await response.json() };
}

describe('Muse node import', function () {
    before(async function () {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'muse-auth-tests-'));
        const generated = await newCredentials();
        secrets = generated.secrets;
        fs.writeFileSync(path.join(root, 'auth.json'), JSON.stringify(generated.credentials), { mode: 0o600 });
        env = { NODE_ENV: 'production', SUB_STORE_AUTH_ENABLED: 'true', SUB_STORE_AUTH_FILE: path.join(root, 'auth.json'), SUB_STORE_AUTH_SESSIONS_FILE: path.join(root, 'sessions.json'), SUB_STORE_DATA_BASE_PATH: path.join(root, 'data'), SUB_STORE_PUBLIC_ORIGIN: 'https://example.com', SUB_STORE_MUSE_TOKEN_HASH: tokenHash };
    });
    beforeEach(async function () {
        saved = { cache: $.cache, persist: museStore.persistMuseCache, info: $.info, error: $.error, warn: $.warn };
        $.cache = fixture();
        writes = 0;
        museStore.persistMuseCache = (app, cache) => { app.cache = cache; writes++; };
        $.info = $.error = $.warn = () => {};
        const app = express();
        app.use(express.json());
        app.use(express.raw({ type: MUSE_YAML_TYPES, limit: MUSE_MAX_BYTES }));
        registerMuseImport(app, { env });
        registerAuth(app, { env });
        app.get('/api/subs', (req, res) => res.json({ status: 'success' }));
        app.post('/api/subs', (req, res) => res.json({ status: 'success' }));
        server = await new Promise(resolve => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
        base = `http://127.0.0.1:${server.address().port}`;
    });
    afterEach(async function () {
        await new Promise(resolve => server.close(resolve));
        $.cache = saved.cache;
        museStore.persistMuseCache = saved.persist;
        $.info = saved.info; $.error = saved.error; $.warn = saved.warn;
    });
    after(function () { fs.rmSync(root, { recursive: true, force: true }); });

    it('accepts the dedicated key without login and emits nodes and dynamic regions in the existing complete file', async function () {
        const before = JSON.stringify({ files: $.cache.files, tokens: $.cache.tokens });
        const result = await upload(requestBody());
        expect(result.status).to.equal(201);
        expect(result.data.data).to.include({ created: true, added: 1, total: 1, connectivityChecked: false });
        expect($.cache.subs[0]).to.include({ source: 'local', enabled: true, autoManage: false, museImport: true });
        expect($.cache.collections[0].subscriptions).to.deep.equal(['Muse-Test']);
        expect(writes).to.equal(1);
        expect(JSON.stringify({ files: $.cache.files, tokens: $.cache.tokens })).to.equal(before);
        const output = YAML.parse(await produceArtifact({ type: 'file', name: 'Clash-Full' }));
        expect(output.proxies.map(item => item.name)).to.deep.equal(['Muse-US-test']);
        expect(output['proxy-groups'].some(item => item.name === 'US美国' && item.proxies.includes('Muse-US-test'))).to.equal(true);
        expect(output.rules).to.deep.equal(['MATCH,默认节点']);
        expect(JSON.stringify($.cache)).not.to.contain(token);
    });

    it('rejects absent, wrong and administrator credentials for the dedicated import endpoint', async function () {
        for (const key of [null, 'incorrect', secrets.apiToken]) expect((await upload(requestBody(), key)).status).to.equal(401);
        expect(writes).to.equal(0);
    });

    it('accepts YAML nodes and proxies with the existing key and shares the same merge semantics', async function () {
        const before = JSON.stringify({ files: $.cache.files, tokens: $.cache.tokens });
        for (const type of MUSE_YAML_TYPES) {
            const result = await uploadYaml({ name: 'Muse-Test', mode: 'merge', dryRun: true, proxies: [node()] }, type + '; charset=utf-8');
            expect(result.status).to.equal(200);
            expect(result.data.data).to.include({ dryRun: true, total: 1 });
        }
        expect(writes).to.equal(0);
        expect((await uploadYaml(requestBody())).status).to.equal(201);
        expect((await uploadYaml({ name: 'Muse-Test', proxies: [node()] })).data.data).to.include({ unchanged: 1, total: 1 });
        expect((await upload(requestBody([node('Muse-JP-test')]))).data.data.total).to.equal(2);
        const output = YAML.parse(await produceArtifact({ type: 'file', name: 'Clash-Full' }));
        expect(output.proxies.map(item => item.name)).to.deep.equal(['Muse-US-test', 'Muse-JP-test']);
        expect(JSON.stringify({ files: $.cache.files, tokens: $.cache.tokens })).to.equal(before);
    });

    it('rejects invalid YAML and unsupported formats without changing data or exposing raw nodes', async function () {
        const before = JSON.stringify($.cache);
        for (const text of ['name: [secret-password', 'name: A\nname: B\nnodes: []', '---\nname: A\n---\nname: B', 'name: A\nnodes: &nodes []\nproxies: *nodes', 'name: A\nnodes: !unsafe []', 'name: A\nnodes: *missing', 'name: A\nnodes: [{ <<: { type: trojan } }]', YAML.dump({ ...requestBody(), proxies: [node()] }), YAML.dump(requestBody([{ ...node(), port: '443' }])), YAML.dump(requestBody()).replace('port: 443', 'port: .inf')]) {
            const result = await uploadYaml(text);
            expect(result.status).to.equal(400);
            expect(JSON.stringify(result.data)).not.to.contain('secret-password');
            expect(JSON.stringify($.cache)).to.equal(before);
        }
        expect((await uploadYaml('invalid: [', 'application/yaml', 'wrong')).status).to.equal(401);
        expect((await uploadYaml(requestBody(), 'text/plain')).status).to.equal(415);
        expect(writes).to.equal(0);
    });

    it('enforces YAML byte and UTF-8 limits before parsing', function () {
        expect(() => parseMusePayload({ museBodyFormat: 'yaml', body: Buffer.alloc(MUSE_MAX_BYTES + 1) })).to.throw('512 KiB');
        expect(() => parseMusePayload({ museBodyFormat: 'yaml', body: Buffer.from([0xff]) })).to.throw('YAML 格式无效');
        expect(() => parseMusePayload({ museBodyFormat: 'yaml', body: Buffer.from('name: A\nnodes: [{ [a, b]: value }]') })).to.throw('YAML 格式无效');
    });

    it('does not authorize any other management route with the Muse key', async function () {
        expect((await fetch(base + '/api/subs', { headers: { Authorization: `Bearer ${token}` } })).status).to.equal(401);
        expect((await upload(requestBody(), token, '/api/subs')).status).to.equal(401);
        expect((await fetch(base + '/api/subs', { headers: { Authorization: `Bearer ${secrets.apiToken}` } })).status).to.equal(200);
    });

    it('previews without writing and merges idempotently with updates by node name', async function () {
        expect((await upload(requestBody([node()], { dryRun: true }))).data.data.dryRun).to.equal(true);
        expect(writes).to.equal(0);
        await upload(requestBody());
        const again = await upload(requestBody());
        expect(again.data.data).to.include({ created: false, unchanged: 1, added: 0, total: 1 });
        const update = await upload(requestBody([{ ...node(), port: 8443 }, node('Muse-JP-test')]));
        expect(update.data.data).to.include({ updated: 1, added: 1, total: 2 });
        expect($.cache.collections[0].subscriptions).to.deep.equal(['Muse-Test']);
        const replace = await upload(requestBody([node('Muse-JP-test')], { mode: 'replace' }));
        expect(replace.data.data).to.include({ removed: 1, total: 1 });
    });

    it('rejects a whole invalid batch and preserves all existing data', async function () {
        await upload(requestBody());
        const before = JSON.stringify($.cache);
        const count = writes;
        for (const invalid of [{ ...node('bad'), uuid: 'invalid' }, { ...node('bad'), port: '443' }, { ...node('bad'), type: 'direct' }, { ...node('bad'), password: null, type: 'trojan' }, { ...node('bad'), tls: true, 'reality-opts': { 'public-key': '' } }, { ...node('bad'), _req: { headers: {} } }, { ...node('bad'), process: [] }]) {
            const result = await upload(requestBody([node('good'), invalid]));
            expect(result.status).to.equal(400);
            expect(JSON.stringify(result.data)).not.to.contain('example.com');
            expect(JSON.stringify($.cache)).to.equal(before);
        }
        expect(writes).to.equal(count);
    });

    it('validates requests, duplicate names, size limits and target configuration', function () {
        for (const body of [requestBody([], {}), requestBody([node(), node()]), requestBody([node()], { name: '../escape' }), requestBody([node()], { mode: 'append' }), requestBody([node()], { dryRun: 'true' }), requestBody([node()], { collection: 'other' }), requestBody(Array(501).fill(node())), requestBody([{ ...node(), password: 'x'.repeat(512 * 1024) }])]) expect(() => importMuseNodes(body)).to.throw();
        $.cache.collections[0].enabled = false;
        expect(() => importMuseNodes(requestBody())).to.throw('目标组合');
        $.cache.collections[0].enabled = true;
        $.cache.files[0].process.pop();
        expect(() => importMuseNodes(requestBody())).to.throw('动态分组');
        expect(writes).to.equal(0);
    });

    it('protects existing non-Muse subscriptions, disabled imports and conflicting group names', function () {
        $.cache.subs.push({ name: 'Muse-Test', source: 'local', content: 'original' });
        expect(() => importMuseNodes(requestBody())).to.throw('不是 Muse');
        $.cache.subs = [];
        importMuseNodes(requestBody());
        $.cache.subs[0].enabled = false;
        expect(() => importMuseNodes(requestBody())).to.throw('停用');
        $.cache.subs[0].enabled = true;
        expect(() => importMuseNodes(requestBody([node('全部节点')]))).to.throw('重名');
    });

    it('supports HY2 and REALITY without losing transport parameters', function () {
        const result = importMuseNodes(requestBody([{ name: 'Muse-HK-HY2', type: 'hysteria2', server: 'example.com', port: 443, password: 'test-password', sni: 'example.com', obfs: 'salamander', 'obfs-password': 'obfs-test' }, { ...node('Muse-JP-REALITY'), 'client-fingerprint': 'chrome', 'reality-opts': { 'public-key': 'A'.repeat(43), 'short-id': 'ab12' }, flow: 'xtls-rprx-vision' }]));
        expect(result.total).to.equal(2);
        const proxies = YAML.parse($.cache.subs[0].content).proxies;
        expect(proxies[0]).to.include({ type: 'hysteria2', obfs: 'salamander', 'obfs-password': 'obfs-test' });
        expect(proxies[1]['reality-opts']).to.deep.equal({ 'public-key': 'A'.repeat(43), 'short-id': 'ab12' });
    });

    it('reports storage failures without credentials or partial cache changes', async function () {
        const before = JSON.stringify($.cache);
        museStore.persistMuseCache = () => { throw Object.assign(new Error('private-storage-path'), { code: 'EACCES' }); };
        const result = await upload(requestBody());
        expect(result.status).to.equal(500);
        expect(result.data.error.code).to.equal('IMPORT_FAILED');
        expect(JSON.stringify(result.data)).not.to.contain('private-storage-path');
        expect(JSON.stringify($.cache)).to.equal(before);
    });

    it('fails closed when unconfigured and bounds requests per minute', function () {
        let status, code, next = 0, time = 0;
        const res = { set() { return this; }, status(value) { status = value; return this; }, json(value) { code = value.error.code; } };
        const req = () => ({ headers: { authorization: `Bearer ${token}` }, is: () => true });
        createMuseAuth({ env: {} })(req(), res, () => next++);
        expect(status).to.equal(503);
        expect(code).to.equal('MUSE_IMPORT_DISABLED');
        expect(() => createMuseAuth({ env: { SUB_STORE_MUSE_TOKEN_HASH: 'bad' } })).to.throw('INVALID_MUSE_TOKEN_HASH');
        const auth = createMuseAuth({ env, now: () => time });
        for (let i = 0; i < 121; i++) auth(req(), res, () => next++);
        expect(next).to.equal(120);
        expect(status).to.equal(429);
        time = 60_000;
        auth(req(), res, () => next++);
        expect(next).to.equal(121);
    });
});
