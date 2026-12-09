'use client';

import { useState, useCallback } from 'react';
import { ArrowCounterClockwise, Check, Copy } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    calculateResult,
    octalToPermissions,
    parsePermissionInput,
    permissionsToSymbolicMode,
    COMMON_PRESETS,
} from '../lib/chmod-utils';
import type { ChmodPermissions, PermissionEntity, PermissionType } from '../types';

const DEFAULT_PERMISSIONS: ChmodPermissions = {
    owner: { read: true, write: true, execute: false },
    group: { read: true, write: false, execute: false },
    others: { read: true, write: false, execute: false },
    sticky: false,
    setgid: false,
    setuid: false,
};

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error('Failed to copy');
        }
    }, [text]);

    return (
        <button
            type="button"
            onClick={handleCopy}
            className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary-50',
                copied ? 'text-success-700 bg-success-50' : 'text-gray-400 hover:text-gray-600',
            )}
            title="Copy"
            aria-label={`Copy ${text}`}
        >
            {copied ? <Check weight="bold" className="w-3.5 h-3.5" /> : <Copy weight="bold" className="w-3.5 h-3.5" />}
        </button>
    );
}

interface PermissionRowProps {
    entity: PermissionEntity;
    label: string;
    sublabel: string;
    permissions: ChmodPermissions;
    onToggle: (entity: PermissionEntity, type: PermissionType) => void;
}

function PermissionRow({ entity, label, sublabel, permissions, onToggle }: PermissionRowProps) {
    const bits = permissions[entity];
    const types: PermissionType[] = ['read', 'write', 'execute'];

    return (
        <div className="flex items-center gap-2 py-3 sm:gap-3">
            <div className="w-14 shrink-0 sm:w-20">
                <div className="text-sm font-semibold text-ink">{label}</div>
                <div className="text-xs text-gray-400">{sublabel}</div>
            </div>
            <div className="flex min-w-0 gap-1 flex-1 sm:gap-2">
                {types.map((type) => {
                    const active = bits[type];
                    return (
                        <button
                            key={type}
                            type="button"
                            aria-pressed={active}
                            aria-label={`${label} ${type}`}
                            onClick={() => onToggle(entity, type)}
                            className={cn(
                                'flex-1 min-h-11 min-w-0 rounded-full text-xs font-semibold border transition-colors select-none',
                                active
                                    ? 'bg-solid border-ink text-white'
                                    : 'bg-surface border-gray-300 text-gray-600 hover:bg-washi-deep',
                            )}
                        >
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </button>
                    );
                })}
            </div>
            <div className="w-8 text-center text-sm font-mono font-semibold text-gray-700">
                {(bits.read ? 4 : 0) + (bits.write ? 2 : 0) + (bits.execute ? 1 : 0)}
            </div>
        </div>
    );
}

interface SpecialBitRowProps {
    label: string;
    description: string;
    active: boolean;
    onToggle: () => void;
}

