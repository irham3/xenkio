'use client';

import { useRef, useState } from 'react';
import { Plus, DownloadSimple, UploadSimple, Trash } from '@phosphor-icons/react';
import { EmptyState } from '@/components/shared';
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
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-solid text-white rounded-full hover:bg-solid-hover transition-colors cursor-pointer shadow-soft"
                    >
                        <Plus weight="bold" className="w-4 h-4" />
                        New account
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={exportAccounts}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gray-600 bg-surface border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                        title="Export accounts as text file"
                    >
                        <DownloadSimple weight="bold" className="w-4 h-4" />
                        Export
                    </button>
                    <button
                        onClick={() => importRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gray-600 bg-surface border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                        title="Import accounts from text file"
                    >
                        <UploadSimple weight="bold" className="w-4 h-4" />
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
                        <button
                            onClick={() => setShowClearConfirm(true)}
                            className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-error-600 bg-surface border border-error-200 rounded-xl hover:bg-error-50 transition-colors cursor-pointer"
                            title="Clear all accounts"
                        >
                            <Trash weight="bold" className="w-4 h-4" />
                            Clear all
                        </button>
                    )}
                </div>
            </div>

            {/* Account Grid */}
            {accounts.length === 0 ? (
                <div className="panel flex flex-col items-center pb-10">
                    <EmptyState>No accounts yet</EmptyState>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-solid text-white rounded-full hover:bg-solid-hover transition-colors cursor-pointer"
                    >
                        <Plus weight="bold" className="w-4 h-4" />
                        Add account
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {accounts.map((account) => (
                        <AccountCard
                            key={account.id}
                            account={account}
                            codeEntry={codes.get(account.id)}
                            onCopy={copyCode}
                            onRemove={setPendingRemoval}
                        />
                    ))}
                </div>
            )}

            {pendingRemoval && (
                <ConfirmDialog
                    title="Remove account?"
                    confirmLabel="Remove"
                    onConfirm={() => removeAccount(pendingRemoval.id)}
                    onClose={() => setPendingRemoval(null)}
                >
                    This will permanently remove{' '}
                    <span className="font-semibold text-gray-700">{pendingRemoval.name}</span>
                    {pendingRemoval.issuer && (
                        <>
                            {' '}
                            from <span className="font-semibold text-gray-700">{pendingRemoval.issuer}</span>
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
