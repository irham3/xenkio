'use client';

import Link from 'next/link';
import { toast } from 'sonner';
import { ToolIcon } from '@/components/icons/ki';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

/** The last tools opened, with the switch that stops them being recorded. */
export function RecentTools() {
    const { recent, remember, setRecent, setRemember } = useSavedTools();

    function clear() {
        const cleared = recent;
        setRecent([]);
        toast('Recent tools cleared', { action: { label: 'Undo', onClick: () => setRecent(cleared) } });
    }

    return (
        <section aria-labelledby="recent-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="recent-title" className="tape-rule text-xl text-ink">
                    Recent
                </h2>
                {recent.length > 0 && (
                    <button
                        type="button"
                        onClick={clear}
                        className="min-h-11 rounded-full border border-gray-500 px-4 text-sm font-semibold text-ink hover:bg-washi-deep"
                    >
                        Clear
                    </button>
                )}
            </div>

            {recent.length > 0 ? (
                <ul className="grid gap-x-6 sm:grid-cols-2">
                    {toolsBySlug(recent).map((tool) => (
                        <li key={tool.slug} className="border-b border-dashed border-gray-200">
                            <Link
                                href={tool.href}
                                className="flex min-h-14 items-center gap-3 font-medium text-ink underline-offset-4 hover:underline"
                            >
                                <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={32} />
                                {tool.title}
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-gray-600">{remember ? 'Tools you open show up here.' : 'Not being recorded.'}</p>
            )}

            <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-ink">
                <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="size-5 accent-solid"
                />
                <span>
                    <span className="block font-semibold">Remember what I open</span>
                    <span className="block text-sm text-gray-600">Turning this off also clears the list.</span>
                </span>
            </label>
        </section>
    );
}
