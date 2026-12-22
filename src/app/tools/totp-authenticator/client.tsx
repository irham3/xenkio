'use client';

import { useRef, useState } from 'react';
import { useTotpAuthenticator } from '@/features/totp-authenticator/hooks/use-totp-authenticator';
import { AccountCard } from '@/features/totp-authenticator/components/account-card';
import { AddAccountModal } from '@/features/totp-authenticator/components/add-account-modal';
import { ConfirmDialog } from '@/features/totp-authenticator/components/confirm-dialog';
import type { TotpAccount } from '@/features/totp-authenticator/types';

export function TotpAuthenticatorClient() {
    const { accounts, codes, addAccount, removeAccount, clearAll, exportAccounts, importFile, copyCode } =
        useTotpAuthenticator();

    const importRef = useRef<HTMLInputElement>(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [pendingRemoval, setPendingRemoval] = useState<TotpAccount | null>(null);

    return (
        <div className="w-full">
            <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                <button type="button" onClick={() => setShowAddModal(true)} className="btn-primary">
                    New account
                </button>
                <button type="button" onClick={exportAccounts} className="link-action">
                    Export
                </button>
                <button type="button" onClick={() => importRef.current?.click()} className="link-action">
                    Import
                </button>
                <input
                    ref={importRef}
                    type="file"
                    accept=".txt,text/plain"
                    className="hidden"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void importFile(file);
                        event.target.value = '';
                    }}
                />
                {accounts.length > 0 && (
                    <button type="button" onClick={() => setShowClearConfirm(true)} className="link-action">
                        Clear all
                    </button>
                )}
            </div>

            {accounts.length === 0 ? (
                <div className="flex flex-col items-start gap-4">
                    <div
                        className="theme-fixed -rotate-1 bg-[#fffdf5] px-6 py-4 text-[#1c1a17] shadow-soft"
                        aria-hidden="true"
                    >
                        <p className="text-lg font-semibold">Your account</p>
                        <p className="font-mono text-4xl font-semibold">••• •••</p>
                        <p>A new code every 30s</p>
                    </div>
                    <p className="max-w-[55ch] text-gray-600">
                        No accounts yet. Add one with the secret key or QR image a site gives you when you turn on
                        two-step sign-in. Accounts stay in this browser
                    </p>
                </div>
            ) : (
                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 min-[54rem]:grid-cols-3">
                    {accounts.map((account) => (
                        <AccountCard
                            key={account.id}
                            account={account}
                            codeEntry={codes.get(account.id)}
                            onCopy={copyCode}
                            onRemove={setPendingRemoval}
                        />
                    ))}
                </ul>
            )}

            {pendingRemoval && (
                <ConfirmDialog
                    title="Remove account?"
                    confirmLabel="Remove"
                    onConfirm={() => removeAccount(pendingRemoval.id)}
                    onClose={() => setPendingRemoval(null)}
                >
                    This will permanently remove <span className="font-semibold text-ink">{pendingRemoval.name}</span>
                    {pendingRemoval.issuer && (
                        <>
                            {' '}
                            from <span className="font-semibold text-ink">{pendingRemoval.issuer}</span>
                        </>
                    )}
                    . This action cannot be undone.
                </ConfirmDialog>
            )}

            {showClearConfirm && (
                <ConfirmDialog
                    title="Clear all accounts?"
                    confirmLabel="Clear all"
                    onConfirm={clearAll}
                    onClose={() => setShowClearConfirm(false)}
                >
                    This will permanently remove all {accounts.length} account{accounts.length !== 1 ? 's' : ''} from
                    this device. This action cannot be undone.
                </ConfirmDialog>
            )}

            {showAddModal && <AddAccountModal onAdd={addAccount} onClose={() => setShowAddModal(false)} />}
        </div>
    );
}
