'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatBytes, snippetFor } from '../lib/base64-utils';
import type { ImageToBase64Result, SnippetFormat } from '../types';

const FORMATS: { id: SnippetFormat; label: string }[] = [
    { id: 'data-url', label: 'Data URL' },
    { id: 'raw', label: 'Raw string' },
    { id: 'html', label: 'HTML img' },
    { id: 'css', label: 'CSS bg' },
];

/** A one-line summary of an encoded image and a copy button for each output format. */
export function Base64CopyButtons({ result }: { result: ImageToBase64Result }) {
    const [copied, setCopied] = useState<SnippetFormat | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        [],
    );

    const copy = async (format: SnippetFormat) => {
        try {
            await navigator.clipboard.writeText(snippetFor(result, format));
            setCopied(format);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(null), 2000);
        } catch {
            toast.error('Could not copy to clipboard');
        }
    };

    const { dimensions } = result;
    return (
        <div className="min-w-0 space-y-2">
            <p className="text-xs text-gray-600">
                {result.mimeType.split('/')[1]}
                {dimensions ? ` · ${dimensions.width} × ${dimensions.height} px` : ''} · {formatBytes(result.fileSize)}{' '}
                → {result.dataUrl.length.toLocaleString()} characters
            </p>
            <div className="flex flex-wrap gap-1.5">
                {FORMATS.map(({ id, label }) => (
                    <Button
                        key={id}
                        size="sm"
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => void copy(id)}
                    >
                        {copied === id ? (
                            <Check weight="duotone" className="w-3.5 h-3.5 mr-1.5" />
                        ) : (
                            <Copy weight="duotone" className="w-3.5 h-3.5 mr-1.5" />
                        )}
                        {copied === id ? 'Copied' : label}
                    </Button>
                ))}
            </div>
        </div>
    );
}
