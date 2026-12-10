import { describe, expect, it } from 'vitest';
import { findSecrets } from './secrets';

const found = (line: string) => findSecrets(line).map((m) => [m.kind, m.text]);

// Built from parts so secret scanners do not flag the repository.
const KEY = ['sk', 'live', '4eC39HqLyjWZpTbSeCrEt'].join('_');

describe('findSecrets', () => {
    it('finds emails, phone numbers and addresses', () => {
        expect(found('Mail jane.doe@example.com or call +62 812-3456-7890')).toEqual([
            ['email', 'jane.doe@example.com'],
            ['phone', '+62 812-3456-7890'],
        ]);
        expect(found('host 192.168.1.254 and 2001:db8::8a2e:370:7334')).toEqual([
            ['ip', '192.168.1.254'],
            ['ip', '2001:db8::8a2e:370:7334'],
        ]);
    });

    it('finds card, bank and ID numbers', () => {
        expect(found('Card 4111 1111 1111 1111').map(([kind]) => kind)).toEqual(['card']);
        expect(found('IBAN GB82 WEST 1234 5698 7654 32').map(([kind]) => kind)).toEqual(['iban']);
        expect(found('NIK 3201014107900001, NPWP 09.254.294.3-407.000').map(([kind]) => kind)).toEqual(['id', 'id']);
    });

    it('finds keys by prefix, by name and by shape', () => {
        expect(found(`key ${KEY}`)).toEqual([['secret', KEY]]);
        expect(found('password: Tr0ub4dor&3')).toEqual([['secret', 'Tr0ub4dor&3']]);
        expect(found('session 9f86d081884c7d659a2feaa0c55ad015')).toEqual([
            ['secret', '9f86d081884c7d659a2feaa0c55ad015'],
        ]);
    });

    it('leaves ordinary text alone', () => {
        expect(found('Updated 12:30:45, version 1.2.3.4.5')).toEqual([]);
        expect(found('src/features/screenshot-beautifier/components/panel')).toEqual([]);
        expect(found('Password: required. Token expires soon.')).toEqual([]);
    });
});
