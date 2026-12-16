'use client';

import Link from 'next/link';
import { CATEGORY_TINTS, ToolIcon } from '@/components/icons/ki';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

function Group({ title, slugs }: { title: string; slugs: string[] }) {
    const tools = toolsBySlug(slugs);
    if (tools.length === 0) return null;
    return (
        <div className="flex flex-col gap-3">
            <h3 className="px-1 text-sm font-semibold text-gray-700">{title}</h3>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {tools.map((tool) => (
                    <li key={tool.slug}>
                        <Link
                            href={tool.href}
                            style={{ backgroundColor: CATEGORY_TINTS[tool.categoryId] }}
                            className="theme-fixed flex min-h-16 items-center gap-3 rounded-[0.375rem_1.125rem_1.125rem_1.125rem] px-3.5 text-[0.9375rem] font-semibold tracking-tight text-ink shadow-soft transition-transform hover:-translate-y-0.5"
                        >
                            <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={40} />
                            {tool.title}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Saved and recent tools from this browser. Renders nothing until there is something to show. */
export function SavedTools() {
    const { favorites, recent } = useSavedTools();
    if (favorites.length === 0 && recent.length === 0) return null;

    return (
        <section aria-labelledby="your-tools" className="mx-auto mt-8 w-full max-w-[74rem] px-4 sm:px-8">
            <div className="flex flex-col gap-5 rounded-[1.875rem] bg-surface p-4 shadow-lift sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-2">
                    <h2 id="your-tools" className="text-2xl font-semibold tracking-tight text-ink">
                        Your tools
                    </h2>
                    <p className="text-sm text-gray-600">
                        Kept in this browser only.{' '}
                        <Link href="/my-desk" className="font-semibold text-brand underline underline-offset-4">
                            Edit on My desk
                        </Link>
                    </p>
                </div>
                <Group title="Saved" slugs={favorites} />
                <Group title="Recent" slugs={recent} />
            </div>
        </section>
    );
}
