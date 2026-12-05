import { describe, expect, it } from 'vitest';
import { generateWifiString } from './wifi-qr-utils';

describe('generateWifiString', () => {
    it('escapes the reserved characters in ssid and password', () => {
        expect(generateWifiString({ ssid: 'a;b,c:"d\\', password: 'p;w', encryption: 'WPA', hidden: false })).toBe(
            String.raw`WIFI:T:WPA;S:a\;b\,c\:\"d\\;P:p\;w;;`,
        );
    });

    it('omits the password for open networks and marks hidden ones', () => {
        expect(generateWifiString({ ssid: 'Cafe', password: 'ignored', encryption: 'nopass', hidden: true })).toBe(
            'WIFI:T:nopass;S:Cafe;H:true;;',
        );
    });
});
