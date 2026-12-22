'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { ImageToBase64Result } from '../types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Check, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { buildSnippets, formatBytes, SNIPPET_TYPES, type SnippetType } from '../lib/base64-utils';
import Image from 'next/image';
import { toast } from 'sonner';

const PREVIEW_CHARS = 4000;

interface Base64ResultProps {
    result: ImageToBase64Result;
    another: ReactNode;
}

export function Base64Result({ result, another }: Base64ResultProps) {
    const [copied, setCopied] = useState<SnippetType | null>(null);

    const handleCopy = async (type: SnippetType) => {
        try {
            await navigator.clipboard.writeText(await snippets[type].text());
            setCopied(type);
            setTimeout(() => setCopied(null), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
            toast.error('Could not copy this much text. Use Download instead.');
        }
    };

    const snippets = buildSnippets(result);
    const [previews, setPreviews] = useState<Partial<Record<SnippetType, string>>>({});

    useEffect(() => {
        let live = true;
        const parts = buildSnippets(result);
        for (const type of SNIPPET_TYPES) {
            const blob = parts[type];
            void blob
                .slice(0, PREVIEW_CHARS)
                .text()
                .then((head) => {
                    if (live)
                        setPreviews((prev) => ({ ...prev, [type]: blob.size > PREVIEW_CHARS ? `${head}…` : head }));
                });
        }
        return () => {
            live = false;
        };
    }, [result]);

    const handleDownload = (type: SnippetType) => {
        const url = URL.createObjectURL(snippets[type]);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${result.fileName.replace(/\.[^/.]+$/, '') || 'image'}-${type}.txt`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const facts = [
        ['File name', result.fileName],
        ['Format', result.mimeType.split('/')[1]],
        ['Size', formatBytes(result.fileSize)],
        ...(result.dimensions ? [['Dimensions', `${result.dimensions.width} × ${result.dimensions.height} px`]] : []),
    ];

    return (
        <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[19rem_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
                <div className="relative aspect-square">
                    <Image
                        src={result.previewUrl}
                        alt={`Preview of ${result.fileName}`}
                        fill
                        unoptimized
                        className="object-contain"
                    />
                </div>
                <dl className="divide-y divide-dashed divide-gray-300">
                    {facts.map(([term, value]) => (
                        <div key={term} className="flex justify-between gap-4 py-2">
                            <dt className="text-gray-600">{term}</dt>
                            <dd className="min-w-0 text-right font-medium text-ink [overflow-wrap:anywhere]">
                                {value}
                            </dd>
                        </div>
                    ))}
                </dl>
                {another}
            </div>

            <div className="min-w-0 space-y-4">
                <h2 className="text-xl font-semibold text-ink">
                    {formatBytes(result.fileSize)} became {result.base64.size.toLocaleString()} characters
                </h2>
                {result.base64.size > PREVIEW_CHARS && (
                    <p className="text-gray-600">
                        The box shows the first {PREVIEW_CHARS.toLocaleString()} characters. Copy and Download use the
                        full text
                    </p>
                )}
                <Tabs defaultValue="data-url">
                    <TabsList>
                        <TabsTrigger value="data-url">Data URL</TabsTrigger>
                        <TabsTrigger value="raw">Raw string</TabsTrigger>
                        <TabsTrigger value="html">HTML img</TabsTrigger>
                        <TabsTrigger value="css">CSS bg</TabsTrigger>
                    </TabsList>

                    {SNIPPET_TYPES.map((type) => (
                        <TabsContent key={type} value={type} className="space-y-4">
                            <div className="theme-fixed max-h-120 min-h-60 overflow-auto rounded-lg bg-ink p-4 font-mono text-[0.9375rem] leading-relaxed break-all text-gray-200 scrollbar-themed">
                                {previews[type] ?? ''}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                                <button type="button" className="btn-primary" onClick={() => handleCopy(type)}>
                                    {copied === type ? (
                                        <Check weight="bold" className="size-4" />
                                    ) : (
                                        <Copy weight="bold" className="size-4" />
                                    )}
                                    {copied === type ? 'Copied' : 'Copy snippet'}
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => handleDownload(type)}>
                                    <DownloadSimple weight="bold" className="size-4" />
                                    Download
                                </button>
                            </div>
                        </TabsContent>
                    ))}
                </Tabs>
            </div>
        </div>
    );
}
