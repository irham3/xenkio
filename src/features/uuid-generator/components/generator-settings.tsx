'use client';

import { Cpu, Hash, Info, Sliders, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import { isNameBased, NAMESPACES } from '../lib/uuid-utils';
import { type UUIDConfig } from '../types';
import { CopyButton } from '@/components/shared';

interface GeneratorSettingsProps {
    config: UUIDConfig;
    updateConfig: (updates: Partial<UUIDConfig>) => void;
    onGenerate: () => void;
    uuids: string[];
}

export function GeneratorSettings({ config, updateConfig, onGenerate, uuids }: GeneratorSettingsProps) {
    const handleCopyAll = () => {
        return uuids.join('\n');
    };

    return (
        <div className="panel p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-6 border-b border-gray-100 gap-4">
                <h3 className="text-xl font-semibold text-ink flex items-center gap-2">
                    <Sliders className="h-5 w-5 text-primary-700" weight="duotone" />
                    Generator settings
                </h3>
                <div className="flex items-center gap-3">
                    {uuids.length > 1 && (
                        <CopyButton
                            value={handleCopyAll()}
                            label="Copy all"
                            className="rounded-xl h-11 border border-gray-200 hover:bg-gray-50 flex-1 sm:flex-none transition-colors font-medium text-gray-700 hover:text-primary-600"
                        />
                    )}
                    <Button
                        onClick={onGenerate}
                        className="rounded-full px-8 h-11 bg-solid text-white hover:bg-solid-hover transition-colors group font-semibold flex-1 sm:flex-none cursor-pointer"
                    >
                        <ArrowsClockwise
                            className={cn('mr-2 h-4 w-4', 'group-active:rotate-180 transition-transform duration-500')}
                            weight="duotone"
                        />
                        Generate
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                    <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 tracking-tight">
                            <Cpu className="h-4 w-4 text-primary-400" weight="duotone" />
                            UUID version
                        </label>
                        <div className="grid grid-cols-3 gap-2 bg-gray-50 p-1.5 rounded-xl border border-gray-100">
                            {(['v1', 'v3', 'v4', 'v5', 'v6', 'v7'] as const).map((v) => (
                                <button
                                    key={v}
                                    onClick={() => updateConfig({ version: v })}
                                    className={cn(
                                        'py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer',
                                        config.version === v
                                            ? 'bg-solid text-white'
                                            : 'text-gray-600 hover:text-ink hover:bg-gray-100/50',
                                    )}
                                >
                                    {v.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center px-1">
                            <label className="text-sm font-semibold text-gray-700 tracking-tight">Quantity</label>
                            <span className="text-xs font-semibold text-primary-600 bg-primary-50 px-3 py-1 rounded-full">
                                {isNameBased(config.version) ? 1 : config.count}
                            </span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="50"
                            step="1"
                            aria-label="Quantity"
                            disabled={isNameBased(config.version)}
                            value={config.count}
                            onChange={(e) => updateConfig({ count: parseInt(e.target.value) })}
                            className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-primary-600 disabled:opacity-40 disabled:cursor-not-allowed"
                        />
                        {isNameBased(config.version) && (
                            <p className="text-xs text-gray-600">
                                The same name and namespace always give the same UUID
                            </p>
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="space-y-4">
                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 tracking-tight">
                            <Hash className="h-4 w-4 text-primary-400" />
                            Format options
                        </label>

                        <div className="space-y-3">
                            <button
                                onClick={() => updateConfig({ uppercase: !config.uppercase })}
                                className={cn(
                                    'flex items-center justify-between w-full p-4 rounded-xl border-2 transition-colors text-left group cursor-pointer',
                                    config.uppercase
                                        ? 'border-primary-500 bg-primary-50/30 text-primary-900'
                                        : 'border-gray-50 bg-gray-50/50 text-gray-600 hover:border-gray-200',
                                )}
                            >
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold">Uppercase</span>
                                    <span className="text-xs font-semibold text-gray-600">ABC-123</span>
                                </div>
                                <div
                                    className={cn(
                                        'w-10 h-6 flex items-center rounded-full p-1 transition-colors',
                                        config.uppercase ? 'bg-primary-500' : 'bg-gray-200',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'bg-surface w-4 h-4 rounded-full shadow-sm transform transition-transform',
                                            config.uppercase ? 'translate-x-4' : 'translate-x-0',
                                        )}
                                    />
                                </div>
                            </button>

                            <button
                                onClick={() => updateConfig({ hyphens: !config.hyphens })}
                                className={cn(
                                    'flex items-center justify-between w-full p-4 rounded-xl border-2 transition-colors text-left group cursor-pointer',
                                    config.hyphens
                                        ? 'border-primary-500 bg-primary-50/30 text-primary-900'
                                        : 'border-gray-50 bg-gray-50/50 text-gray-600 hover:border-gray-200',
                                )}
                            >
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold">Hyphens</span>
                                </div>
                                <div
                                    className={cn(
                                        'w-10 h-6 flex items-center rounded-full p-1 transition-colors',
                                        config.hyphens ? 'bg-primary-500' : 'bg-gray-200',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'bg-surface w-4 h-4 rounded-full shadow-sm transform transition-transform',
                                            config.hyphens ? 'translate-x-4' : 'translate-x-0',
                                        )}
                                    />
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {isNameBased(config.version) && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-10 border-t border-gray-200 pt-6 space-y-5"
                >
                    <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                        <Info className="h-4 w-4 text-primary-700" weight="duotone" />
                        Namespace source for {config.version.toUpperCase()}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-600 px-1">Namespace</label>
                            <select
                                value={config.namespace}
                                onChange={(e) => updateConfig({ namespace: e.target.value })}
                                className="field w-full h-12 px-4 text-sm font-semibold font-mono"
                            >
                                <option value={NAMESPACES.DNS}>DNS (default)</option>
                                <option value={NAMESPACES.URL}>URL</option>
                                <option value={NAMESPACES.OID}>OID</option>
                                <option value={NAMESPACES.X500}>X.500</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-600 px-1">Source name</label>
                            <input
                                type="text"
                                value={config.name}
                                onChange={(e) => updateConfig({ name: e.target.value })}
                                placeholder="e.g. xenkio.com"
                                className="field w-full h-12 px-4 text-sm font-semibold font-mono"
                            />
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
}
