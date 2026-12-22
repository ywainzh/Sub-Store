import { expect } from 'chai';
import { describe, it } from 'mocha';

import {
    getPlatformFromHeaders,
    getShadowrocketBuild,
    SHADOWROCKET_YAML_MIN_BUILD,
} from '@/utils/user-agent';

describe('user-agent platform detection', function () {
    it('extracts numeric build number from Shadowrocket User-Agent', function () {
        expect(
            getShadowrocketBuild(
                'Shadowrocket/3450 CFNetwork/3860.500.112 Darwin/25.4.0 iPhone16,2',
            ),
        ).to.equal(3450);
        expect(
            getShadowrocketBuild(
                'Shadowrocket/3537 CFNetwork/3860.500.112 Darwin/25.4.0',
            ),
        ).to.equal(3537);
        expect(getShadowrocketBuild('Shadowrocket/3600')).to.equal(3600);
        expect(getShadowrocketBuild('Shadowrocket')).to.equal(null);
        expect(getShadowrocketBuild('Shadowrocket/2.2.94')).to.equal(null);
    });

    it('falls back to V2Ray for Shadowrocket builds below the YAML fingerprint fix threshold', function () {
        expect(
            getPlatformFromHeaders({
                'User-Agent':
                    'Shadowrocket/3450 CFNetwork/3860.500.112 Darwin/25.4.0 iPhone16,2',
            }),
        ).to.equal('V2Ray');

        expect(
            getPlatformFromHeaders({
                'user-agent': `Shadowrocket/${SHADOWROCKET_YAML_MIN_BUILD - 1} CFNetwork/1496.0.7 Darwin/23.5.0`,
            }),
        ).to.equal('V2Ray');

        expect(
            getPlatformFromHeaders({
                'User-Agent': 'Shadowrocket',
            }),
        ).to.equal('V2Ray');

        expect(
            getPlatformFromHeaders({
                'User-Agent': 'Shadowrocket/2.2.94 CFNetwork/1496.0.7',
            }),
        ).to.equal('V2Ray');
    });

    it('uses Shadowrocket YAML target for fixed Shadowrocket builds and newer', function () {
        expect(
            getPlatformFromHeaders({
                'User-Agent': `Shadowrocket/${SHADOWROCKET_YAML_MIN_BUILD} CFNetwork/3860.500.112 Darwin/25.4.0 iPhone16,2`,
            }),
        ).to.equal('Shadowrocket');

        expect(
            getPlatformFromHeaders({
                'User-Agent':
                    'Shadowrocket/3600 CFNetwork/3860.500.112 Darwin/25.4.0',
            }),
        ).to.equal('Shadowrocket');
    });

    it('preserves detection for other clients such as ClashMeta', function () {
        expect(
            getPlatformFromHeaders({
                'User-Agent': 'clash-verge/v2.5.2',
            }),
        ).to.equal('ClashMeta');
    });
});
