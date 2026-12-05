import { describe, expect, it } from 'vitest';
import {
    calculateIpv4Subnet,
    getAddressType,
    parseCidrInput,
    parseIpv4,
    prefixToSubnetMask,
    subnetMaskToPrefix,
} from './ipv4-subnet-utils';

const subnet = (address: string, prefix: number) => {
    const result = calculateIpv4Subnet(address, prefix);
    if (!result) throw new Error('no result');
    return [
        result.networkAddress,
        result.broadcastAddress,
        result.firstHost,
        result.lastHost,
        result.usableHosts,
        result.totalAddresses,
    ];
};

describe('ipv4 subnet utils', () => {
    it('handles ordinary, /0, /31 and /32 blocks', () => {
        expect(subnet('192.168.1.10', 24)).toEqual([
            '192.168.1.0',
            '192.168.1.255',
            '192.168.1.1',
            '192.168.1.254',
            254,
            256,
        ]);
        expect(subnet('172.16.5.20', 20)).toEqual([
            '172.16.0.0',
            '172.16.15.255',
            '172.16.0.1',
            '172.16.15.254',
            4094,
            4096,
        ]);
        expect(subnet('200.1.2.3', 0)).toEqual([
            '0.0.0.0',
            '255.255.255.255',
            '0.0.0.1',
            '255.255.255.254',
            4294967294,
            4294967296,
        ]);
        expect(subnet('10.0.0.3', 31)).toEqual(['10.0.0.2', '10.0.0.3', '10.0.0.2', '10.0.0.3', 2, 2]);
        expect(subnet('255.255.255.255', 32)).toEqual(Array(4).fill('255.255.255.255').concat([1, 1]));
    });

    it('converts every prefix to a mask and back', () => {
        for (let prefix = 0; prefix <= 32; prefix++) {
            expect(subnetMaskToPrefix(prefixToSubnetMask(prefix))).toBe(prefix);
        }
        expect(prefixToSubnetMask(26)).toBe('255.255.255.192');
        expect(subnetMaskToPrefix('255.0.255.0')).toBeNull();
    });

    it.each(['1.2.3', '1.2.3.256', '1.2.3.-1', '1.2.3.4.5', '1..2.3', 'a.b.c.d'])('rejects %s', (bad) => {
        expect(parseIpv4(bad)).toBeNull();
    });

    it('parses CIDR and classifies addresses', () => {
        expect(parseCidrInput(' 10.0.0.1 / 8 ')).toEqual({ address: '10.0.0.1', prefix: 8 });
        expect(parseCidrInput('10.0.0.1/33')).toBeNull();
        expect(getAddressType(1)).toBe('This network (reserved)');
        expect(getAddressType(0xac1fffff)).toBe('Private network');
        expect(getAddressType(0xac200000)).toBe('Public unicast');
    });
});
