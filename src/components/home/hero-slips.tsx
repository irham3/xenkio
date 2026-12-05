'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { ToolIcon } from '@/components/icons/ki';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

// Example files lying around the desk; each one opens the tool that handles it.
const SLIPS = [
    {
        slug: 'pdf-to-word',
        file: 'contract.pdf',
        action: 'Turn it into Word',
        side: -1,
        tilt: -7,
        tape: 'bg-[#8fd0f5]/75',
        depth: -90,
        drift: 34,
        position: 'left-[max(1rem,calc(50%-39rem))] top-[15rem]',
    },
    {
        slug: 'background-remover',
        file: 'portrait.jpg',
        action: 'Cut out the background',
        side: -1,
        tilt: 5,
        tape: 'bg-[#ffb7bd]/75',
        depth: -40,
        drift: 18,
        position: 'left-[max(2rem,calc(50%-35.5rem))] top-[28rem]',
    },
    {
        slug: 'video-compressor',
        file: 'holiday.mp4',
        action: 'Make it smaller',
        side: 1,
        tilt: 6,
        tape: 'bg-[#ffb7bd]/75',
        depth: -60,
        drift: 26,
        position: 'right-[max(1rem,calc(50%-39rem))] top-[16rem]',
    },
    {
        slug: 'instant-visualizer',
        file: 'sales.csv',
        action: 'Chart it',
        side: 1,
        tilt: -5,
        tape: 'bg-[#8fd0f5]/75',
        depth: -120,
        drift: 40,
        position: 'right-[max(2rem,calc(50%-35.5rem))] top-[29rem]',
    },
];
const TOOL_BY_SLUG = new Map(toolsBySlug(SLIPS.map((slip) => slip.slug)).map((tool) => [toolSlug(tool), tool]));

export function HeroSlips() {
    return (
        <ul aria-label="Examples of what you can do with a file" className="hidden xl:block">
            {SLIPS.map((slip, index) => {
                const tool = TOOL_BY_SLUG.get(slip.slug);
                if (!tool) return null;
                return (
                    // Three layers so scroll, pointer and entrance never move the same element.
                    <li key={slip.slug} data-depth={slip.depth} className={`absolute z-20 w-44 ${slip.position}`}>
                        <div data-drift={slip.drift}>
                            <motion.div
                                initial={{ opacity: 0, x: slip.side * 220, rotate: slip.tilt * 4 }}
                                animate={{ opacity: 1, x: 0, rotate: slip.tilt }}
                                whileHover={{
                                    rotate: 0,
                                    y: -10,
                                    scale: 1.04,
                                    transition: { type: 'spring', stiffness: 420, damping: 20 },
                                }}
                                whileTap={{ scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.5 + index * 0.1 }}
                                className="relative drop-shadow-[0_16px_18px_rgb(10_26_42/0.18)]"
                            >
                                <span
                                    aria-hidden="true"
                                    className={`absolute -top-2.5 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-3 ${slip.tape}`}
                                />
                                <Link
                                    href={tool.href}
                                    className="flex flex-col items-start gap-3 bg-surface p-4 [clip-path:polygon(0_0,calc(100%-1.5rem)_0,100%_1.5rem,100%_100%,0_100%)] focus-visible:bg-primary-50"
                                >
                                    <ToolIcon slug={slip.slug} categoryId={tool.categoryId} size={44} />
                                    <span className="flex flex-col gap-0.5">
                                        <span className="font-mono text-xs text-gray-600">{slip.file}</span>
                                        <span className="text-[0.9375rem] font-semibold leading-snug text-ink">
                                            {slip.action}
                                        </span>
                                    </span>
                                </Link>
                            </motion.div>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
