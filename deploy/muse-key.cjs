#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Write the plaintext only to an explicitly selected private file, never stdout.
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== '--output' || !path.isAbsolute(args[1])) {
    console.error('Usage: node deploy/muse-key.cjs --output <absolute-private-file>');
    process.exit(1);
}
const output = path.resolve(args[1]);
const repository = path.resolve(__dirname, '..');
const relative = path.relative(repository, output);
if (relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))) {
    console.error('Muse credentials must be stored outside the repository.');
    process.exit(1);
}
const key = crypto.randomBytes(32).toString('base64url');
fs.mkdirSync(path.dirname(output), { recursive: true, mode: 0o700 });
fs.writeFileSync(output, JSON.stringify({ key, tokenHash: crypto.createHash('sha256').update(key).digest('hex'), endpoint: 'https://sub-store.0222999.xyz/api/integrations/muse/nodes' }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
console.log('Created private Muse credentials; configure SUB_STORE_MUSE_TOKEN_HASH from tokenHash.');
