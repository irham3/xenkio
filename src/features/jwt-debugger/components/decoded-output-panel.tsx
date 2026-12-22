'use client';

import type { ReactNode } from 'react';
import { CopyButton } from '@/components/shared';
import { JsonHighlighter } from '@/components/shared/json-highlighter';
import { ErrorSlip, Leaf } from '@/components/tools/spread';
import { TooltipProvider } from '@/components/ui/tooltip';
import { normalizeToken } from '../lib/jwt';
import { STANDARD_CLAIMS, type JwtOptions, type JwtResult } from '../types';
import { VerificationBadge } from './verification-badge';

// The zigzag edge of a slip torn off the one above it.
const TORN =
    'polygon(0 6px, 4% 0, 8% 6px, 12% 0, 16% 6px, 20% 0, 24% 6px, 28% 0, 32% 6px, 36% 0, 40% 6px, 44% 0, 48% 6px, 52% 0, 56% 6px, 60% 0, 64% 6px, 68% 0, 72% 6px, 76% 0, 80% 6px, 84% 0, 88% 6px, 92% 0, 96% 6px, 100% 0, 100% 100%, 0 100%)';

interface TornPartProps {
    title: string;
    /** The piece of the token exactly as it is encoded. */
    segment: string;
    /** The colour of its slip. */
    paper: string;
    action?: ReactNode;
    children: ReactNode;
}

function TornPart({ title, segment, paper, action, children }: TornPartProps) {
    return (
        <section className={`theme-fixed px-4 pt-4 pb-4 text-ink ${paper}`} style={{ clipPath: TORN }}>
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-ink">{title}</h3>
                {action}
            </div>
            <p className="font-mono text-[0.9375rem] break-all">{segment}</p>
            {children}
        </section>
    );
}

function Claims({ content }: { content: Record<string, unknown> }) {
    return (
        <pre className="mt-3 overflow-auto font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
            <JsonHighlighter json={JSON.stringify(content, null, 2)} keyTooltips={STANDARD_CLAIMS} />
        </pre>
    );
}

const copyJson = (content: Record<string, unknown> | null) =>
    content && <CopyButton value={JSON.stringify(content, null, 2)} label="Copy JSON" />;

export function DecodedOutputPanel({ options, result }: { options: JwtOptions; result: JwtResult }) {
    const isDecode = options.mode === 'decode';
    const token = isDecode ? normalizeToken(options.token) : result.encodedToken;
    const [header = '', payload = '', signature = ''] = token.split('.');
    const showParts = isDecode ? Boolean(result.decodedHeader) : Boolean(result.encodedToken);

    return (
        <Leaf
            title={isDecode ? 'Decoded result' : 'Signed JWT'}
            actions={!isDecode && token && <CopyButton value={token} label="Copy token" variant="default" />}
        >
            {isDecode && (
                <VerificationBadge
                    isVerified={result.isVerified}
                    hasToken={Boolean(options.token)}
                    verificationError={result.verificationError}
                />
            )}
            {isDecode && result.timing && (
                <p
                    role="status"
                    className={`font-medium ${result.timing.isActive ? 'text-success-700' : 'text-error-600'}`}
                >
                    {result.timing.message}
                </p>
            )}
            {!isDecode && result.error && <ErrorSlip>{result.error}</ErrorSlip>}
            {isDecode && !result.decodedHeader && result.verificationError && (
                <ErrorSlip>{result.verificationError}</ErrorSlip>
            )}
            {showParts ? (
                <TooltipProvider delayDuration={0}>
                    <TornPart
                        title="Header"
                        segment={header}
                        paper="bg-[#fdeee9]"
                        action={copyJson(result.decodedHeader)}
                    >
                        {result.decodedHeader && <Claims content={result.decodedHeader} />}
                    </TornPart>
                    <TornPart
                        title="Payload"
                        segment={payload}
                        paper="bg-[#e8f4fb]"
                        action={copyJson(result.decodedPayload)}
                    >
                        {result.decodedPayload && <Claims content={result.decodedPayload} />}
                    </TornPart>
                    <TornPart title="Signature" segment={signature} paper="bg-[#eef6e7]">
                        <p className="mt-2 text-gray-600">Made from the header, the payload and the key</p>
                    </TornPart>
                </TooltipProvider>
            ) : (
                !result.error &&
                !result.verificationError && (
                    <p className="text-gray-600">
                        {isDecode ? 'Paste a token to tear it into its parts' : 'The signed token appears here'}
                    </p>
                )
            )}
        </Leaf>
    );
}
