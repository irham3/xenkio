'use client';

import { cn } from '@/lib/utils';
import type { TotpAccount } from '../types';
import type { TotpCodeEntry } from '../hooks/use-totp-authenticator';

interface AccountCardProps {
    account: TotpAccount;
    codeEntry: TotpCodeEntry | undefined;
    onCopy: (code: string) => void;
    onRemove: (account: TotpAccount) => void;
}

/** A kitchen-timer face: the dark wedge is the time the code still has. */
function TimeDial({ fraction }: { fraction: number }) {
    return (
        <svg viewBox="0 0 32 32" className="size-9 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle
                cx="16"
                cy="16"
                r="6"
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                pathLength="100"
                strokeDasharray={`${fraction * 100} 100`}
            />
        </svg>
    );
}

export function AccountCard({ account, codeEntry, onCopy, onRemove }: AccountCardProps) {
    const code = codeEntry?.code ?? '-'.repeat(account.digits);
    const remaining = codeEntry?.remainingSeconds ?? account.period;
    const split = Math.ceil(code.length / 2);
    const isUrgent = codeEntry !== undefined && remaining <= 5;
    const label = account.issuer ? `${account.issuer} ${account.name}` : account.name;

    return (
        <li className="theme-fixed flex flex-col gap-2 bg-[#fffdf5] px-5 py-4 text-[#1c1a17] shadow-soft odd:-rotate-[0.5deg] even:rotate-[0.5deg]">
            <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{account.issuer || account.name}</p>
                {account.issuer && <p className="truncate">{account.name}</p>}
            </div>

            <div className={cn('flex items-center justify-between gap-3', isUrgent && 'text-[#b3261e]')}>
                <span className="font-mono text-4xl font-semibold select-all">
                    {code.slice(0, split)} {code.slice(split)}
                </span>
                <span className="flex items-center gap-2 tabular-nums">
                    <TimeDial fraction={codeEntry ? remaining / account.period : 0} />
                    <span className="w-9">{codeEntry ? `${remaining}s` : '…'}</span>
                </span>
            </div>

            <p className="text-sm text-[#4a463f]">
                {account.algorithm}, {account.digits} digits, every {account.period}s
            </p>

            <div className="flex gap-5 border-t border-dashed border-[#c9c2b3] pt-1">
                <button
                    type="button"
                    onClick={() => onCopy(code)}
                    disabled={!codeEntry}
                    className="min-h-11 cursor-pointer font-semibold underline underline-offset-4 disabled:cursor-not-allowed"
                    aria-label={`Copy code for ${label}`}
                >
                    Copy code
                </button>
                <button
                    type="button"
                    onClick={() => onRemove(account)}
                    className="min-h-11 cursor-pointer text-[#b3261e] underline underline-offset-4"
                    aria-label={`Remove ${label}`}
                >
                    Remove
                </button>
            </div>
        </li>
    );
}
