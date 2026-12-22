'use client';

import { useState, useCallback } from 'react';
import { CopyButton } from '@/components/shared';
import { Receipt, Worksheet } from '@/components/tools/worksheet';
import {
    calculateResult,
    octalToPermissions,
    parsePermissionInput,
    permissionsToSymbolicMode,
    COMMON_PRESETS,
} from '../lib/chmod-utils';
import { PermissionSheet } from './permission-sheet';
import type { ChmodPermissions, PermissionEntity, PermissionType } from '../types';

const DEFAULT_PERMISSIONS: ChmodPermissions = {
    owner: { read: true, write: true, execute: false },
    group: { read: true, write: false, execute: false },
    others: { read: true, write: false, execute: false },
    sticky: false,
    setgid: false,
    setuid: false,
};

const SPECIAL_BITS = [
    { id: 'sticky', label: 'Sticky', description: 'restrict deletion' },
    { id: 'setgid', label: 'SetGID', description: 'inherit group' },
    { id: 'setuid', label: 'SetUID', description: 'run as owner' },
] as const;

export function ChmodCalculator() {
    const [permissions, setPermissions] = useState<ChmodPermissions>(DEFAULT_PERMISSIONS);
    const [octalInput, setOctalInput] = useState('');
    const [octalError, setOctalError] = useState(false);

    const result = calculateResult(permissions);

    // A typed value goes stale as soon as the bits change some other way.
    const clearOctalInput = useCallback(() => {
        setOctalInput('');
        setOctalError(false);
    }, []);

    const togglePermission = useCallback(
        (entity: PermissionEntity, type: PermissionType) => {
            clearOctalInput();
            setPermissions((prev) => ({
                ...prev,
                [entity]: {
                    ...prev[entity],
                    [type]: !prev[entity][type],
                },
            }));
        },
        [clearOctalInput],
    );

    const toggleSpecial = useCallback(
        (bit: 'sticky' | 'setgid' | 'setuid') => {
            clearOctalInput();
            setPermissions((prev) => ({ ...prev, [bit]: !prev[bit] }));
        },
        [clearOctalInput],
    );

    const applyPreset = useCallback(
        (octal: string) => {
            const parsed = octalToPermissions(octal);
            if (parsed) {
                setPermissions(parsed);
                clearOctalInput();
            }
        },
        [clearOctalInput],
    );

    const handleOctalInput = useCallback((value: string) => {
        setOctalInput(value);
        if (value === '') {
            setOctalError(false);
            return;
        }
        const parsed = parsePermissionInput(value);
        if (parsed) {
            setPermissions(parsed);
            setOctalError(false);
        } else {
            setOctalError(true);
        }
    }, []);

    const symbolicCommand = `chmod ${permissionsToSymbolicMode(permissions)} filename`;
    const copyRow = (value: string) => <CopyButton value={value} label={value} variant="ghost" />;

    return (
        <Worksheet
            aside={
                <Receipt
                    label="Octal mode"
                    value={result.octal}
                    rows={[
                        { label: 'Symbolic', value: copyRow(result.symbolic) },
                        { label: 'Decimal value', value: copyRow(String(result.numeric)) },
                    ]}
                >
                    {[`chmod ${result.octal} filename`, symbolicCommand].map((command) => (
                        <div key={command} className="mt-2">
                            <code className="block font-mono break-words">{command}</code>
                            <CopyButton value={command} label="Copy command" />
                        </div>
                    ))}
                    {result.description !== 'no permissions' && (
                        <p className="mt-3 first-letter:uppercase">{result.description}</p>
                    )}
                </Receipt>
            }
        >
            <div className="space-y-6">
                <PermissionSheet permissions={permissions} onToggle={togglePermission} />

                <fieldset>
                    <legend className="font-medium text-ink">Special bits</legend>
                    <div className="flex flex-wrap gap-x-6">
                        {SPECIAL_BITS.map((bit) => (
                            <label key={bit.id} className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                                <input
                                    type="checkbox"
                                    checked={permissions[bit.id]}
                                    onChange={() => toggleSpecial(bit.id)}
                                    className="size-[1.125rem] accent-primary"
                                />
                                <span className="font-semibold">{bit.label}</span>
                                <span className="text-gray-600">{bit.description}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <label htmlFor="chmod-input" className="block font-medium text-ink">
                        Or type the mode
                    </label>
                    <input
                        id="chmod-input"
                        type="text"
                        aria-label="Permissions in octal or symbolic notation"
                        aria-invalid={octalError}
                        spellCheck={false}
                        placeholder="for example rwxr-xr-x"
                        value={octalInput}
                        onChange={(e) => handleOctalInput(e.target.value)}
                        maxLength={12}
                        className="field mt-1 max-w-64 font-mono placeholder:text-gray-600"
                    />
                    {octalError && (
                        <p role="alert" className="font-medium text-error-600">
                            Use an octal mode such as 755, or nine letters such as rwxr-xr-x
                        </p>
                    )}
                </div>

                <div>
                    <h2 className="font-medium text-ink">Common presets</h2>
                    <ul>
                        {COMMON_PRESETS.map((preset) => (
                            <li key={preset.octal} className="flex flex-wrap items-baseline gap-x-3">
                                <button
                                    type="button"
                                    aria-pressed={result.octal === preset.octal}
                                    onClick={() => applyPreset(preset.octal)}
                                    className={`link-action font-mono ${result.octal === preset.octal ? 'font-bold' : ''}`}
                                >
                                    {preset.label}
                                </button>
                                <span className="text-gray-600">{preset.description}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </Worksheet>
    );
}
