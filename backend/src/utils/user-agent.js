export function getUserAgentFromHeaders(headers) {
    const keys = Object.keys(headers);
    let UA = '';
    let ua = '';
    let accept = '';
    for (let k of keys) {
        const lower = k.toLowerCase();
        if (lower === 'user-agent') {
            UA = headers[k];
            ua = UA.toLowerCase();
        } else if (lower === 'accept') {
            accept = headers[k];
        }
    }
    return { UA, ua, accept };
}

// Shadowrocket 2.2.94(3537) 之前的版本解析 Clash YAML 中的 client-fingerprint: chrome
// 会错误回落为 Chrome120，导致新版 REALITY 节点握手失败；低于该 build 时默认回退为 V2Ray (URI) 格式
export const SHADOWROCKET_YAML_MIN_BUILD = 3537;

export function getShadowrocketBuild(UA = '') {
    const match = `${UA}`.match(/Shadowrocket\/(\d+)(?=\s|$)/);
    if (!match) return null;
    const build = Number.parseInt(match[1], 10);
    return Number.isSafeInteger(build) ? build : null;
}

export function getPlatformFromUserAgent({
    ua = '',
    UA = '',
    accept = '',
} = {}) {
    if (UA.indexOf('Quantumult%20X') !== -1) {
        return 'QX';
    } else if (ua.indexOf('egern') !== -1) {
        return 'Egern';
    } else if (UA.indexOf('Surfboard') !== -1) {
        return 'Surfboard';
    } else if (UA.indexOf('Surge Mac') !== -1) {
        return 'SurgeMac';
    } else if (UA.indexOf('Surge') !== -1) {
        return 'Surge';
    } else if (UA.indexOf('Decar') !== -1 || UA.indexOf('Loon') !== -1) {
        return 'Loon';
    } else if (UA.indexOf('Shadowrocket') !== -1) {
        const build = getShadowrocketBuild(UA);
        return build !== null && build >= SHADOWROCKET_YAML_MIN_BUILD
            ? 'Shadowrocket'
            : 'V2Ray';
    } else if (UA.indexOf('Stash') !== -1) {
        return 'Stash';
    } else if (
        ua === 'meta' ||
        (ua.indexOf('clash') !== -1 && ua.indexOf('meta') !== -1) ||
        ua.indexOf('clash-verge') !== -1 ||
        ua.indexOf('flclash') !== -1
    ) {
        return 'ClashMeta';
    } else if (ua.indexOf('clash') !== -1) {
        return 'Clash';
    } else if (ua.indexOf('v2ray') !== -1) {
        return 'V2Ray';
    } else if (ua.indexOf('sing-box') !== -1 || ua.indexOf('singbox') !== -1) {
        return 'sing-box';
    } else if (accept.indexOf('application/json') === 0) {
        return 'JSON';
    } else {
        return 'V2Ray';
    }
}

export function getPlatformFromHeaders(headers) {
    const { UA, ua, accept } = getUserAgentFromHeaders(headers);
    return getPlatformFromUserAgent({ ua, UA, accept });
}
