'use client';

import { useState } from 'react';
import { ArrowSquareOut, CircleNotch, PencilSimple, Trash, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/shared';
import type { ShortenedLink } from '../types';

function formatDate(ts: number): string {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(ts));
}

function truncate(str: string, max: number): string {
    return str.length > max ? `${str.slice(0, max)}…` : str;
}

interface LinkRowProps {
    link: ShortenedLink;
    onEdit: (id: string, url: string) => Promise<string | null>;
    onDelete: (id: string) => Promise<string | null>;
    onRemoveFromList: (id: string) => void;
}

export function LinkRow({ link, onEdit, onDelete, onRemoveFromList }: LinkRowProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(link.originalUrl);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const save = async () => {
        setBusy(true);
        const problem = await onEdit(link.id, draft.trim());
        setBusy(false);
        if (problem) setError(problem);
        else {
            setError(null);
            setEditing(false);
        }
    };

    const remove = async () => {
        if (!window.confirm(`Delete ${link.shortUrl}? It stops working for everyone and this cannot be undone.`))
            return;
        setBusy(true);
        const problem = await onDelete(link.id);
        setBusy(false);
        if (problem) setError(problem);
    };

    return (
        <div className="p-3 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2">
            <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                        <a
                            href={link.shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-semibold font-mono text-brand hover:underline break-all"
                        >
                            {link.shortUrl}
                        </a>
                        <ArrowSquareOut className="h-3 w-3 text-gray-600 shrink-0" weight="duotone" />
                    </div>
                    {!editing && <p className="text-xs text-gray-600 truncate">{truncate(link.originalUrl, 70)}</p>}
                    <p className="text-xs text-gray-600">{formatDate(link.createdAt)}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                    <CopyButton
                        value={link.shortUrl}
                        label="Copy link"
                        showText={false}
                        size="icon"
                        className="rounded-lg"
                    />
                    <button
                        type="button"
                        onClick={() => {
                            setEditing((open) => !open);
                            setDraft(link.originalUrl);
                            setError(null);
                        }}
                        disabled={busy}
                        className="p-1.5 rounded-lg text-gray-600 hover:text-ink hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50"
                        aria-label="Edit destination"
                    >
                        <PencilSimple className="h-4 w-4" weight="duotone" />
                    </button>
                    <button
                        type="button"
                        onClick={remove}
                        disabled={busy}
                        className="p-1.5 rounded-lg text-gray-600 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer disabled:opacity-50"
                        aria-label="Delete link"
                    >
                        {busy ? (
                            <CircleNotch className="h-4 w-4 animate-spin" weight="duotone" />
                        ) : (
                            <Trash className="h-4 w-4" weight="duotone" />
                        )}
                    </button>
                </div>
            </div>

            {editing && (
                <div className="space-y-2">
                    <label htmlFor={`edit-${link.id}`} className="text-xs font-semibold text-gray-600">
                        New destination
                    </label>
                    <div className="flex gap-2">
                        <input
                            id={`edit-${link.id}`}
                            type="url"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') void save();
                            }}
                            disabled={busy}
                            className="field flex-1 text-sm font-mono disabled:opacity-50"
                        />
                        <Button onClick={save} disabled={busy || !draft.trim()} className="rounded-xl cursor-pointer">
                            Save
                        </Button>
                    </div>
                    <p className="text-xs text-gray-600">A change can take up to a minute to reach every location.</p>
                </div>
            )}

            {error && (
                <p role="alert" className="flex items-start gap-1.5 text-xs text-error-600">
                    <WarningCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" weight="duotone" />
                    {error}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                <CopyButton value={link.manageToken} label="Copy edit key" size="sm" className="rounded-lg" />
                <button
                    type="button"
                    onClick={() => {
                        if (
                            window.confirm('Remove from this list only? You lose the edit key. The link keeps working.')
                        ) {
                            onRemoveFromList(link.id);
                        }
                    }}
                    className="underline hover:text-ink cursor-pointer"
                >
                    Remove from list only
                </button>
            </div>
        </div>
    );
}
