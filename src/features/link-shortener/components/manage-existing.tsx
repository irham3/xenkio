'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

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
        <details className="panel p-6 md:p-8">
            <summary className="text-sm font-semibold text-ink cursor-pointer">
                Manage a link made in another browser
            </summary>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <label htmlFor="import-alias" className="text-xs font-semibold text-gray-600">
                        Alias
                    </label>
                    <input
                        id="import-alias"
                        value={alias}
                        onChange={(e) => setAlias(e.target.value)}
                        className="field w-full text-sm font-mono"
                        placeholder="promo-natal"
                    />
                </div>
                <div className="space-y-1.5">
                    <label htmlFor="import-key" className="text-xs font-semibold text-gray-600">
                        Edit key
                    </label>
                    <input
                        id="import-key"
                        type="password"
                        autoComplete="off"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        className="field w-full text-sm font-mono"
                    />
                </div>
            </div>
            <div className="mt-3 flex items-center gap-3">
                <Button
                    onClick={submit}
                    disabled={busy || !alias.trim() || !token.trim()}
                    className="rounded-xl cursor-pointer"
                >
                    {busy ? 'Checking…' : 'Add to my list'}
                </Button>
                {message && (
                    <p role="status" className="text-xs text-gray-600">
                        {message}
                    </p>
                )}
            </div>
        </details>
    );
}
