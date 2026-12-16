'use client';

import { KIND_LABELS, type Kind } from '../lib/detect';

interface Item {
    id: string;
    kind: Kind;
    text: string;
    on: boolean;
    page?: number;
}

export function FindingList({ items, onChange }: { items: Item[]; onChange: (ids: string[], on: boolean) => void }) {
    const hidden = items.filter((item) => item.on).length;

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                <p role="status">
                    {items.length === 0 ? 'Nothing was found.' : `${hidden} of ${items.length} will be hidden.`}
                </p>
                {items.length > 0 && (
                    <button
                        type="button"
                        onClick={() =>
                            onChange(
                                items.map((item) => item.id),
                                hidden < items.length,
                            )
                        }
                        className="font-semibold text-brand underline"
                    >
                        {hidden < items.length ? 'Select all' : 'Select none'}
                    </button>
                )}
            </div>
            {items.length > 0 && (
                <ul className="max-h-72 divide-y divide-gray-200 overflow-auto rounded-xl border border-gray-200">
                    {items.map((item) => (
                        <li key={item.id}>
                            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={item.on}
                                    onChange={(event) => onChange([item.id], event.target.checked)}
                                />
                                <span className="w-24 shrink-0 text-gray-600">{KIND_LABELS[item.kind]}</span>
                                <span className="min-w-0 flex-1 break-words text-ink">{item.text}</span>
                                {item.page !== undefined && <span className="text-gray-600">p. {item.page + 1}</span>}
                            </label>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
