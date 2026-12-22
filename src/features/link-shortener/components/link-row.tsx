'use client';

import { useState } from 'react';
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
        <li className="space-y-2 py-3">
            <div>
                <a
                    href={link.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono font-semibold break-all text-brand underline underline-offset-4"
                >
                    {link.shortUrl}
                </a>
                {!editing && <p className="truncate text-gray-600">{truncate(link.originalUrl, 70)}</p>}
                <p className="text-[0.9375rem] text-gray-600">{formatDate(link.createdAt)}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <CopyButton value={link.shortUrl} label="Copy link" className="min-h-11" />
                <CopyButton value={link.manageToken} label="Copy edit key" className="min-h-11" />
                <button
                    type="button"
                    onClick={() => {
                        setEditing((open) => !open);
                        setDraft(link.originalUrl);
                        setError(null);
                    }}
                    disabled={busy}
                    className="link-action"
                >
                    Edit destination
                </button>
                <button type="button" onClick={remove} disabled={busy} className="link-action">
                    {busy ? 'Working…' : 'Delete link'}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        if (
                            window.confirm('Remove from this list only? You lose the edit key. The link keeps working.')
                        ) {
                            onRemoveFromList(link.id);
                        }
                    }}
                    className="link-action"
                >
                    Remove from list only
                </button>
            </div>

            {editing && (
                <div className="space-y-1">
                    <label htmlFor={`edit-${link.id}`} className="block font-medium text-ink">
                        New destination
                    </label>
                    <div className="flex flex-wrap gap-3">
                        <input
                            id={`edit-${link.id}`}
                            type="url"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') void save();
                            }}
                            disabled={busy}
                            className="field min-w-0 flex-1 font-mono disabled:opacity-50"
                        />
                        <button type="button" onClick={save} disabled={busy || !draft.trim()} className="btn-secondary">
                            Save
                        </button>
                    </div>
                    <p className="text-[0.9375rem] text-gray-600">
                        A change can take up to a minute to reach every location.
                    </p>
                </div>
            )}

            {error && (
                <p role="alert" className="font-medium text-error-600">
                    {error}
                </p>
            )}
        </li>
    );
}
