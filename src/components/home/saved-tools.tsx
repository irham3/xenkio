'use client';

import Link from 'next/link';
import { SectionHead } from '@/components/shared/section-head';
import { ToolLink } from '@/components/shared/tool-link';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { toolsBySlug } from '@/lib/tool-slug';

const SHOWN = 6;

/** Saved tools, then recent ones, from this browser. Renders nothing until there is something to show. */
export function SavedTools() {
    const { favorites, recent } = useSavedTools();
    const tools = toolsBySlug([...new Set([...favorites, ...recent])].slice(0, SHOWN));
    if (tools.length === 0) return null;

    return (
        <section aria-labelledby="your-tools" className="mx-auto w-full max-w-[74rem] px-4 pt-4 pb-14 sm:px-8">
            <SectionHead id="your-tools" title="Pick up where you left off">
                <Link href="/my-desk" className="link-action">
                    Open My desk
                </Link>
            </SectionHead>
            <ul className="mt-4 grid grid-cols-1 gap-x-3 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool) => (
                    <li key={tool.slug}>
                        <ToolLink tool={tool} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
