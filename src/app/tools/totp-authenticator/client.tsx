'use client';

import { useRef, useState } from 'react';
import { Plus, DownloadSimple, UploadSimple, Trash, ShieldCheck } from '@phosphor-icons/react';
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
                        className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors cursor-pointer shadow-sm"
                    >
                        <Plus className="w-4 h-4" />
                        New Account
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={exportAccounts}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                        title="Export accounts as text file"
                    >
                        <DownloadSimple className="w-4 h-4" />
                        Export
                    </button>
                    <button
                        onClick={() => importRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                        title="Import accounts from text file"
                    >
                        <UploadSimple className="w-4 h-4" />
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
                            className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-error-600 bg-white border border-error-200 rounded-xl hover:bg-error-50 transition-colors cursor-pointer"
                            title="Clear all accounts"
                        >
                            <Trash className="w-4 h-4" />
                            Clear All
                        </button>
                    )}
                </div>
            </div>

            {/* Account Grid */}
            {accounts.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-16 text-center">
                    <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <ShieldCheck className="w-7 h-7 text-primary-500" />
                    </div>
                    <h2 className="text-base font-bold text-gray-900 mb-2">No accounts yet</h2>
                    <p className="text-sm text-gray-500 max-w-xs mx-auto mb-6">
                        Add your first 2FA account by entering the secret key or reading the setup QR code a service gives you.
                    </p>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Add Account
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {accounts.map(account => (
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
                    This will permanently remove <span className="font-semibold text-gray-700">{pendingRemoval.name}</span>
                    {pendingRemoval.issuer && <> from <span className="font-semibold text-gray-700">{pendingRemoval.issuer}</span></>}.
                    This action cannot be undone.
                </ConfirmDialog>
            )}

            {showClearConfirm && (
                <ConfirmDialog
                    title="Clear all accounts?"
                    confirmLabel="Clear All"
                    onConfirm={clearAll}
                    onClose={() => setShowClearConfirm(false)}
                >
                    This will permanently remove all {accounts.length} account{accounts.length !== 1 ? 's' : ''} from this device.
                    This action cannot be undone.
                </ConfirmDialog>
            )}

            {showAddModal && (
                <AddAccountModal onAdd={addAccount} onClose={() => setShowAddModal(false)} />
            )}
        </div>
    );
}
