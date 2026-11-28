// Run: npx jiti src/features/ipv4-subnet-calculator/lib/ipv4-subnet-utils.selfcheck.ts
import assert from 'node:assert/strict';
import {
    calculateIpv4Subnet,
    getAddressType,
    parseCidrInput,
    parseIpv4,
    subnetMaskToPrefix,
    prefixToSubnetMask,
} from './ipv4-subnet-utils';

const subnet = (address: string, prefix: number) => {
    const result = calculateIpv4Subnet(address, prefix);
    assert.ok(result);
    return [result.networkAddress, result.broadcastAddress, result.firstHost, result.lastHost, result.usableHosts, result.totalAddresses];
};

assert.deepEqual(subnet('192.168.1.10', 24), ['192.168.1.0', '192.168.1.255', '192.168.1.1', '192.168.1.254', 254, 256]);
assert.deepEqual(subnet('200.1.2.3', 0), ['0.0.0.0', '255.255.255.255', '0.0.0.1', '255.255.255.254', 4294967294, 4294967296]);
assert.deepEqual(subnet('10.0.0.3', 31), ['10.0.0.2', '10.0.0.3', '10.0.0.2', '10.0.0.3', 2, 2]);
assert.deepEqual(subnet('255.255.255.255', 32), ['255.255.255.255', '255.255.255.255', '255.255.255.255', '255.255.255.255', 1, 1]);

for (let prefix = 0; prefix <= 32; prefix++) {
    assert.equal(subnetMaskToPrefix(prefixToSubnetMask(prefix)), prefix);
}
assert.equal(subnetMaskToPrefix('255.0.255.0'), null);
for (const bad of ['1.2.3', '1.2.3.256', '1.2.3.-1', '1.2.3.4.5', '1..2.3', 'a.b.c.d']) {
    assert.equal(parseIpv4(bad), null, bad);
}
assert.deepEqual(parseCidrInput(' 10.0.0.1 / 8 '), { address: '10.0.0.1', prefix: 8 });
assert.equal(parseCidrInput('10.0.0.1/33'), null);
assert.equal(getAddressType(1), 'This network (reserved)');
assert.equal(getAddressType(0xac1fffff), 'Private network');
assert.equal(getAddressType(0xac200000), 'Public unicast');

console.log('ipv4-subnet-utils ok');
