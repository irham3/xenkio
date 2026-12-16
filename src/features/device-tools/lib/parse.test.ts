import { describe, expect, it } from 'vitest';
import { batteryLevel, isPartitionName, parseVariables, remoteTarget } from './parse';

describe('parseVariables', () => {
    it('splits at the last colon and drops the prefix and empty lines', () => {
        const text = '(bootloader) product: sunfish\npartition-size:boot_a: 0x4000000\nunlocked: no\n\nall: \n';
        expect(parseVariables(text)).toEqual([
            { name: 'product', value: 'sunfish' },
            { name: 'partition-size:boot_a', value: '0x4000000' },
            { name: 'unlocked', value: 'no' },
        ]);
    });
});

describe('isPartitionName', () => {
    it('refuses anything that could become another fastboot command', () => {
        expect(isPartitionName('vendor_boot')).toBe(true);
        expect(['', 'boot a', 'boot:raw', 'a'.repeat(40)].some(isPartitionName)).toBe(false);
    });
});

describe('device values', () => {
    it('reads the battery level and works out where a pushed file lands', () => {
        expect(batteryLevel('Current Battery Service state:\n  AC powered: false\n  level: 87\n')).toBe(87);
        expect(batteryLevel('no battery here')).toBeNull();
        expect(remoteTarget('/sdcard/Download/', 'a.txt')).toBe('/sdcard/Download/a.txt');
        expect(remoteTarget('/sdcard/b.txt', 'a.txt')).toBe('/sdcard/b.txt');
    });
});
