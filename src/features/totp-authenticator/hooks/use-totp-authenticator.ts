'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { AccountForm, TotpAccount } from '../types';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { generateTotp, getRemainingSeconds, isTotpAccount, normalizeSecret } from '../lib/totp';
import { accountKey, exportAccountsToText, importAccountsFromText } from '../lib/export-import';
import { toast } from 'sonner';

export interface TotpCodeEntry {
    code: string;
    remainingSeconds: number;
}

const STORAGE_KEY = 'totp-authenticator-accounts';
const EMPTY: unknown[] = [];

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The storage hook swallows write errors, so read back before reporting success. */
function isSaved(id: string): boolean {
    try {
        return localStorage.getItem(STORAGE_KEY)?.includes(id) ?? false;
    } catch {
        return false;
    }
}

/** Current Unix time in whole seconds, null until mounted. */
function useNowSeconds(): number | null {
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        const tick = () => setNow(Math.floor(Date.now() / 1000));
        const first = setTimeout(tick, 0);
        // Polling well under a second keeps the rollover close to the real boundary.
        const timer = setInterval(tick, 250);
        return () => {
            clearTimeout(first);
            clearInterval(timer);
        };
    }, []);

    return now;
}

export function useTotpAuthenticator() {
    const [stored, setStored, clearStored] = useLocalStorage<unknown>(STORAGE_KEY, EMPTY);
    const accounts = useMemo(() => asList(stored).filter(isTotpAccount), [stored]);
    const now = useNowSeconds();

    const codes = useMemo(() => {
        const entries = new Map<string, TotpCodeEntry>();
        if (now === null) return entries;
        for (const account of accounts) {
            try {
                entries.set(account.id, {
                    code: generateTotp(account.secret, account.algorithm, account.digits, account.period, now * 1000),
                    remainingSeconds: getRemainingSeconds(account.period, now * 1000),
                });
            } catch {
                // An unusable secret saved earlier keeps the placeholder code.
            }
        }
        return entries;
    }, [accounts, now]);

    const append = useCallback(
        (added: TotpAccount[]): boolean => {
            setStored((prev: unknown) => [...asList(prev), ...added]);
            if (added.every((account) => isSaved(account.id))) return true;
            toast.error('Could not save. Browser storage is full or blocked.');
            return false;
        },
        [setStored],
    );

    const addAccount = useCallback(
        (form: AccountForm): boolean => {
            const saved = append([
                {
                    ...form,
                    id: crypto.randomUUID(),
                    name: form.name.trim(),
                    issuer: form.issuer.trim(),
                    secret: normalizeSecret(form.secret),
                },
            ]);
            if (saved) toast.success('Account added');
            return saved;
        },
        [append],
    );

    const removeAccount = useCallback(
        (id: string) => {
            setStored((prev: unknown) => asList(prev).filter((item) => !(isTotpAccount(item) && item.id === id)));
            toast.success('Account removed');
        },
        [setStored],
    );

    const clearAll = useCallback(() => {
        clearStored();
        toast.success('All accounts cleared');
    }, [clearStored]);

    const exportAccounts = useCallback(() => {
        if (accounts.length === 0) {
            toast.error('No accounts to export');
            return;
        }
        const url = URL.createObjectURL(new Blob([exportAccountsToText(accounts)], { type: 'text/plain' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'totp-accounts.txt';
        link.click();
        // Revoking in the same tick cancels the download in some browsers.
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success('Accounts exported', {
            description: 'The file holds your secret keys in plain text. Keep it safe.',
        });
    }, [accounts]);

    const importFile = useCallback(
        async (file: File) => {
            let text: string;
            try {
                text = await file.text();
            } catch {
                toast.error('Could not read the file');
                return;
            }
            const { accounts: parsed, rejected } = importAccountsFromText(text);
            const skipped =
                rejected > 0 ? `${rejected} unsupported or invalid line${rejected > 1 ? 's' : ''} skipped` : undefined;
            if (parsed.length === 0) {
                toast.error('No valid accounts found in file', { description: skipped });
                return;
            }
            const seen = new Set(accounts.map(accountKey));
            const added: TotpAccount[] = [];
            for (const account of parsed) {
                const key = accountKey(account);
                if (seen.has(key)) continue;
                seen.add(key);
                added.push({ ...account, id: crypto.randomUUID() });
            }
            if (added.length === 0) {
                toast.info('All accounts already exist', { description: skipped });
                return;
            }
            if (append(added)) {
                toast.success(`Imported ${added.length} account${added.length > 1 ? 's' : ''}`, {
                    description: skipped,
                });
            }
        },
        [accounts, append],
    );

    const copyCode = useCallback(async (code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            toast.success('Code copied to clipboard');
        } catch {
            toast.error('Failed to copy code');
        }
    }, []);

    return { accounts, codes, addAccount, removeAccount, clearAll, exportAccounts, importFile, copyCode };
}
