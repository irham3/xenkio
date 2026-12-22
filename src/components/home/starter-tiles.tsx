import Link from 'next/link';
import type { ReactNode } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { SectionHead } from '@/components/shared/section-head';
import { PaperPage } from '@/components/shared/paper-page';
import { TOOLS } from '@/data/tools';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';
import { cn } from '@/lib/utils';

const SMALL_PAGE = 'h-[9.125rem] w-28 gap-1.5 p-3 [&_b]:text-[0.8125rem] [&_i]:h-[3px]';
const WAVE = Array.from({ length: 44 }, (_, index) =>
    Math.round(14 + Math.abs(Math.sin(index * 0.55) * Math.cos(index * 0.21)) * 78),
);
const SWATCHES = ['#8fcff2', '#ffe08a', '#b83a2b', '#0b7468', '#0f4c74'];

interface Tile {
    slug: string;
    text: string;
    /** Where it sits in the 12-column grid. */
    area: string;
    background: string;
    picture: ReactNode;
}

const TILES: Tile[] = [
    {
        slug: 'background-remover',
        text: 'Cut out the subject of a photo',
        area: 'col-span-2 row-span-2 lg:col-span-5',
        background: 'bg-[#ffe08a]',
        picture: (
            <picture>
                <img
                    src="/samples/astronaut.webp"
                    alt="An astronaut cut out of a photo, on yellow paper"
                    width={655}
                    height={660}
                    loading="lazy"
                    className="absolute inset-0 size-full translate-y-[13%] scale-125 object-contain transition-transform duration-500 group-hover:scale-135 group-hover:-rotate-3"
                />
            </picture>
        ),
    },
    {
        slug: 'merge-pdf',
        text: 'Combine files and set the order',
        area: 'lg:col-span-4',
        background: 'bg-[#cfe6f4]',
        picture: (
            <span className="absolute inset-x-0 top-6 flex justify-center max-sm:origin-top max-sm:scale-60">
                {[
                    ['Contract', '#0f4c74', '-rotate-[17deg] group-hover:-rotate-6'],
                    ['Site photos', '#45701a', '-rotate-1'],
                    ['Invoice 1042', '#b83a2b', 'rotate-[15deg] group-hover:rotate-6'],
                ].map(([title, color, turn]) => (
                    <PaperPage
                        key={title}
                        title={title}
                        color={color}
                        className={cn(
                            SMALL_PAGE,
                            '-mx-7 origin-[50%_120%] transition-transform duration-500 ease-out',
                            turn,
                        )}
                    />
                ))}
            </span>
        ),
    },
    {
        slug: 'image-compressor',
        text: 'Shrink photos in batches',
        area: 'lg:col-span-3',
        background: 'bg-[#101c28]',
        picture: (
            <>
                <picture>
                    <img
                        src="/samples/earth.webp"
                        alt=""
                        width={655}
                        height={660}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover"
                    />
                </picture>
                {/* Measured with the tool: earth.png to WebP at the default quality. */}
                <span className="absolute bottom-3 left-3 bg-[#fff8e6] sm:bottom-4 sm:left-4 px-3.5 py-2 text-lg leading-tight font-semibold text-[#0a1a2a] sm:text-xl shadow-[0_4px_10px_rgb(10_40_70/0.35)]">
                    25 KB WebP
                    <span className="block text-[0.9375rem] font-normal">was a 508 KB PNG</span>
                </span>
            </>
        ),
    },
    {
        slug: 'json-formatter',
        text: 'Format, check and minify',
        area: 'lg:col-span-3',
        background: 'bg-[#0f2436]',
        picture: (
            <pre
                aria-hidden="true"
                className="px-3 py-4 font-mono text-[0.8125rem] leading-[1.75] sm:px-5 sm:py-5 sm:text-[0.9375rem] text-[#dbe9f5]"
            >
                {'{\n  '}
                <span className="text-[#8fcff2]">&quot;order&quot;</span>
                {': 1042,\n  '}
                <span className="text-[#8fcff2]">&quot;paid&quot;</span>
                {': '}
                <span className="text-[#ffe08a]">true</span>
                {',\n  '}
                <span className="text-[#8fcff2]">&quot;items&quot;</span>
                {': ['}
                <span className="text-[#ffe08a]">&quot;ink&quot;</span>
                {']\n}'}
            </pre>
        ),
    },
    {
        slug: 'password-generator',
        text: 'Made in this browser, never sent',
        area: 'lg:col-span-4',
        background: 'bg-[#f3dfb8]',
        picture: (
            <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
                <span className="-rotate-2 bg-[#fffdf6] px-3 py-3 font-mono text-sm font-medium sm:px-5 sm:py-4 sm:text-lg text-[#0a1a2a] shadow-[0_6px_14px_rgb(90_60_0/0.25)] transition-transform duration-300 group-hover:rotate-0">
                    k7#Wm2qV&amp;xR9tPz4
                </span>
            </span>
        ),
    },
    {
        slug: 'speech-to-text',
        text: 'Recordings to TXT or SRT',
        area: 'col-span-2 lg:col-span-5',
        background: 'bg-[#dcebcf]',
        picture: (
            <span aria-hidden="true" className="absolute inset-0 flex flex-col gap-3 px-6 pt-5 pb-4 text-[#0a1a2a]">
                <span className="flex min-h-0 flex-1 items-center gap-1">
                    {WAVE.map((height, index) => (
                        <i key={index} className="flex-1 bg-[#45701a]" style={{ height: `${height}%` }} />
                    ))}
                </span>
                <span className="text-lg font-medium">&quot;Let&apos;s move the launch to Thursday&quot;</span>
            </span>
        ),
    },
    {
        slug: 'color-picker',
        text: 'HEX, RGB, HSL and OKLCH',
        area: 'lg:col-span-3',
        background: 'bg-white',
        picture: (
            <span className="absolute -inset-y-3 inset-x-0 grid grid-cols-5">
                {SWATCHES.map((color) => (
                    <i
                        key={color}
                        style={{ background: color }}
                        className="transition-transform duration-300 even:group-hover:translate-y-2 odd:group-hover:-translate-y-2"
                    />
                ))}
            </span>
        ),
    },
    {
        slug: 'pdf-compressor',
        text: 'Smaller file, same pages',
        area: 'lg:col-span-4',
        background: 'bg-[#f6d5cf]',
        picture: (
            <span className="absolute inset-0 flex items-end justify-center gap-8 pb-5 max-sm:origin-bottom max-sm:scale-75">
                <PaperPage title="Report" color="#b83a2b" className={SMALL_PAGE} />
                <span className="h-20 w-[3.85rem]">
                    <PaperPage title="Report" color="#b83a2b" className={cn(SMALL_PAGE, 'origin-top-left scale-55')} />
                </span>
            </span>
        ),
    },
];
const TOOL_BY_SLUG = new Map(toolsBySlug(TILES.map((tile) => tile.slug)).map((tool) => [toolSlug(tool), tool]));

