'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowSquareOut, Check, Copy } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { isValidUrl } from '../lib/qr-utils';
import type { QrImageResult } from '../types';

function useCopy(text: string) {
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
            await navigator.clipboard.writeText(text);
            setCopied(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Could not copy to clipboard');
        }
    };

    return { copied, copy };
}

/** Copy the text, and open it when it is a web link. The likelier of the two is the primary one. */
export function QrActions({ text, primary = false }: { text: string; primary?: boolean }) {
    const { copied, copy } = useCopy(text);
    const link = isValidUrl(text);
    const Icon = copied ? Check : Copy;

    return (
        <div className="flex flex-wrap gap-2">
            {link && (
                <button
                    type="button"
                    className={primary ? 'btn-primary' : 'btn-secondary'}
                    onClick={() => window.open(text, '_blank', 'noopener,noreferrer')}
                >
                    <ArrowSquareOut weight="bold" className="size-4" aria-hidden="true" />
                    Open link
                </button>
            )}
            <button
                type="button"
                className={primary && !link ? 'btn-primary' : 'btn-secondary'}
                onClick={() => void copy()}
            >
                <Icon weight="bold" className="size-4" aria-hidden="true" />
                {copied ? 'Copied' : 'Copy'}
            </button>
        </div>
    );
}

/** The text found in one image of several. */
export function QrImageResultView({ result }: { result: QrImageResult }) {
    return (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <p className="line-clamp-2 min-w-0 flex-1 basis-40 font-mono text-[0.9375rem] break-all text-ink">
                {result.data}
            </p>
            <QrActions text={result.data} />
        </div>
    );
}

/** A single image, large, with what it says beside it. */
export function QrPicture({ file, result }: { file: File; result: QrImageResult }) {
    const attach = useCallback(
        (node: HTMLDivElement | null) => {
            if (!node) return;
            const url = URL.createObjectURL(file);
            node.style.backgroundImage = `url(${url})`;
            return () => URL.revokeObjectURL(url);
        },
        [file],
    );

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-2">
            <div
                ref={attach}
                role="img"
                aria-label={file.name}
                className="h-[24rem] bg-contain bg-center bg-no-repeat"
            />
            <div className="min-w-0 space-y-4">
                <h2 className="text-xl font-semibold text-ink">It says</h2>
                <p className="max-h-80 overflow-auto font-mono text-lg break-all text-ink">{result.data}</p>
                <QrActions text={result.data} primary />
            </div>
        </div>
    );
}
