'use client';

import { useState, useMemo, useCallback } from 'react';
import { useFlash } from '@/hooks/use-flash';
import { useTimestampConverter } from '../hooks/use-timestamp-converter';
import { listTimeZones } from '../constants';
import { parseDateString, parseTimestamp, toDateTimeLocal } from '../lib/timestamp-utils';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import type { TabMode } from '../types';
import { LiveTimestamp, TabSwitcher } from './header-sections';
import { DateInputs, TimestampInputs } from './input-sections';
import { DateResult, TimestampResult } from './result-sections';

export function TimestampConverter() {
    const { options, result, liveTimestamp, localZone, timezone, updateOption, setToNow, setTimestamp, toggleUnit } =
        useTimestampConverter();

    const [activeTab, setActiveTab] = useState<TabMode>('timestamp-to-date');
    const [copiedField, flashCopied] = useFlash<string>();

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

    const handleCopy = useCallback(
        async (text: string, field: string) => {
            try {
                await navigator.clipboard.writeText(text);
                flashCopied(field);
            } catch {
                toast.error('Failed to copy');
            }
        },
        [flashCopied],
    );

    const handleSetNowDate = useCallback(() => {
        setDateInput(toDateTimeLocal(new Date()));
    }, []);

    const timeZones = useMemo(() => listTimeZones(localZone), [localZone]);
    const detectedUnit = parseTimestamp(options.timestamp)?.unit;

    return (
        <div className="w-full">
            {/* Live Timestamp Display */}
            <LiveTimestamp liveTimestamp={liveTimestamp} copiedField={copiedField} onCopy={handleCopy} />

            {/* Tab Switcher */}
            <TabSwitcher activeTab={activeTab} onChange={setActiveTab} />

            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Inputs */}
                    <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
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
                                    <TimestampInputs
                                        options={options}
                                        localZone={localZone}
                                        timezone={timezone}
                                        updateOption={updateOption}
                                        setToNow={setToNow}
                                        setTimestamp={setTimestamp}
                                        toggleUnit={toggleUnit}
                                        detectedUnit={detectedUnit}
                                        timeZones={timeZones}
                                    />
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
                                    <DateInputs
                                        dateInput={dateInput}
                                        onChange={setDateInput}
                                        onSetNow={handleSetNowDate}
                                    />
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
                                    <TimestampResult
                                        result={result}
                                        timezone={timezone}
                                        copiedField={copiedField}
                                        onCopy={handleCopy}
                                    />
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="date-result"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="h-full"
                                >
                                    <DateResult dateResult={dateResult} copiedField={copiedField} onCopy={handleCopy} />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
}
