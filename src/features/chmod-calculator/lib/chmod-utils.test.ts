import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import {
    octalToPermissions,
    parsePermissionInput,
    permissionsToOctal,
    permissionsToSymbolic,
    permissionsToSymbolicMode,
} from './chmod-utils';

describe('chmod-calculator', () => {
    it('behaves as specified', () => {
        // Every one of the 4096 modes survives octal -> symbolic -> octal.
        for (let mode = 0; mode <= 0o7777; mode++) {
            const octal = mode.toString(8).padStart(mode > 0o777 ? 4 : 3, '0');
            const permissions = octalToPermissions(octal);
            assert.ok(permissions, octal);
            assert.equal(permissionsToOctal(permissions), octal);
            const parsed = parsePermissionInput(permissionsToSymbolic(permissions));
            assert.deepEqual(parsed, permissions, octal);
        }

        const special = parsePermissionInput('drwsr-Sr-T.');
        assert.ok(special);
        assert.equal(permissionsToOctal(special), '7744');
        assert.equal(permissionsToSymbolicMode(special), 'u=rwxs,g=rs,o=rt');
        assert.equal(parsePermissionInput(' 0755 ')?.owner.execute, true);
        for (const bad of ['', '8', '789', '17777', 'rwx', 'rwxr-xr-q', 'rwtr-xr-x']) {
            assert.equal(parsePermissionInput(bad), null, bad);
        }
    });
});
