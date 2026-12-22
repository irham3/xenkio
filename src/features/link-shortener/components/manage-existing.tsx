'use client';

import { useState } from 'react';

interface ManageExistingProps {
    onImport: (alias: string, token: string) => Promise<string | null>;
}

/** Brings a link made in another browser into this list, using its alias and edit key. */
export function ManageExisting({ onImport }: ManageExistingProps) {
    const [alias, setAlias] = useState('');
    const [token, setToken] = useState('');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const submit = async () => {
        setBusy(true);
        const problem = await onImport(alias, token);
        setBusy(false);
        if (problem) setMessage(problem);
        else {
            setMessage('Added to your list.');
            setAlias('');
            setToken('');
        }
    };

    return (
        <details>
            <summary className="min-h-11 cursor-pointer py-2.5 font-semibold text-ink">
                Manage a link made in another browser
            </summary>
            <div className="mt-2 grid max-w-2xl gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                    <label htmlFor="import-alias" className="block font-medium text-ink">
                        Alias
                    </label>
                    <input
                        id="import-alias"
                        value={alias}
                        onChange={(e) => setAlias(e.target.value)}
                        className="field w-full font-mono"
                        placeholder="my-link"
                    />
                </div>
                <div className="space-y-1">
                    <label htmlFor="import-key" className="block font-medium text-ink">
                        Edit key
                    </label>
                    <input
                        id="import-key"
                        type="password"
                        autoComplete="off"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        className="field w-full font-mono"
                    />
                </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={submit}
                    disabled={busy || !alias.trim() || !token.trim()}
                    className="btn-secondary"
                >
                    {busy ? 'Checking…' : 'Add to my list'}
                </button>
                {message && (
                    <p role="status" className="text-gray-600">
                        {message}
                    </p>
                )}
            </div>
        </details>
    );
}
