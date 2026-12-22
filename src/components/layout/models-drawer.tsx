'use client';

import { MagnifyingGlass, X } from '@phosphor-icons/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { Fold } from '@/components/shared/fold';
import { DownloadRow } from '@/components/tools/download-rows';
import { DOWNLOADS_SECTION_ID } from '@/components/tools/models-context';
import { ToolReadiness } from '@/components/tools/tool-readiness';
import { getTool } from '@/data/tools';
import { downloadsOf, idsOf, NEEDS, TOOL_DOWNLOADS, toolsUsing, type ToolDownloads } from '@/lib/downloads/by-tool';
import { DOWNLOADS } from '@/lib/downloads/catalog';
import { formatDownloadSize } from '@/lib/downloads/format';
import type { ItemState } from '@/lib/downloads/store';
import { useDownloads } from '@/lib/downloads/use-downloads';

const BY_ID = new Map(DOWNLOADS.map((item) => [item.id, item]));
const ALL_IDS = [...new Set(TOOL_DOWNLOADS.flatMap((group) => group.tools.flatMap(idsOf)))];
const SAVED_ONLY = 'saved';

function alsoUsedBy(id: string, slug: string): string {
    const others = toolsUsing(id).filter((other) => other !== slug);
    if (others.length === 0) return '';
    const first = getTool(others[0]).title;
    return others.length === 1 ? `Also for ${first}` : `Also for ${first} and ${others.length - 1} more`;
}

interface ToolProps {
    tool: ToolDownloads;
    items: Record<string, ItemState>;
}

function ToolRows({ tool, items }: ToolProps) {
    return (
        <div className="flex flex-col gap-4 pb-4">
            {tool.needs.map(({ role, ids }) => (
                <div key={role}>
                    <h4 className="font-medium text-gray-600">{NEEDS[role].label}</h4>
                    <ul className="mt-2 flex flex-col divide-y divide-dashed divide-gray-300">
                        {ids.map((id) => {
                            const item = BY_ID.get(id);
                            return (
                                item && (
                                    <DownloadRow
                                        key={id}
                                        id={id}
                                        name={item.name}
                                        purpose={[item.purpose, alsoUsedBy(id, tool.slug)].filter(Boolean).join('. ')}
                                        state={items[id]}
                                        direct
                                    />
                                )
                            );
                        })}
                    </ul>
                </div>
            ))}
        </div>
    );
}

function ToolLabel({ tool, items }: ToolProps) {
    const { title, categoryId } = getTool(tool.slug);
    return (
        <span className="flex items-center gap-3">
            <ToolIcon slug={tool.slug} categoryId={categoryId} size={36} />
            <span className="min-w-0">
                <span className="block text-base leading-tight">{title}</span>
                <span className="block text-[0.9375rem] font-normal text-gray-600">
                    <ToolReadiness tool={tool} items={items} />
                </span>
            </span>
        </span>
    );
}

/** Every model and engine, listed under the tool that uses it. The tool of the page being read comes first. */
export function ModelsDrawer({ onClose }: { onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [query, setQuery] = useState('');
    const [show, setShow] = useState('');
    const { items, used } = useDownloads(ALL_IDS);
    const current = downloadsOf(usePathname().replace('/tools/', ''));

    useEffect(() => {
        dialog.current?.showModal();
    }, []);
    const close = () => dialog.current?.close();

    const groups = useMemo(() => {
        const word = query.trim().toLowerCase();
        const matches = (tool: ToolDownloads) =>
            [getTool(tool.slug).title, ...idsOf(tool).map((id) => BY_ID.get(id)?.name ?? '')].some((text) =>
                text.toLowerCase().includes(word),
            );
        const isSaved = (tool: ToolDownloads) => idsOf(tool).some((id) => items[id]?.status === 'saved');
        return TOOL_DOWNLOADS.filter(({ name }) => !show || show === SAVED_ONLY || show === name)
            .map(({ name, tools }) => ({
                name,
                tools: tools.filter((tool) => matches(tool) && (show !== SAVED_ONLY || isSaved(tool))),
            }))
            .filter(({ tools }) => tools.length > 0);
    }, [items, query, show]);

    return (
        <dialog
            ref={dialog}
            aria-labelledby="models-title"
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) close();
            }}
            className="drawer inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(30rem,100vw)] max-w-none bg-surface p-0 text-ink max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:h-[88dvh] max-sm:rounded-t-3xl"
        >
            <div className="flex h-full flex-col">
                <div className="flex flex-col gap-2 border-b border-gray-200 px-5 py-4 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                        <h2 id="models-title" className="text-2xl font-semibold tracking-tight">
                            Models on this device
                        </h2>
                        <button
                            type="button"
                            onClick={close}
                            aria-label="Close"
                            className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-washi-deep"
                        >
                            <X aria-hidden="true" weight="bold" className="size-5" />
                        </button>
                    </div>
                    <p className="text-[0.9375rem] text-gray-600">
                        Some tools need a download. It starts only when you press Download, then works offline. The host
                        it comes from can see your IP address, never your files.
                    </p>
                    <div className="mt-1 grid grid-cols-[1fr_10rem] gap-2">
                        <span className="relative">
                            <MagnifyingGlass
                                aria-hidden="true"
                                weight="bold"
                                className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-gray-600"
                            />
                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                aria-label="Find a tool or model"
                                placeholder="Find a tool"
                                className="field pl-10!"
                            />
                        </span>
                        <select
                            aria-label="Show"
                            value={show}
                            onChange={(event) => setShow(event.target.value)}
                            className="field"
                        >
                            <option value="">All tools</option>
                            <option value={SAVED_ONLY}>Saved here</option>
                            {TOOL_DOWNLOADS.map(({ name }) => (
                                <option key={name}>{name}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div data-lenis-prevent="" className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-6">
                    {current && !query && !show && (
                        <section aria-labelledby="models-here" className="-mx-6 bg-washi-deep px-6 pt-4">
                            <h3 id="models-here" className="mb-3 font-semibold">
                                This tool
                            </h3>
                            <div className="mb-4 font-medium">
                                <ToolLabel tool={current} items={items} />
                            </div>
                            <ToolRows tool={current} items={items} />
                        </section>
                    )}
                    {groups.map(({ name, tools }) => (
                        <section key={name} aria-label={name}>
                            <h3 className="sticky top-0 z-10 bg-surface pt-5 pb-1 font-semibold text-gray-600">
                                {name}
                            </h3>
                            {tools.map((tool) => (
                                <Fold key={tool.slug} label={<ToolLabel tool={tool} items={items} />}>
                                    <ToolRows tool={tool} items={items} />
                                </Fold>
                            ))}
                        </section>
                    ))}
                    {groups.length === 0 && (
                        <p className="py-8 text-gray-600">Nothing matches. Try another word or show all tools.</p>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-5 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:px-6">
                    <p role="status">
                        <b className="font-semibold">{used ? formatDownloadSize(used) : 'Nothing'}</b> saved in this
                        browser
                    </p>
                    <Link href={`/my-desk#${DOWNLOADS_SECTION_ID}`} onClick={close} className="link-action">
                        Manage space
                    </Link>
                </div>
            </div>
        </dialog>
    );
}
