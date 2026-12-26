import $ from '@/core/app';
import { ProxyUtils } from '@/core/proxy-utils';
import YAML from '@/utils/yaml';
import { SUBS_KEY, COLLECTIONS_KEY, FILES_KEY } from '@/constants';
import { normalizeAvailabilityConfig } from '@/utils/subscription-status';

const TYPES = new Set(['ss', 'vmess', 'vless', 'trojan', 'hysteria2', 'tuic', 'socks5', 'http']);
const MAX_NODES = 500;
const MAX_BYTES = 512 * 1024;
const RESERVED = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS', 'COMPATIBLE', 'GLOBAL']);

function reject(code, message, status = 400) {
    const error = new Error(message);
    error.code = code;
    error.status = status;
    throw error;
}

function validName(name, max = 128) {
    return typeof name === 'string' && name.length > 0 && name.length <= max &&
        name === name.trim() && !/[/\\]/.test(name) &&
        ![...name].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127);
}

function validateJson(value, depth = 0) {
    if (depth > 12) reject('INVALID_NODE', '节点参数嵌套过深');
    if (typeof value === 'number' && !Number.isFinite(value)) reject('INVALID_NODE', '节点参数不能包含 NaN 或 Infinity');
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
        if (key.startsWith('_') || ['constructor', 'prototype'].includes(key)) {
            reject('INVALID_NODE', '节点不能包含内部字段或脚本字段');
        }
        validateJson(child, depth + 1);
    }
}

