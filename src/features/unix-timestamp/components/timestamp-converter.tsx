'use client';

import { useState, useMemo, useCallback } from 'react';
import { useTimestampConverter } from '../hooks/use-timestamp-converter';
import { listTimeZones, QUICK_TIMESTAMPS } from '../constants';
import { formatTimestampDisplay, parseDateString, parseTimestamp, toDateTimeLocal } from '../lib/timestamp-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Copy,
    Check,
    CaretDown,
    Clock,
    Calendar,
    ArrowsLeftRight,
    ArrowsClockwise,
    Globe,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

type TabMode = 'timestamp-to-date' | 'date-to-timestamp';

interface CopyButtonProps {
    text: string;
    field: string;
    copiedField: string | null;
    onCopy: (text: string, field: string) => void;
}

function CopyButton({ text, field, copiedField, onCopy }: CopyButtonProps) {
    return (
        <button
            onClick={() => onCopy(text, field)}
            className={cn(
                'flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-washi-deep',
                copiedField === field ? 'text-success-600 bg-success-50' : 'text-gray-400 hover:text-gray-600',
            )}
            title="Copy"
            aria-label="Copy"
        >
            {copiedField === field ? (
                <Check className="w-3.5 h-3.5" weight="duotone" />
            ) : (
                <Copy className="w-3.5 h-3.5" weight="duotone" />
            )}
        </button>
    );
}

