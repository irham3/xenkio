'use client';

import { MagnifyingGlass } from '@phosphor-icons/react';
import { useState } from 'react';
import { Fold } from '@/components/shared/fold';
import type { Credit, CreditGroup } from '@/data/credits';

const LINK = 'underline decoration-1 underline-offset-4 hover:decoration-2';

function CreditRow({ entry }: { entry: Credit }) {
    return (
        <li className="py-3 text-gray-700 [overflow-wrap:anywhere]">
            <span className="flex flex-wrap justify-between gap-x-6">
                <a href={entry.url} className={`${LINK} font-medium text-ink`}>
                    {entry.name}
                </a>
                <span>{entry.licence}</span>
            </span>
            {entry.note && <span className="mt-1 block max-w-prose text-[0.9375rem]">{entry.note}</span>}
            {entry.also && (
                <a href={entry.also.url} className={`${LINK} text-[0.9375rem]`}>
                    {entry.also.label}
                </a>
            )}
        </li>
    );
}

const matches = (entry: Credit, query: string) =>
    [entry.name, entry.licence, entry.note ?? ''].some((text) => text.toLowerCase().includes(query));

/** Every credit in folds by kind, with a filter that lists the matches of each kind in the open. */
export function CreditList({ groups }: { groups: CreditGroup[] }) {
    const [text, setText] = useState('');
    const query = text.trim().toLowerCase();
    const found = groups
        .map((group) => ({ ...group, entries: group.entries.filter((entry) => matches(entry, query)) }))
        .filter((group) => group.entries.length > 0);

    return (
        <>
            <span className="relative mb-4 block max-w-md">
                <MagnifyingGlass
                    aria-hidden="true"
                    weight="bold"
                    className="pointer-events-none absolute top-4 left-4 size-4 text-gray-600"
                />
                <input
                    type="search"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    aria-label="Find a project or licence"
                    placeholder="Find a project or licence"
                    className="field min-h-12 pl-11!"
                />
            </span>
            {found.map((group) => (
                <Fold
                    // A new key per mode lets a search open the folds and clearing it close them again.
                    key={`${group.title}-${query !== ''}`}
                    defaultOpen={query !== ''}
                    label={
                        <span className="flex items-baseline justify-between gap-3">
                            {group.title}
                            <span className="text-[0.9375rem] font-normal text-gray-600 tabular-nums">
                                {group.entries.length}
                            </span>
                        </span>
                    }
                >
                    <ul className="divide-y divide-dashed divide-gray-200 pb-4">
                        {group.entries.map((entry) => (
                            <CreditRow key={entry.name} entry={entry} />
                        ))}
                    </ul>
                </Fold>
            ))}
            <p role="status" className="py-4 text-gray-700 empty:hidden">
                {found.length === 0 && 'No project matches that'}
            </p>
        </>
    );
}
