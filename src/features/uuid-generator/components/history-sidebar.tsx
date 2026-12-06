'use client';

import { ClockCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { motion, AnimatePresence } from 'motion/react';
import { type UUIDItem } from '../types';
import { CopyButton, ClearButton, EmptyState } from '@/components/shared';

interface HistorySidebarProps {
    history: UUIDItem[];
    onClear: () => void;
}

export function HistorySidebar({ history, onClear }: HistorySidebarProps) {
    return (
        <div className="lg:col-span-1">
            <div className="panel flex flex-col h-[750px] max-h-[calc(100vh-7rem)] sticky top-24 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-surface">
                    <h3 className="font-semibold text-ink flex items-center gap-2">
                        <ClockCounterClockwise className="h-5 w-5 text-primary-700" weight="duotone" />
                        History
                    </h3>
                    {history.length > 0 && <ClearButton onClick={onClear} size="icon" />}
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-themed bg-gray-50/50">
                    {history.length === 0 ? (
                        <EmptyState className="h-full">History is empty</EmptyState>
                    ) : (
                        <AnimatePresence initial={false}>
                            {history.map((item) => (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, x: 10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="p-5 panel hover:border-primary-100 transition-colors group relative cursor-pointer"
                                >
                                    <div className="flex justify-between items-center mb-3">
                                        <span className="text-xs font-semibold px-2.5 py-1 rounded bg-primary-50 text-primary-700">
                                            {item.version}
                                        </span>
                                        <span className="text-xs text-gray-600 font-semibold">
                                            {new Date(item.timestamp).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                    </div>
                                    <div className="font-mono text-xs text-ink break-all leading-relaxed font-semibold">
                                        {item.value}
                                    </div>
                                    <div className="absolute right-4 bottom-5 p-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
                                        <CopyButton
                                            value={item.value}
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 rounded-lg border border-gray-100 shadow-sm bg-surface"
                                            showText={false}
                                        />
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>
            </div>
        </div>
    );
}