function SpecialBitRow({ label, description, active, onToggle }: SpecialBitRowProps) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onToggle}
            className={cn(
                'flex min-h-11 items-center gap-3 w-full px-3 py-2 rounded-xl border text-left transition-colors',
                active
                    ? 'bg-primary-50 border-primary-300 text-primary-700'
                    : 'bg-surface border-gray-200 text-gray-500 hover:border-gray-300',
            )}
        >
            <div
                className={cn(
                    'w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition',
                    active ? 'bg-primary-500 border-primary-500' : 'border-gray-300',
                )}
            >
                {active && <Check weight="bold" className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
            </div>
            <div>
                <span className="text-xs font-semibold">{label}</span>
                <span className="text-xs text-gray-400 ml-2">{description}</span>
            </div>
        </button>
    );
}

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

    const handleReset = useCallback(() => {
        setPermissions(DEFAULT_PERMISSIONS);
        clearOctalInput();
    }, [clearOctalInput]);

    const symbolicCommand = `chmod ${permissionsToSymbolicMode(permissions)} filename`;

    return (
        <div className="space-y-6">
            {/* Main Calculator Card */}
            <div className="panel overflow-hidden">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-4 sm:px-5 border-b border-gray-100">
                    <h2 className="text-sm font-semibold text-gray-700">Permission bits</h2>
                    <div className="flex items-center gap-2">
                        <Input
                            type="text"
                            aria-label="Permissions in octal or symbolic notation"
                            aria-invalid={octalError}
                            spellCheck={false}
                            placeholder="755 or rwxr-xr-x"
                            value={octalInput}
                            onChange={(e) => handleOctalInput(e.target.value)}
                            maxLength={12}
                            className={cn(
                                'w-44 h-11 text-sm font-mono text-center',
                                octalError && 'border-error-500 focus-visible:ring-error-500',
                            )}
                        />
                        <button
                            type="button"
                            aria-label="Reset"
                            onClick={handleReset}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 hover:text-ink hover:bg-washi-deep transition-colors"
                            title="Reset"
                        >
                            <ArrowCounterClockwise weight="bold" className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Column headers */}
                <div className="flex items-center gap-2 px-3 sm:gap-3 sm:px-5 py-2 bg-gray-50 border-b border-gray-100">
                    <div className="w-14 sm:w-20 text-xs text-gray-400 font-medium">Entity</div>
                    <div className="flex-1 grid grid-cols-3 gap-2 text-xs text-gray-400 font-medium text-center">
                        <span>Read (4)</span>
                        <span>Write (2)</span>
                        <span>Execute (1)</span>
                    </div>
                    <div className="w-8 text-xs text-gray-400 font-medium text-center">Val</div>
                </div>

                {/* Permission rows */}
                <div className="px-3 sm:px-5 divide-y divide-gray-50">
                    <PermissionRow
                        entity="owner"
                        label="Owner"
                        sublabel="user (u)"
                        permissions={permissions}
                        onToggle={togglePermission}
                    />
                    <PermissionRow
                        entity="group"
                        label="Group"
                        sublabel="group (g)"
                        permissions={permissions}
                        onToggle={togglePermission}
                    />
                    <PermissionRow
                        entity="others"
                        label="Others"
                        sublabel="world (o)"
                        permissions={permissions}
                        onToggle={togglePermission}
                    />
                </div>

                {/* Special bits */}
                <div className="px-5 pt-3 pb-4 border-t border-gray-100 space-y-2">
                    <p className="text-xs font-semibold text-gray-400 mb-2">Special bits</p>
                    <div className="grid sm:grid-cols-3 gap-2">
                        <SpecialBitRow
                            label="Sticky"
                            description="restrict deletion"
                            active={permissions.sticky}
                            onToggle={() => toggleSpecial('sticky')}
                        />
                        <SpecialBitRow
                            label="SetGID"
                            description="inherit group"
                            active={permissions.setgid}
                            onToggle={() => toggleSpecial('setgid')}
                        />
                        <SpecialBitRow
                            label="SetUID"
                            description="run as owner"
                            active={permissions.setuid}
                            onToggle={() => toggleSpecial('setuid')}
                        />
                    </div>
                </div>
            </div>

            {/* Results Card */}
            <div className="theme-fixed bg-ink rounded-2xl p-5 text-white">
                <p className="text-xs font-semibold text-gray-400 mb-4">Result</p>
                <div className="grid sm:grid-cols-3 gap-4">
                    {/* Octal */}
                    <div className="rounded-xl bg-white/10 p-4">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-400">Octal</span>
                            <CopyButton text={result.octal} />
                        </div>
                        <div className="text-2xl font-mono font-semibold text-white">{result.octal}</div>
                        <div className="text-xs text-gray-400 mt-1">chmod {result.octal}</div>
                    </div>

                    {/* Symbolic */}
                    <div className="rounded-xl bg-white/10 p-4">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-400">Symbolic</span>
                            <CopyButton text={result.symbolic} />
                        </div>
                        <div className="text-2xl font-mono font-semibold text-white ">{result.symbolic}</div>
                        <div className="text-xs text-gray-400 mt-1">ls -la format</div>
                    </div>

                    {/* Numeric */}
                    <div className="rounded-xl bg-white/10 p-4">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-400">Numeric</span>
                            <CopyButton text={String(result.numeric)} />
                        </div>
                        <div className="text-2xl font-mono font-semibold text-white">{result.numeric}</div>
                        <div className="text-xs text-gray-400 mt-1">decimal value</div>
                    </div>
                </div>

                {/* Command preview */}
                {[`chmod ${result.octal} filename`, symbolicCommand].map((command) => (
                    <div
                        key={command}
                        className="mt-3 rounded-xl bg-white/10 p-3 flex items-center justify-between gap-3"
                    >
                        <code className="min-w-0 break-all text-sm font-mono text-success-600">{command}</code>
                        <CopyButton text={command} />
                    </div>
                ))}

                {/* Description */}
                {result.description !== 'no permissions' && (
                    <p className="text-xs text-gray-400 mt-3 leading-relaxed first-letter:uppercase">
                        {result.description}
                    </p>
                )}
            </div>

            {/* Quick Presets */}
            <div className="panel p-5">
                <p className="text-sm font-semibold text-gray-700 mb-3">Common presets</p>
                <div className="grid sm:grid-cols-2 gap-2">
                    {COMMON_PRESETS.map((preset) => (
                        <Button
                            key={preset.octal}
                            variant="outline"
                            aria-pressed={result.octal === preset.octal}
                            onClick={() => applyPreset(preset.octal)}
                            className={cn(
                                'h-auto min-h-11 whitespace-normal rounded-xl py-2 px-3 justify-start gap-3',
                                result.octal === preset.octal && 'border-primary-400 bg-primary-50 hover:bg-primary-50',
                            )}
                        >
                            <span
                                className={cn(
                                    'font-mono font-semibold text-base w-10 shrink-0',
                                    result.octal === preset.octal ? 'text-primary-600' : 'text-gray-700',
                                )}
                            >
                                {preset.label}
                            </span>
                            <span className="min-w-0 text-xs text-gray-600 text-left leading-tight">
                                {preset.description}
                            </span>
                        </Button>
                    ))}
                </div>
            </div>
        </div>
    );
}
