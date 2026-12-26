'use strict';

const crypto = require('node:crypto');
const { failure } = require('./auth.cjs');
const { MUSE_YAML_TYPES } = require('./muse-payload.cjs');

// A separate capability: this token never authenticates management routes.
function createMuseAuth({ env = process.env, now = Date.now } = {}) {
    const hash = env.SUB_STORE_MUSE_TOKEN_HASH;
    if (hash && !/^[a-f0-9]{64}$/.test(hash)) throw new Error('INVALID_MUSE_TOKEN_HASH');
    let windowStart = now();
    let attempts = 0;
    return (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        if (!hash) return failure(res, 'MUSE_IMPORT_DISABLED', 'Muse 导入接口尚未配置密钥', 503);
        if (now() - windowStart >= 60_000) { windowStart = now(); attempts = 0; }
        if (++attempts > 120) {
            res.set('Retry-After', String(Math.max(1, Math.ceil((windowStart + 60_000 - now()) / 1000))));
            return failure(res, 'MUSE_RATE_LIMITED', '请求过多，请稍后重试', 429);
        }
        const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization || '');
        if (!match || !crypto.timingSafeEqual(crypto.createHash('sha256').update(match[1]).digest(), Buffer.from(hash, 'hex'))) {
            return failure(res, 'UNAUTHORIZED', 'Muse 导入密钥无效', 401);
        }
        // Credentials must not reach subscription processing, storage or logs.
        for (const key of ['authorization', 'cookie', 'x-csrf-token']) delete req.headers[key];
        delete req.rawBody;
        if (req.is('application/json')) req.museBodyFormat = 'json';
        else if (req.is(MUSE_YAML_TYPES)) req.museBodyFormat = 'yaml';
        else return failure(res, 'INVALID_CONTENT_TYPE', '请使用 application/json 或 application/yaml', 415);
        next();
    };
}

module.exports = { createMuseAuth };