export function TimestampConverter() {
    const { options, result, liveTimestamp, localZone, timezone, updateOption, setToNow, setTimestamp, toggleUnit } =
        useTimestampConverter();

    const [activeTab, setActiveTab] = useState<TabMode>('timestamp-to-date');
    const [copiedField, setCopiedField] = useState<string | null>(null);

    // Date to timestamp state
    const [dateInput, setDateInput] = useState('');

    // Compute date result from input (using useMemo instead of useEffect + setState)
    const dateResult = useMemo(() => {
        if (!dateInput.trim()) {
            return null;
        }

        const parsed = parseDateString(dateInput);
        if (parsed.isValid) {
            return {
                timestamp: Math.floor(parsed.ms / 1000),
                timestampMs: parsed.ms,
                isValid: true,
            };
        } else {
            return {
                timestamp: 0,
                timestampMs: 0,
                isValid: false,
                error: parsed.error,
            };
        }
    }, [dateInput]);

    const handleCopy = useCallback(async (text: string, field: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedField(field);
            setTimeout(() => setCopiedField(null), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    }, []);

    const handleSetNowDate = useCallback(() => {
        setDateInput(toDateTimeLocal(new Date()));
    }, []);

    const timeZones = useMemo(() => listTimeZones(localZone), [localZone]);
    const detectedUnit = parseTimestamp(options.timestamp)?.unit;

    return (
        <div className="w-full">
            {/* Live Timestamp Display */}
            <div className="mb-6 p-4 panel">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-medium mb-0.5">Current Unix timestamp</p>
                        <p className="text-xl font-semibold text-ink font-mono tracking-tight">
                            {liveTimestamp ? formatTimestampDisplay(liveTimestamp) : '...'}
                        </p>
                    </div>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopy(liveTimestamp.toString(), 'live')}
                        className={cn(
                            'h-11 gap-1.5 text-xs font-medium border-gray-200 bg-white',
                            copiedField === 'live' && 'text-success-600 border-success-500 bg-success-50',
                        )}
                    >
                        {copiedField === 'live' ? (
                            <Check className="w-3.5 h-3.5" weight="duotone" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" weight="duotone" />
                        )}
                        {copiedField === 'live' ? 'Copied' : 'Copy'}
                    </Button>
                </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 max-w-md">
                <button
                    onClick={() => setActiveTab('timestamp-to-date')}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'timestamp-to-date' ? 'bg-ink text-white' : 'text-gray-700 hover:bg-white',
                    )}
                >
                    <Clock className="w-4 h-4" weight="duotone" />
                    Timestamp → Date
                </button>
                <button
                    onClick={() => setActiveTab('date-to-timestamp')}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'date-to-timestamp' ? 'bg-ink text-white' : 'text-gray-700 hover:bg-white',
                    )}
                >
                    <Calendar className="w-4 h-4" weight="duotone" />
                    Date → Timestamp
                </button>
            </div>

            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Inputs */}
                    <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
                        <AnimatePresence mode="wait">
                            {activeTab === 'timestamp-to-date' ? (
                                <motion.div
                                    key="timestamp-inputs"
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-5"
                                >
                                    {/* Timestamp Input */}
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <Label htmlFor="timestamp-input" className="text-sm font-semibold text-ink">
                                                Unix timestamp
                                            </Label>
                                            <button
                                                onClick={toggleUnit}
                                                className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
                                            >
                                                <ArrowsLeftRight className="w-3 h-3" weight="duotone" />
                                                {options.unit === 'seconds' ? 'Seconds' : 'Milliseconds'}
                                            </button>
                                        </div>
                                        <div className="relative">
                                            <Input
                                                id="timestamp-input"
                                                type="text"
                                                inputMode="numeric"
                                                value={options.timestamp}
                                                onChange={(e) =>
                                                    updateOption('timestamp', e.target.value.replace(/[^0-9.-]/g, ''))
                                                }
                                                placeholder={
                                                    options.unit === 'seconds' ? '1706620800' : '1706620800000'
                                                }
                                                className="font-mono text-base pr-20 bg-gray-50 focus:bg-white h-12"
                                            />
                                            <Button
                                                size="sm"
                                                onClick={setToNow}
                                                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-11 px-3 text-xs gap-1.5 bg-ink hover:bg-primary-900"
                                            >
                                                Now
                                            </Button>
                                        </div>
                                        {detectedUnit && (
                                            <p className="text-xs text-gray-500">Read as {detectedUnit}</p>
                                        )}
                                    </div>

                                    {/* Quick Timestamps */}
                                    <div className="space-y-2">
                                        <Label className="text-sm font-medium text-gray-700">Quick select</Label>
                                        <div className="flex flex-wrap gap-2">
                                            {QUICK_TIMESTAMPS.map((qt) => (
                                                <button
                                                    key={qt.label}
                                                    onClick={() => setTimestamp(qt.getValue())}
                                                    className="px-3 min-h-11 py-1.5 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-full border border-gray-200 transition"
                                                >
                                                    {qt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Timezone Select */}
                                    <div className="space-y-2 pt-4 border-t border-gray-100">
                                        <Label className="text-sm font-semibold text-ink flex items-center gap-2">
                                            <Globe className="w-4 h-4 text-gray-500" weight="duotone" />
                                            Timezone
                                        </Label>
                                        <div className="relative">
                                            <select
                                                value={timezone}
                                                aria-label="Timezone"
                                                onChange={(e) => updateOption('timezone', e.target.value)}
                                                className="w-full appearance-none bg-white border border-gray-300 text-ink text-sm rounded-[0.875rem] focus:ring-primary-500 focus:border-primary-500 block p-3 pr-10 outline-none transition hover:bg-gray-100 cursor-pointer"
                                            >
                                                {timeZones.map((zone) => (
                                                    <option key={zone} value={zone}>
                                                        {zone === localZone ? `${zone} (local)` : zone}
                                                    </option>
                                                ))}
                                            </select>
                                            <CaretDown
                                                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
                                                weight="duotone"
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="date-inputs"
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-5"
                                >
                                    {/* Date Input */}
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <Label htmlFor="date-input" className="text-sm font-semibold text-ink">
                                                Date & time
                                            </Label>
                                            <button
                                                onClick={handleSetNowDate}
                                                className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
                                            >
                                                <ArrowsClockwise className="w-3 h-3" weight="duotone" />
                                                Set to now
                                            </button>
                                        </div>
                                        <Input
                                            id="date-input"
                                            type="datetime-local"
                                            step="1"
                                            value={
                                                /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(dateInput) ? dateInput : ''
                                            }
                                            onChange={(e) => setDateInput(e.target.value)}
                                            className="bg-gray-50 focus:bg-white h-12 text-base"
                                        />
                                        <p className="text-xs text-gray-500">
                                            Times without a zone are read as local time; a date alone is read as UTC
                                        </p>
                                    </div>

                                    {/* Text Date Input */}
                                    <div className="space-y-2">
                                        <Label htmlFor="text-date-input" className="text-sm font-medium text-gray-700">
                                            Or enter date string
                                        </Label>
                                        <Input
                                            id="text-date-input"
                                            type="text"
                                            value={dateInput}
                                            onChange={(e) => setDateInput(e.target.value)}
                                            placeholder="2026-01-30T14:30:00Z"
                                            className="font-mono text-sm bg-gray-50 focus:bg-white"
                                        />
                                    </div>

                                    {/* Preset Dates */}
                                    <div className="space-y-2 pt-4 border-t border-gray-100">
                                        <Label className="text-sm font-medium text-gray-700">Common dates</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={() => setDateInput('1970-01-01T00:00:00Z')}
                                                className="min-h-11 px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-xl border border-gray-200 transition text-left"
                                            >
                                                <span className="block text-ink">Unix epoch</span>
                                                <span className="text-gray-400">Jan 1, 1970</span>
                                            </button>
                                            <button
                                                onClick={() => setDateInput('2000-01-01T00:00:00Z')}
                                                className="min-h-11 px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-xl border border-gray-200 transition text-left"
                                            >
                                                <span className="block text-ink">Y2K</span>
                                                <span className="text-gray-400">Jan 1, 2000</span>
                                            </button>
                                            <button
                                                onClick={() => setDateInput('2038-01-19T03:14:07Z')}
                                                className="min-h-11 px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-xl border border-gray-200 transition text-left"
                                            >
                                                <span className="block text-ink">Y2K38 problem</span>
                                                <span className="text-gray-400">Jan 19, 2038</span>
                                            </button>
                                            <button
                                                onClick={handleSetNowDate}
                                                className="px-3 py-2 text-xs font-medium bg-primary-50 hover:bg-primary-100 text-primary-600 hover:text-primary-700 rounded-xl border border-primary-200 transition text-left"
                                            >
                                                <span className="block">Current time</span>
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* RIGHT PANEL: Output */}
                    <div className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[400px] border-l border-gray-100">
                        <AnimatePresence mode="wait">
                            {activeTab === 'timestamp-to-date' ? (
                                <motion.div
                                    key="timestamp-result"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="h-full"
                                >
                                    {!result ? (
                                        <EmptyState className="h-full">Converted formats appear here</EmptyState>
                                    ) : !result.isValid ? (
                                        <div className="flex flex-col items-center justify-center h-full text-center">
                                            <h3 className="text-sm font-semibold text-error-600 mb-1">
                                                Invalid timestamp
                                            </h3>
                                            <p className="text-xs text-error-600">{result.error}</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <h3 className="text-sm font-semibold text-ink">Converted date & time</h3>

                                            {/* Main Display */}
                                            <div className="panel p-4">
                                                <div className="text-center mb-4">
                                                    <p className="text-2xl font-semibold text-ink mb-1">
                                                        {result.formatted.date}
                                                    </p>
                                                    <p className="text-lg text-gray-600 font-medium">
                                                        {result.formatted.time}
                                                    </p>
                                                    <p className="text-sm text-primary-600 font-medium mt-2">
                                                        {result.relative}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Format Grid */}
                                            <div className="grid gap-3">
                                                {/* Timestamps */}
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="text-xs text-gray-500 font-semibold">
                                                                Seconds
                                                            </span>
                                                            <CopyButton
                                                                text={result.timestamp.toString()}
                                                                field="seconds"
                                                                copiedField={copiedField}
                                                                onCopy={handleCopy}
                                                            />
                                                        </div>
                                                        <p className="text-sm font-mono text-ink break-all">
                                                            {result.timestamp}
                                                        </p>
                                                    </div>
                                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="text-xs text-gray-500 font-semibold">
                                                                Milliseconds
                                                            </span>
                                                            <CopyButton
                                                                text={result.timestampMs.toString()}
                                                                field="ms"
                                                                copiedField={copiedField}
                                                                onCopy={handleCopy}
                                                            />
                                                        </div>
                                                        <p className="text-sm font-mono text-ink break-all">
                                                            {result.timestampMs}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* ISO 8601 */}
                                                <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-xs text-gray-500 font-semibold">
                                                            ISO 8601
                                                        </span>
                                                        <CopyButton
                                                            text={result.iso}
                                                            field="iso"
                                                            copiedField={copiedField}
                                                            onCopy={handleCopy}
                                                        />
                                                    </div>
                                                    <p className="text-sm font-mono text-ink break-all">{result.iso}</p>
                                                </div>

                                                {/* UTC String */}
                                                <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-xs text-gray-500 font-semibold">
                                                            UTC string
                                                        </span>
                                                        <CopyButton
                                                            text={result.utc}
                                                            field="utc"
                                                            copiedField={copiedField}
                                                            onCopy={handleCopy}
                                                        />
                                                    </div>
                                                    <p className="text-sm font-mono text-ink break-all">{result.utc}</p>
                                                </div>

                                                {/* Full Formatted */}
                                                <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-xs text-gray-500 font-semibold">
                                                            {timezone}
                                                        </span>
                                                        <CopyButton
                                                            text={result.formatted.full}
                                                            field="full"
                                                            copiedField={copiedField}
                                                            onCopy={handleCopy}
                                                        />
                                                    </div>
                                                    <p className="text-sm font-mono text-ink break-all">
                                                        {result.formatted.full}
                                                    </p>
                                                </div>
                                            </div>

                                            {result.error && (
                                                <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                                                    <WarningCircle
                                                        className="inline w-4 h-4 mr-1 align-text-bottom"
                                                        weight="duotone"
                                                    />
                                                    {result.error}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="date-result"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="h-full"
                                >
                                    {!dateResult ? (
                                        <EmptyState className="h-full">The Unix timestamp appears here</EmptyState>
                                    ) : !dateResult.isValid ? (
                                        <div className="flex flex-col items-center justify-center h-full text-center">
                                            <h3 className="text-sm font-semibold text-error-600 mb-1">Invalid date</h3>
                                            <p className="text-xs text-error-600">{dateResult.error}</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <h3 className="text-sm font-semibold text-ink">Unix timestamp</h3>

                                            {/* Main Timestamp Display */}
                                            <div className="panel p-6 text-center">
                                                <p className="text-3xl font-semibold text-ink font-mono tracking-tight mb-3">
                                                    {formatTimestampDisplay(dateResult.timestamp)}
                                                </p>
                                                <p className="text-sm text-gray-500 mb-4">
                                                    Seconds since the Unix epoch
                                                </p>
                                                <Button
                                                    onClick={() =>
                                                        handleCopy(dateResult.timestamp.toString(), 'result-seconds')
                                                    }
                                                    className={cn(
                                                        'gap-2',
                                                        copiedField === 'result-seconds' &&
                                                            'bg-success-600 hover:bg-success-700',
                                                    )}
                                                >
                                                    {copiedField === 'result-seconds' ? (
                                                        <Check className="w-4 h-4" weight="duotone" />
                                                    ) : (
                                                        <Copy className="w-4 h-4" weight="duotone" />
                                                    )}
                                                    {copiedField === 'result-seconds' ? 'Copied' : 'Copy timestamp'}
                                                </Button>
                                            </div>

                                            {/* Both Formats */}
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="p-4 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-xs text-gray-500 font-semibold">
                                                            Seconds
                                                        </span>
                                                        <CopyButton
                                                            text={dateResult.timestamp.toString()}
                                                            field="date-seconds"
                                                            copiedField={copiedField}
                                                            onCopy={handleCopy}
                                                        />
                                                    </div>
                                                    <p className="text-lg font-mono text-ink font-semibold">
                                                        {dateResult.timestamp}
                                                    </p>
                                                </div>
                                                <div className="p-4 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-xs text-gray-500 font-semibold">
                                                            Milliseconds
                                                        </span>
                                                        <CopyButton
                                                            text={dateResult.timestampMs.toString()}
                                                            field="date-ms"
                                                            copiedField={copiedField}
                                                            onCopy={handleCopy}
                                                        />
                                                    </div>
                                                    <p className="text-lg font-mono text-ink font-semibold">
                                                        {dateResult.timestampMs}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
}
