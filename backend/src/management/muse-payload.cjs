'use strict';

const { TextDecoder } = require('node:util');
const { parseDocument, visit, isMap, isScalar } = require('yaml');

const MUSE_YAML_TYPES = ['application/yaml', 'text/yaml', 'application/x-yaml', 'text/x-yaml'];
const MUSE_MAX_BYTES = 512 * 1024;

function invalidYaml() {
    return Object.assign(new Error('YAML 格式无效；请使用单文档、唯一字段名，不使用锚点、别名或合并键'), { code: 'INVALID_YAML', status: 400 });
}

function parseMusePayload(req) {
    if (req.museBodyFormat !== 'yaml') return req.body;
    const raw = req.body;
    if (!Buffer.isBuffer(raw) && typeof raw !== 'string') throw invalidYaml();
    if (Buffer.byteLength(raw) > MUSE_MAX_BYTES) throw Object.assign(new Error('上传内容不能超过 512 KiB'), { code: 'PAYLOAD_TOO_LARGE', status: 413 });
    let body;
    try {
        const content = Buffer.isBuffer(raw) ? new TextDecoder('utf-8', { fatal: true }).decode(raw) : raw;
        const doc = parseDocument(content, { version: '1.2', schema: 'core', uniqueKeys: true, merge: false, resolveKnownTags: false, logLevel: 'silent', prettyErrors: false });
        if (doc.errors.length || doc.warnings.length) throw invalidYaml();
        visit(doc, (_key, node) => {
            if (node?.anchor) throw invalidYaml();
            if (isMap(node) && node.items.some(pair => !isScalar(pair.key) || typeof pair.key.value !== 'string' || pair.key.value === '<<')) throw invalidYaml();
        });
        body = doc.toJS({ maxAliasCount: 0 });
    } catch { throw invalidYaml(); }
    if (body && typeof body === 'object' && !Array.isArray(body) && Object.hasOwn(body, 'proxies')) {
        if (Object.hasOwn(body, 'nodes')) throw Object.assign(new Error('nodes 和 proxies 只能使用一个'), { code: 'INVALID_REQUEST', status: 400 });
        body.nodes = body.proxies;
        delete body.proxies;
    }
    return body;
}

module.exports = { parseMusePayload, MUSE_YAML_TYPES, MUSE_MAX_BYTES };
