'use client';

import { motion, AnimatePresence } from 'motion/react';
import { CopyButton } from '@/components/shared';

/** The fresh IDs as numbered raffle tickets. */
export function GeneratedList({ uuids }: { uuids: string[] }) {
    return (
        <ol className="space-y-2">
            <AnimatePresence mode="popLayout" initial={false}>
                {uuids.map((uuid, idx) => (
                    <motion.li
                        key={`${uuid}-${idx}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, delay: Math.min(idx, 10) * 0.04 }}
                        className="theme-fixed flex items-center gap-3 border-2 border-[#0a1a2a] bg-[#fffdf6] pl-3 text-[#0a1a2a]"
                    >
                        <span className="border-r-2 border-dashed border-[#0a1a2a] pr-3 font-semibold tabular-nums">
                            {idx + 1}
                        </span>
                        <span className="min-w-0 flex-1 py-3 font-mono text-lg break-all select-all">{uuid}</span>
                        <CopyButton value={uuid} variant="ghost" showText={false} size="icon" className="size-11" />
                    </motion.li>
                ))}
            </AnimatePresence>
        </ol>
    );
}
