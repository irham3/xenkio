'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowSquareOut, Check, Copy } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isValidUrl } from '../lib/qr-utils';
import type { QrImageResult } from '../types';

/** The text found in one image, with a copy button and, for web links, an open button. */
export function QrImageResultView({ result }: { result: QrImageResult }) {
    const [copied, setCopied] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        [],
    );

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(result.data);
            setCopied(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Could not copy to clipboard');
        }
    };

    return (
        <div className="flex min-w-0 flex-1 items-center gap-2">
            <p className="line-clamp-2 min-w-0 flex-1 break-all font-mono text-xs text-ink" title={result.data}>
                {result.data}
            </p>
            <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => void copy()}>
                {copied ? (
                    <Check weight="duotone" className="w-3.5 h-3.5 mr-1.5" />
                ) : (
                    <Copy weight="duotone" className="w-3.5 h-3.5 mr-1.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
            </Button>
            {isValidUrl(result.data) && (
                <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => window.open(result.data, '_blank', 'noopener,noreferrer')}
                >
                    <ArrowSquareOut weight="duotone" className="w-3.5 h-3.5 mr-1.5" />
                    Open
                </Button>
            )}
        </div>
    );
}