/** Eight tools shown by what they do, each with its own picture. Hand-picked, not measured. */
export function StarterTiles() {
    return (
        <section aria-labelledby="start" className="mx-auto w-full max-w-[74rem] px-4 pt-4 sm:px-8 sm:pt-6">
            <SectionHead id="start" title="Start with one of these">
                <Link href="/tools" className="link-action">
                    All {TOOLS.length} tools
                </Link>
            </SectionHead>
            <ScrollReveal>
                <ul className="mt-6 grid auto-rows-[13.5rem] sm:auto-rows-[15.75rem] grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-12">
                    {TILES.map(({ slug, text, area, background, picture }) => {
                        const tool = TOOL_BY_SLUG.get(slug);
                        if (!tool) return null;
                        return (
                            <li key={slug} data-reveal="" className={cn('paper', area)}>
                                <Link
                                    href={tool.href}
                                    className="paper-sheet group flex h-full flex-col overflow-hidden bg-surface text-ink [--cut:24px] focus-visible:outline-offset-[-3px]"
                                >
                                    <span className={cn('relative block min-h-0 flex-1 overflow-hidden', background)}>
                                        {picture}
                                    </span>
                                    <span className="flex items-center gap-2.5 px-3 py-3 sm:gap-3 sm:px-4">
                                        <ToolIcon slug={slug} categoryId={tool.categoryId} size={38} />
                                        <span className="min-w-0">
                                            <span className="block text-[1.0625rem] leading-tight font-semibold">
                                                {tool.title}
                                            </span>
                                            <span className="block truncate text-[0.9375rem] text-gray-600 max-sm:hidden">
                                                {text}
                                            </span>
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </ScrollReveal>
        </section>
    );
}