function validateNode(node, index) {
    const message = `第 ${index + 1} 个节点`;
    if (!node || typeof node !== 'object' || Array.isArray(node)) reject('INVALID_NODE', `${message} 必须是 Mihomo 节点对象`);
    validateJson(node);
    if (!validName(node.name) || RESERVED.has(node.name)) reject('INVALID_NODE', `${message} 的 name 无效或为保留名称`);
    if (!TYPES.has(node.type)) reject('INVALID_NODE', `${message} 的 type 不受支持`);
    if (typeof node.server !== 'string' || !node.server || node.server.length > 253 || /[\s/\\#?@]/.test(node.server)) reject('INVALID_NODE', `${message} 的 server 必须是主机名或 IP`);
    if (!Number.isInteger(node.port) || node.port < 1 || node.port > 65535) reject('INVALID_NODE', `${message} 的 port 必须是 1–65535 的整数`);
    for (const field of ['process', 'supported', 'resolved', 'subscriptions', 'dialer-proxy', 'underlying-proxy']) {
        if (Object.hasOwn(node, field)) reject('INVALID_NODE', `${message} 不允许 ${field} 字段`);
    }
    if (['vmess', 'vless', 'tuic'].includes(node.type) && !ProxyUtils.isValidUUID(node.uuid)) reject('INVALID_NODE', `${message} 必须提供有效 UUID`);
    if (['ss', 'trojan', 'hysteria2', 'tuic'].includes(node.type) && (typeof node.password !== 'string' || !node.password)) reject('INVALID_NODE', `${message} 必须提供 password`);
    if (['ss', 'vmess'].includes(node.type) && (typeof node.cipher !== 'string' || !node.cipher)) reject('INVALID_NODE', `${message} 必须提供 cipher`);
    for (const field of ['tls', 'udp', 'skip-cert-verify', 'tfo']) {
        if (node[field] != null && typeof node[field] !== 'boolean') reject('INVALID_NODE', `${message} 的 ${field} 必须是布尔值`);
    }
    if (node['reality-opts'] && (!node.tls || typeof node['reality-opts']['public-key'] !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(node['reality-opts']['public-key']))) reject('INVALID_NODE', `${message} 的 REALITY 必须启用 tls 并提供有效 public-key`);
    if (node['reality-opts']?.['short-id'] != null && !/^(?:[a-fA-F0-9]{2}){0,8}$/.test(node['reality-opts']['short-id'])) reject('INVALID_NODE', `${message} 的 REALITY short-id 必须是偶数长度、最多 16 位的十六进制字符串`);
    if (node.type === 'hysteria2' && node.obfs && (node.obfs !== 'salamander' || typeof node['obfs-password'] !== 'string' || !node['obfs-password'])) reject('INVALID_NODE', `${message} 的 obfs 必须为 salamander 并提供 obfs-password`);
    return node;
}

// Parse and produce through the same pipeline used by the complete share.
function normalizeNodes(nodes) {
    const seen = new Set();
    for (const [index, node] of nodes.entries()) {
        validateNode(node, index);
        if (seen.has(node.name)) reject('DUPLICATE_NODE_NAME', '同一批节点的 name 不能重复');
        seen.add(node.name);
    }
    const parsed = nodes.flatMap(node => ProxyUtils.parse(JSON.stringify(node)));
    const output = YAML.parse(ProxyUtils.produce(parsed, 'mihomo'))?.proxies;
    if (!Array.isArray(output) || output.length !== nodes.length || output.some((node, index) => node.name !== nodes[index].name)) {
        reject('UNSUPPORTED_NODE', '有节点无法完整转换为 Mihomo，请检查协议和传输参数');
    }
    return output;
}

function readList(key) {
    const value = $.read(key);
    return Array.isArray(value) ? value : [];
}

export function importMuseNodes(body, { collectionName = '大海的海', fileName = 'Clash-Full' } = {}) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !['name', 'mode', 'nodes', 'dryRun'].includes(key))) reject('INVALID_REQUEST', '只允许 name、mode、nodes、dryRun 字段');
    if (!validName(body.name, 100)) reject('INVALID_NAME', 'name 必须是 1–100 字符的订阅名称，不能包含斜杠、控制字符或首尾空格');
    const mode = body.mode ?? 'merge';
    if (!['merge', 'replace'].includes(mode)) reject('INVALID_MODE', 'mode 必须为 merge 或 replace');
    if (body.dryRun != null && typeof body.dryRun !== 'boolean') reject('INVALID_REQUEST', 'dryRun 必须是布尔值');
    if (!Array.isArray(body.nodes) || !body.nodes.length || body.nodes.length > MAX_NODES) reject('INVALID_NODES', `nodes 必须包含 1–${MAX_NODES} 个节点`);
    if (JSON.stringify(body).length > MAX_BYTES || ProxyUtils.Buffer.byteLength(JSON.stringify(body), 'utf8') > MAX_BYTES) reject('PAYLOAD_TOO_LARGE', '上传内容不能超过 512 KiB', 413);

    const subs = readList(SUBS_KEY);
    const collections = readList(COLLECTIONS_KEY);
    const file = readList(FILES_KEY).find(item => item.name === fileName);
    const collection = collections.find(item => item.name === collectionName);
    if (!collection || !Array.isArray(collection.subscriptions) || collection.enabled === false || !file || file.type !== 'mihomoConfig' || file.sourceType !== 'local') reject('IMPORT_TARGET_UNAVAILABLE', '目标组合或完整配置不存在、停用或配置不正确', 409);
    const injection = file.process?.findIndex(item => item.type === 'Add Proxies From Subscription Operator' && item.args?.sourceType === 'collection' && item.args?.sourceName === collectionName && item.args?.position === 'replace');
    if (!(injection >= 0) || !file.process.slice(injection + 1).some(item => item.type === 'Script Operator' && item.args?.mode === 'script' && item.args?.content)) reject('IMPORT_TARGET_UNAVAILABLE', '完整配置缺少组合注入或动态分组处理器', 409);
    const existing = subs.find(item => item.name === body.name);
    if (existing && existing.museImport !== true) reject('SUBSCRIPTION_CONFLICT', '已有同名订阅不是 Muse 创建的，请使用另一个订阅名称', 409);
    if (existing && (existing.source !== 'local' || existing.enabled === false || existing.process?.length)) reject('SUBSCRIPTION_CONFLICT', '已有 Muse 订阅已被停用或手工修改处理流程，请先在管理页面检查', 409);

    const incoming = normalizeNodes(body.nodes);
    const previous = existing ? YAML.parse(existing.content)?.proxies : [];
    if (existing && !Array.isArray(previous)) reject('SUBSCRIPTION_CONFLICT', '已有 Muse 订阅内容已被手工修改，请先在管理页面检查', 409);
    const merged = new Map(mode === 'merge' ? previous.map(node => [node.name, node]) : []);
    let added = 0, updated = 0, unchanged = 0;
    const previousByName = new Map(previous.map(node => [node.name, node]));
    for (const node of incoming) {
        if (!previousByName.has(node.name)) added++;
        else if (JSON.stringify(previousByName.get(node.name)) === JSON.stringify(node)) unchanged++;
        else updated++;
        merged.set(node.name, node);
    }
    if (merged.size > MAX_NODES) reject('INVALID_NODES', `单个 Muse 订阅最多保存 ${MAX_NODES} 个节点`);
    const groupNames = (YAML.parse(file.content)?.['proxy-groups'] || []).map(group => group.name);
    const usedNames = new Set([...RESERVED, ...groupNames]);
    for (const other of subs.filter(item => item.name !== body.name && item.enabled !== false && collection.subscriptions.includes(item.name))) {
        // Local collisions can be checked without fetching private remote sources.
        if (other.source === 'local' && other.content) for (const node of ProxyUtils.parse(other.content)) usedNames.add(node.name);
    }
    if ([...merged.keys()].some(name => usedNames.has(name))) reject('NODE_NAME_CONFLICT', '节点名与已有本地节点或配置分组重名，请为 Muse 节点使用独立名称前缀', 409);
    const content = YAML.dump({ proxies: [...merged.values()] });
    const subscription = normalizeAvailabilityConfig({ ...existing, name: body.name, source: 'local', content, process: [], enabled: true, autoManage: false, museImport: true });
    const subscriptions = collection.subscriptions.includes(body.name) ? collection.subscriptions : [...collection.subscriptions, body.name];
    const data = {
        name: body.name, created: !existing, mode, dryRun: body.dryRun === true,
        received: incoming.length, added, updated, unchanged,
        removed: mode === 'replace' ? previous.filter(node => !merged.has(node.name)).length : 0,
        total: merged.size, collection: collectionName, file: fileName,
        validation: 'mihomo-conversion', connectivityChecked: false,
        message: body.dryRun ? '校验通过，未保存' : '导入成功，刷新原 Clash-Full 分享订阅即可同步',
    };
    if (!body.dryRun) {
        const nextSubs = existing ? subs.map(item => item.name === body.name ? subscription : item) : [...subs, subscription];
        const nextCollections = collections.map(item => item.name === collectionName ? { ...item, subscriptions } : item);
        // One synchronous persistence operation contains both changes; no awaits
        // or network calls can interleave another import with this commit.
        require('../management/muse-store.cjs').persistMuseCache($, { ...$.cache, [SUBS_KEY]: nextSubs, [COLLECTIONS_KEY]: nextCollections });
    }
    return data;
}

export default function registerMuseImport(app, { env = process.env } = {}) {
    const { createMuseAuth } = require('../management/muse-auth.cjs');
    const { parseMusePayload } = require('../management/muse-payload.cjs');
    const { success, failure } = require('../management/auth.cjs');
    app.post('/api/integrations/muse/nodes', createMuseAuth({ env }), (req, res) => {
        try {
            const data = importMuseNodes(parseMusePayload(req), { collectionName: env.SUB_STORE_MUSE_COLLECTION || '大海的海', fileName: env.SUB_STORE_MUSE_FILE || 'Clash-Full' });
            success(res, data, data.created && !data.dryRun ? 201 : 200);
        } catch (error) {
            // Never return parser errors, raw nodes or request credentials.
            failure(res, error.status ? error.code : 'IMPORT_FAILED', error.status ? error.message : '导入失败，请检查节点参数或联系管理员', error.status || 500);
        }
    });
}
