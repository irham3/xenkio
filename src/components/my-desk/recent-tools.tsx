'use client';

import { toast } from 'sonner';
import { ToolLink } from '@/components/shared/tool-link';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { toolsBySlug } from '@/lib/tool-slug';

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
                <h2 id="recent-title" className="text-2xl font-semibold tracking-tight text-ink">
                    Opened recently
                </h2>
                {recent.length > 0 && (
                    <button type="button" onClick={clear} className="btn-secondary">
                        Clear
                    </button>
                )}
            </div>

            {recent.length > 0 ? (
                <ul className="grid grid-cols-1 gap-x-3 sm:grid-cols-2 lg:grid-cols-3">
                    {toolsBySlug(recent).map((tool) => (
                        <li key={tool.slug}>
                            <ToolLink tool={tool} />
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-gray-600">{remember ? 'Tools you open show up here' : 'Not being recorded'}</p>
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
                    <span className="block text-[0.9375rem] text-gray-600">Turning this off also clears the list</span>
                </span>
            </label>
        </section>
    );
}
