import type { ChmodPermissions, ChmodResult, PermissionBit } from '../types';

export function permissionsToOctal(permissions: ChmodPermissions): string {
    const specialBits = (permissions.setuid ? 4 : 0) + (permissions.setgid ? 2 : 0) + (permissions.sticky ? 1 : 0);

    const ownerBits =
        (permissions.owner.read ? 4 : 0) + (permissions.owner.write ? 2 : 0) + (permissions.owner.execute ? 1 : 0);

    const groupBits =
        (permissions.group.read ? 4 : 0) + (permissions.group.write ? 2 : 0) + (permissions.group.execute ? 1 : 0);

    const othersBits =
        (permissions.others.read ? 4 : 0) + (permissions.others.write ? 2 : 0) + (permissions.others.execute ? 1 : 0);

    if (specialBits > 0) {
        return `${specialBits}${ownerBits}${groupBits}${othersBits}`;
    }
    return `${ownerBits}${groupBits}${othersBits}`;
}

function bitToSymbolic(
    bit: PermissionBit,
    entity: 'owner' | 'group' | 'others',
    permissions: ChmodPermissions,
): string {
    const r = bit.read ? 'r' : '-';
    const w = bit.write ? 'w' : '-';

    let x: string;
    if (entity === 'owner') {
        if (permissions.setuid) {
            x = bit.execute ? 's' : 'S';
        } else {
            x = bit.execute ? 'x' : '-';
        }
    } else if (entity === 'group') {
        if (permissions.setgid) {
            x = bit.execute ? 's' : 'S';
        } else {
            x = bit.execute ? 'x' : '-';
        }
    } else {
        if (permissions.sticky) {
            x = bit.execute ? 't' : 'T';
        } else {
            x = bit.execute ? 'x' : '-';
        }
    }

    return `${r}${w}${x}`;
}

export function permissionsToSymbolic(permissions: ChmodPermissions): string {
    const owner = bitToSymbolic(permissions.owner, 'owner', permissions);
    const group = bitToSymbolic(permissions.group, 'group', permissions);
    const others = bitToSymbolic(permissions.others, 'others', permissions);
    return `${owner}${group}${others}`;
}

export function calculateResult(permissions: ChmodPermissions): ChmodResult {
    const octal = permissionsToOctal(permissions);
    const symbolic = permissionsToSymbolic(permissions);
    const numeric = parseInt(octal, 8);

    const descriptions: string[] = [];
    if (permissions.owner.read) descriptions.push('owner can read');
    if (permissions.owner.write) descriptions.push('owner can write');
    if (permissions.owner.execute) descriptions.push('owner can execute');
    if (permissions.group.read) descriptions.push('group can read');
    if (permissions.group.write) descriptions.push('group can write');
    if (permissions.group.execute) descriptions.push('group can execute');
    if (permissions.others.read) descriptions.push('others can read');
    if (permissions.others.write) descriptions.push('others can write');
    if (permissions.others.execute) descriptions.push('others can execute');
    if (permissions.setuid) descriptions.push('setuid bit');
    if (permissions.setgid) descriptions.push('setgid bit');
    if (permissions.sticky) descriptions.push('sticky bit');

    const description = descriptions.length > 0 ? descriptions.join(', ') : 'no permissions';

    return { octal, symbolic, numeric, description };
}

export function octalToPermissions(octalStr: string): ChmodPermissions | null {
    const match = /^0*([0-7]{1,4})$/.exec(octalStr);

    if (!match) return null;

    const [special, owner, group, others] = match[1].padStart(4, '0').split('').map(Number);

    return {
        setuid: (special & 4) !== 0,
        setgid: (special & 2) !== 0,
        sticky: (special & 1) !== 0,
        owner: {
            read: (owner & 4) !== 0,
            write: (owner & 2) !== 0,
            execute: (owner & 1) !== 0,
        },
        group: {
            read: (group & 4) !== 0,
            write: (group & 2) !== 0,
            execute: (group & 1) !== 0,
        },
        others: {
            read: (others & 4) !== 0,
            write: (others & 2) !== 0,
            execute: (others & 1) !== 0,
        },
    };
}

/** Accepts `rwxr-xr-x`, optionally as printed by `ls -l` (leading file type, trailing `.`, `+` or `@`). */
export function symbolicToPermissions(input: string): ChmodPermissions | null {
    const match = /^[-dlbcps]?([r-][w-][xsS-])([r-][w-][xsS-])([r-][w-][xtT-])[.+@]?$/.exec(input);
    if (!match) return null;

    const [, owner, group, others] = match;
    const toBit = (triplet: string): PermissionBit => ({
        read: triplet[0] === 'r',
        write: triplet[1] === 'w',
        execute: 'xst'.includes(triplet[2]),
    });

    return {
        setuid: /s/i.test(owner[2]),
        setgid: /s/i.test(group[2]),
        sticky: /t/i.test(others[2]),
        owner: toBit(owner),
        group: toBit(group),
        others: toBit(others),
    };
}

export function parsePermissionInput(input: string): ChmodPermissions | null {
    const value = input.trim();
    return octalToPermissions(value) ?? symbolicToPermissions(value);
}

/** The `chmod` symbolic mode that sets exactly these permissions, e.g. `u=rwx,g=rx,o=rx`. */
export function permissionsToSymbolicMode(permissions: ChmodPermissions): string {
    const clause = (who: string, bit: PermissionBit, special: string) =>
        `${who}=${bit.read ? 'r' : ''}${bit.write ? 'w' : ''}${bit.execute ? 'x' : ''}${special}`;

    return [
        clause('u', permissions.owner, permissions.setuid ? 's' : ''),
        clause('g', permissions.group, permissions.setgid ? 's' : ''),
        clause('o', permissions.others, permissions.sticky ? 't' : ''),
    ].join(',');
}

export const COMMON_PRESETS: { label: string; octal: string; description: string }[] = [
    { label: '644', octal: '644', description: 'Standard file: owner read/write, others read-only' },
    { label: '755', octal: '755', description: 'Executable or directory: owner full, others read and execute' },
    { label: '600', octal: '600', description: 'Private file: owner read/write only' },
    { label: '700', octal: '700', description: 'Private executable: owner only' },
    { label: '777', octal: '777', description: 'Full permissions for everyone (use with caution)' },
    { label: '664', octal: '664', description: 'Group writable: owner and group read/write, others read' },
    { label: '775', octal: '775', description: 'Group directory: owner and group full, others read and execute' },
    { label: '444', octal: '444', description: 'Read-only for all' },
    { label: '400', octal: '400', description: 'Read-only for owner' },
    { label: '000', octal: '000', description: 'No permissions' },
];
