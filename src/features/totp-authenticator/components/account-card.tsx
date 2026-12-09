'use client';

import { Copy, Trash } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import type { TotpAccount } from '../types';
import type { TotpCodeEntry } from '../hooks/use-totp-authenticator';

interface AccountCardProps {
    account: TotpAccount;
    codeEntry: TotpCodeEntry | undefined;
    onCopy: (code: string) => void;
    onRemove: (account: TotpAccount) => void;
}

export function AccountCard({ account, codeEntry, onCopy, onRemove }: AccountCardProps) {
    const code = codeEntry?.code ?? '-'.repeat(account.digits);
    const remaining = codeEntry?.remainingSeconds ?? account.period;
    const split = Math.ceil(code.length / 2);
    const isUrgent = codeEntry !== undefined && remaining <= 5;
    const label = account.issuer ? `${account.issuer} ${account.name}` : account.name;

    return (
        <div className="panel p-5 flex flex-col gap-4 hover:border-gray-300 transition-colors">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    {account.issuer && (
                        <p className="text-xs font-semibold text-primary-600 truncate">{account.issuer}</p>
                    )}
                    <p className="text-sm font-medium text-ink truncate mt-0.5">{account.name}</p>
                </div>
                <span className="shrink-0 text-xs text-gray-600 font-mono">
                    {account.algorithm} · {account.digits}d · {account.period}s
                </span>
            </div>

            <div className="flex items-center justify-between gap-3">
                <span
                    className={cn(
                        'font-mono text-3xl font-semibold select-all transition-colors',
                        isUrgent ? 'text-error-600' : 'text-ink',
                    )}
                >
                    {code.slice(0, split)} {code.slice(split)}
                </span>
                <button
                    type="button"
                    onClick={() => onCopy(code)}
                    disabled={!codeEntry}
                    className="p-2 rounded-lg text-gray-600 hover:text-primary-600 hover:bg-primary-50 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={`Copy code for ${label}`}
                    title="Copy code"
                >
                    <Copy weight="bold" className="w-4 h-4" aria-hidden />
                </button>
            </div>

            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <span
                        className={cn(
                            'text-xs font-semibold tabular-nums',
                            isUrgent ? 'text-error-600' : 'text-gray-600',
                        )}
                    >
                        {codeEntry ? `${remaining}s` : 'Unavailable'}
                    </span>
                    <button
                        type="button"
                        onClick={() => onRemove(account)}
                        className="p-1 rounded text-gray-400 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                        aria-label={`Remove ${label}`}
                        title="Remove account"
                    >
                        <Trash weight="bold" className="w-3.5 h-3.5" aria-hidden />
                    </button>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden" aria-hidden>
                    <div
                        className={cn(
                            'h-full rounded-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none',
                            isUrgent ? 'bg-error-500' : 'bg-primary-500',
                        )}
                        style={{ width: codeEntry ? `${(remaining / account.period) * 100}%` : 0 }}
                    />
                </div>
            </div>
        </div>
    );
}
