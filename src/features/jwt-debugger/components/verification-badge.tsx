'use client';

import { ShieldCheck, ShieldWarning, Shield } from '@phosphor-icons/react/dist/ssr';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

interface VerificationBadgeProps {
    isVerified: boolean | null;
    hasToken: boolean;
    verificationError?: string | null;
}

export function VerificationBadge({ isVerified, hasToken, verificationError }: VerificationBadgeProps) {
    if (!hasToken) return null;

    if (isVerified === null) {
        return (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold border border-gray-200">
                <Shield className="w-3 h-3"  weight="duotone"/>
                Unverified
            </div>
        );
    }

    if (isVerified) {
        return (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-100 text-success-700 text-xs font-semibold border border-success-500/30">
                <ShieldCheck className="w-3 h-3"  weight="duotone"/>
                Signature verified
            </div>
        );
    }

    const badge = (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error-50 text-error-600 text-xs font-semibold border border-red-200 cursor-help">
            <ShieldWarning className="w-3 h-3"  weight="duotone"/>
            Invalid signature
        </div>
    );

    if (verificationError) {
        return (
            <TooltipProvider delayDuration={0}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        {badge}
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-xs text-xs bg-error-50 text-red-900 border-red-200">
                        <p>{verificationError}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }

    return badge;
}
