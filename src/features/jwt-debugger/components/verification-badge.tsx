'use client';

import { ShieldCheck, ShieldWarning } from '@phosphor-icons/react/dist/ssr';

interface VerificationBadgeProps {
    isVerified: boolean | null;
    hasToken: boolean;
    verificationError?: string | null;
}

const BADGE = 'flex -rotate-2 items-center gap-2 self-start border-4 border-double px-4 py-1 text-lg font-semibold';

export function VerificationBadge({ isVerified, hasToken, verificationError }: VerificationBadgeProps) {
    if (!hasToken) return null;
    if (isVerified === null) return <p className={`${BADGE} border-gray-400 text-gray-600`}>Unverified</p>;
    if (isVerified) {
        return (
            <p className={`${BADGE} border-success-600 text-success-700`}>
                <ShieldCheck aria-hidden="true" weight="bold" className="size-5" />
                Signature verified
            </p>
        );
    }
    return (
        <div className="space-y-2">
            <p className={`${BADGE} w-fit border-error-600 text-error-600`}>
                <ShieldWarning aria-hidden="true" weight="bold" className="size-5" />
                Invalid signature
            </p>
            {verificationError && <p className="text-error-600">{verificationError}</p>}
        </div>
    );
}
