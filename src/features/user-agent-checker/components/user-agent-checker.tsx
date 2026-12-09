'use client';

import { useState } from 'react';
import {
    ArrowsClockwise,
    CaretDown,
    CaretUp,
    Check,
    Copy,
    Cpu,
    Desktop,
    DeviceMobile,
    DeviceTablet,
    GearSix,
    Globe,
    Info,
    Robot,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { useUserAgent } from '../hooks/use-user-agent';

interface InfoCardProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    sub?: string;
}

function InfoCard({ icon, label, value, sub }: InfoCardProps) {
    return (
        <div className="bg-surface rounded-xl border border-gray-200 p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                {icon}
                {label}
            </div>
            <div>
                <p className="font-semibold text-ink text-sm leading-snug break-words">{value || '—'}</p>
                {sub && <p className="text-xs text-gray-600 mt-0.5 break-words">{sub}</p>}
            </div>
        </div>
    );
}

export function UserAgentChecker() {
    const { parsed, ua, isCustomMode, detectFromBrowser, parseCustom } = useUserAgent();
    const [copied, setCopied] = useState(false);
    const [showRaw, setShowRaw] = useState(false);

    const handleCopy = async () => {
        if (!ua) return;
        try {
            await navigator.clipboard.writeText(ua);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const handleCustomInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        parseCustom(e.target.value);
    };

    const DeviceTypeIcon = parsed?.isMobile
        ? DeviceMobile
        : parsed?.isTablet
          ? DeviceTablet
          : parsed?.isBot
            ? Robot
            : Desktop;

    const getDeviceTypeColor = (): string => {
        if (!parsed) return 'bg-gray-100 text-gray-600';
        if (parsed.isBot) return 'bg-amber-50 text-amber-700 border-amber-200';
        if (parsed.isMobile) return 'bg-primary-50 text-primary-800 border-primary-200';
        if (parsed.isTablet) return 'bg-primary-50 text-primary-800 border-primary-200';
        return 'bg-gray-50 text-gray-700 border-gray-200';
    };

    return (
        <div className="space-y-6">
            {/* Main Result Card */}
            <div className="panel overflow-hidden">
                <div className="p-6 md:p-8">
                    {parsed ? (
                        <div className="flex flex-col md:flex-row md:flex-wrap md:items-start gap-6">
                            {/* Device + Browser Summary */}
                            <div className="flex items-center gap-4 md:min-w-[200px]">
                                <DeviceTypeIcon
                                    className={cn('w-8 h-8 shrink-0', parsed.isBot ? 'text-amber-600' : 'text-brand')}
                                    weight="bold"
                                />
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <p className="font-semibold text-ink text-lg leading-tight">
                                            {parsed.browser.name}
                                        </p>
                                    </div>
                                    {parsed.browser.version && (
                                        <p className="text-sm text-gray-600">v{parsed.browser.version}</p>
                                    )}
                                    <div
                                        className={cn(
                                            'mt-2 inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border',
                                            getDeviceTypeColor(),
                                        )}
                                    >
                                        {parsed.device.type}
                                    </div>
                                </div>
                            </div>

                            {/* OS + Details */}
                            <div className="flex-1 space-y-3">
                                <div className="flex flex-wrap gap-3">
                                    <div className="flex items-center gap-1.5 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-1.5">
                                        <Desktop
                                            weight="bold"
                                            className="w-4 h-4 text-gray-600"
                                            aria-label="Operating system"
                                        />
                                        <span className="font-medium">{parsed.os.name}</span>
                                        {parsed.os.version && (
                                            <span className="text-gray-600">{parsed.os.version}</span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-1.5">
                                        <GearSix
                                            weight="bold"
                                            className="w-4 h-4 text-gray-600"
                                            aria-label="Rendering engine"
                                        />
                                        <span className="font-medium">{parsed.engine.name}</span>
                                        {parsed.engine.version && (
                                            <span className="text-gray-600">{parsed.engine.version}</span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-1.5">
                                        <Cpu
                                            weight="bold"
                                            className="w-4 h-4 text-gray-600"
                                            aria-label="CPU architecture"
                                        />
                                        <span className="font-medium">{parsed.cpu.architecture}</span>
                                    </div>
                                </div>

                                {parsed.device.model && (
                                    <p className="text-sm text-gray-600">
                                        Model: <span className="text-gray-700 font-medium">{parsed.device.model}</span>
                                    </p>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 shrink-0">
                                <Button
                                    onClick={handleCopy}
                                    className={cn(
                                        'gap-2 transition-colors',
                                        copied
                                            ? 'bg-success-500 hover:bg-affirm text-white'
                                            : 'bg-solid hover:bg-solid-hover text-white',
                                    )}
                                >
                                    {copied ? (
                                        <>
                                            <Check weight="bold" className="w-4 h-4" /> Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy weight="bold" className="w-4 h-4" /> Copy UA
                                        </>
                                    )}
                                </Button>
                                {isCustomMode && (
                                    <Button
                                        onClick={detectFromBrowser}
                                        variant="outline"
                                        className="gap-2 border-gray-200 hover:bg-gray-50"
                                    >
                                        <ArrowsClockwise weight="bold" className="w-3.5 h-3.5" />
                                        Reset
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <EmptyState>
                            {isCustomMode ? 'Paste a user agent string to parse it' : 'Detecting your browser…'}
                        </EmptyState>
                    )}
                </div>

                {/* Raw UA Toggle */}
                <div className="border-t border-gray-100">
                    <button
                        type="button"
                        aria-expanded={showRaw}
                        onClick={() => setShowRaw((v) => !v)}
                        className="w-full flex items-center justify-between px-6 py-3 text-xs font-medium text-gray-600 hover:text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                        <span className="flex items-center gap-1.5">
                            <Info weight="bold" className="w-3.5 h-3.5" />
                            Raw user agent string
                        </span>
                        {showRaw ? (
                            <CaretUp weight="bold" className="w-3.5 h-3.5" />
                        ) : (
                            <CaretDown weight="bold" className="w-3.5 h-3.5" />
                        )}
                    </button>
                    {showRaw && (
                        <div className="px-6 pb-5">
                            <p className="font-mono text-xs text-gray-600 bg-gray-50 rounded-lg p-3 break-all leading-relaxed border border-gray-100 select-all">
                                {ua || '—'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Detail Cards */}
            {parsed && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <InfoCard
                        icon={<Globe weight="bold" className="w-3.5 h-3.5 text-brand" />}
                        label="Browser"
                        value={`${parsed.browser.name}${parsed.browser.majorVersion ? ` ${parsed.browser.majorVersion}` : ''}`}
                        sub={parsed.browser.version ? `Full version: ${parsed.browser.version}` : undefined}
                    />
                    <InfoCard
                        icon={<Desktop weight="bold" className="w-3.5 h-3.5 text-brand" />}
                        label="Operating system"
                        value={parsed.os.name}
                        sub={parsed.os.version ? `Version: ${parsed.os.version}` : undefined}
                    />
                    <InfoCard
                        icon={<DeviceMobile weight="bold" className="w-3.5 h-3.5 text-brand" />}
                        label="Device type"
                        value={parsed.device.type}
                        sub={parsed.device.model || parsed.device.brand || undefined}
                    />
                    <InfoCard
                        icon={<GearSix weight="bold" className="w-3.5 h-3.5 text-brand" />}
                        label="Rendering engine"
                        value={parsed.engine.name}
                        sub={parsed.engine.version ? `Version: ${parsed.engine.version}` : undefined}
                    />
                    <InfoCard
                        icon={<Cpu weight="bold" className="w-3.5 h-3.5 text-brand" />}
                        label="CPU architecture"
                        value={parsed.cpu.architecture}
                    />
                    <InfoCard
                        icon={<Robot weight="bold" className="w-3.5 h-3.5 text-brand" />}
                        label="Bot / crawler"
                        value={parsed.isBot ? 'Detected' : 'No'}
                    />
                </div>
            )}

            {parsed && parsed.notes.length > 0 && (
                <ul className="space-y-1 text-xs text-gray-600">
                    {parsed.notes.map((note) => (
                        <li key={note} className="flex items-start gap-1.5">
                            <Info weight="bold" className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                            {note}
                        </li>
                    ))}
                </ul>
            )}

            {/* Custom UA Input */}
            <div className="panel overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-sm font-semibold text-ink">Test any user agent string</h2>
                </div>
                <div className="p-6 space-y-3">
                    <textarea
                        aria-label="User agent string"
                        value={ua}
                        onChange={handleCustomInput}
                        rows={3}
                        placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36…"
                        className="field w-full resize-none font-mono text-xs text-gray-700"
                    />
                    <div className="flex gap-2">
                        <Button
                            onClick={detectFromBrowser}
                            variant="outline"
                            className="gap-2 border-gray-200 hover:bg-gray-50"
                        >
                            <ArrowsClockwise weight="bold" className="w-3.5 h-3.5" />
                            Use my browser
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
