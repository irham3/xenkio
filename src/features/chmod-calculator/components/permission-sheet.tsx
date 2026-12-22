import type { ChmodPermissions, PermissionEntity, PermissionType } from '../types';

const ENTITIES: { id: PermissionEntity; label: string; who: string }[] = [
    { id: 'owner', label: 'Owner', who: 'user (u)' },
    { id: 'group', label: 'Group', who: 'group (g)' },
    { id: 'others', label: 'Others', who: 'world (o)' },
];

const TYPES: { id: PermissionType; letter: string; label: string; points: number }[] = [
    { id: 'read', letter: 'r', label: 'Read', points: 4 },
    { id: 'write', letter: 'w', label: 'Write', points: 2 },
    { id: 'execute', letter: 'x', label: 'Execute', points: 1 },
];

interface PermissionSheetProps {
    permissions: ChmodPermissions;
    onToggle: (entity: PermissionEntity, type: PermissionType) => void;
}

/** Who may do what: three rows by three columns of stamps, and each row's sum at its end. */
export function PermissionSheet({ permissions, onToggle }: PermissionSheetProps) {
    return (
        <table className="w-full max-w-xl border-separate border-spacing-1.5 text-ink sm:border-spacing-2">
            <thead>
                <tr>
                    <td />
                    {TYPES.map((type) => (
                        <th key={type.id} scope="col" className="font-medium">
                            {type.label}
                            <span className="block font-mono font-normal text-gray-600">{type.points}</span>
                        </th>
                    ))}
                    <th scope="col" className="font-medium">
                        Sum
                    </th>
                </tr>
            </thead>
            <tbody>
                {ENTITIES.map((entity) => {
                    const bits = permissions[entity.id];
                    return (
                        <tr key={entity.id}>
                            <th scope="row" className="pr-1 text-left font-semibold">
                                {entity.label}
                                <span className="block font-normal whitespace-nowrap text-gray-600">{entity.who}</span>
                            </th>
                            {TYPES.map((type) => (
                                <td key={type.id} className="w-1/5">
                                    <button
                                        type="button"
                                        aria-pressed={bits[type.id]}
                                        aria-label={`${entity.label} ${type.id}`}
                                        onClick={() => onToggle(entity.id, type.id)}
                                        className={`theme-fixed flex h-16 w-full cursor-pointer items-center justify-center border-2 font-mono text-2xl font-semibold text-[#0a1a2a] ${
                                            bits[type.id]
                                                ? '-rotate-2 border-[#0a1a2a] bg-[#ffe08a] shadow-[3px_3px_0_#0a1a2a]'
                                                : 'border-[#8a8472] bg-[#fffdf6]'
                                        }`}
                                    >
                                        {bits[type.id] ? type.letter : '-'}
                                    </button>
                                </td>
                            ))}
                            <td className="text-center font-mono text-3xl font-semibold">
                                {TYPES.reduce((sum, type) => sum + (bits[type.id] ? type.points : 0), 0)}
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
