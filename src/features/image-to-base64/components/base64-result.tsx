'use client';

import { useEffect, useState } from 'react';
import { ImageToBase64Result } from '../types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Copy,
    Check,
    DownloadSimple,
    ImageSquare as PhosphorImage,
    CodeSimple,
    Trash,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { buildSnippets, formatBytes, SNIPPET_TYPES, type SnippetType } from '../lib/base64-utils';
import Image from 'next/image';
import { toast } from 'sonner';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const PREVIEW_CHARS = 4000;

interface Base64ResultProps {
    result: ImageToBase64Result;
    onClear: () => void;
}

export function Base64Result({ result, onClear }: Base64ResultProps) {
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

    return (
        <TooltipProvider>
            <div className="w-full space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Preview and Info */}
                    <div className="lg:col-span-5 lg:sticky lg:top-24 h-fit space-y-6">
                        <div className="panel overflow-hidden p-6 space-y-6">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                                    <PhosphorImage weight="duotone" className="w-4 h-4 text-primary-700" />
                                    Preview
                                </h2>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onClear}
                                    aria-label="Clear image"
                                    className="h-11 text-gray-600 hover:text-error-600 hover:bg-error-50 cursor-pointer"
                                >
                                    <Trash weight="duotone" className="w-3.5 h-3.5 mr-1.5" />
                                    Clear
                                </Button>
                            </div>

                            <div className="aspect-square relative rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden">
                                <Image
                                    src={result.previewUrl}
                                    alt={`Preview of ${result.fileName}`}
                                    fill
                                    unoptimized
                                    className="object-contain p-4"
                                />
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between text-xs border-b border-gray-200 pb-3">
                                    <span className="text-gray-600">File name</span>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <span className="font-semibold text-ink truncate max-w-[150px] cursor-help">
                                                {result.fileName}
                                            </span>
                                        </TooltipTrigger>
                                        <TooltipContent side="top">
                                            <p className="max-w-xs break-all">{result.fileName}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                                <div className="flex items-center justify-between text-xs border-b border-gray-200 pb-3">
                                    <span className="text-gray-600">Format</span>
                                    <span className="font-semibold text-ink">{result.mimeType.split('/')[1]}</span>
                                </div>
                                <div className="flex items-center justify-between text-xs border-b border-gray-200 pb-3">
                                    <span className="text-gray-600">Size</span>
                                    <span className="font-semibold text-ink tabular-nums">
                                        {formatBytes(result.fileSize)}
                                    </span>
                                </div>
                                {result.dimensions && (
                                    <div className="flex items-center justify-between text-xs border-b border-gray-200 pb-3">
                                        <span className="text-gray-600">Dimensions</span>
                                        <span className="font-semibold text-ink tabular-nums">
                                            {result.dimensions.width} × {result.dimensions.height} px
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Base64 Outputs */}
                    <div className="lg:col-span-7 space-y-6">
                        <div className="panel overflow-hidden flex flex-col h-full">
                            <div className="p-6 border-b border-gray-200">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                                        <CodeSimple weight="duotone" className="w-4 h-4 text-primary-700" />
                                        Encoded output
                                    </h2>
                                    <span className="text-xs font-medium font-mono text-gray-700 bg-washi-deep px-2.5 py-1 rounded-full w-fit">
                                        {result.base64.size.toLocaleString()} characters
                                    </span>
                                </div>
                                {result.base64.size > PREVIEW_CHARS && (
                                    <p className="mt-3 text-xs text-gray-600">
                                        The box shows the first {PREVIEW_CHARS.toLocaleString()} characters. Copy and
                                        Download use the full text.
                                    </p>
                                )}
                            </div>

                            <div className="flex-1 p-4 sm:p-6">
                                <Tabs defaultValue="data-url" className="w-full h-full flex flex-col">
                                    <TabsList className="grid w-full grid-cols-4 mb-6">
                                        <TabsTrigger
                                            value="data-url"
                                            className="cursor-pointer px-1 text-xs sm:text-sm"
                                        >
                                            Data URL
                                        </TabsTrigger>
                                        <TabsTrigger value="raw" className="cursor-pointer px-1 text-xs sm:text-sm">
                                            Raw string
                                        </TabsTrigger>
                                        <TabsTrigger value="html" className="cursor-pointer px-1 text-xs sm:text-sm">
                                            HTML img
                                        </TabsTrigger>
                                        <TabsTrigger value="css" className="cursor-pointer px-1 text-xs sm:text-sm">
                                            CSS bg
                                        </TabsTrigger>
                                    </TabsList>

                                    {SNIPPET_TYPES.map((type) => (
                                        <TabsContent key={type} value={type} className="flex-1 mt-0">
                                            <div className="relative group h-full min-h-[300px]">
                                                <div className="absolute top-3 right-3 z-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() => handleDownload(type)}
                                                        className="mr-2 border border-gray-200 bg-surface hover:bg-washi-deep text-ink cursor-pointer"
                                                    >
                                                        <DownloadSimple weight="duotone" className="w-4 h-4 mr-2" />
                                                        Download
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() => handleCopy(type)}
                                                        className={cn(
                                                            'border border-gray-200 cursor-pointer',
                                                            copied === type
                                                                ? 'bg-affirm text-white border-success-600 hover:bg-affirm hover:text-white'
                                                                : 'bg-surface hover:bg-washi-deep text-ink',
                                                        )}
                                                    >
                                                        {copied === type ? (
                                                            <Check weight="duotone" className="w-4 h-4 mr-2" />
                                                        ) : (
                                                            <Copy weight="duotone" className="w-4 h-4 mr-2" />
                                                        )}
                                                        {copied === type ? 'Copied' : 'Copy snippet'}
                                                    </Button>
                                                </div>

                                                <div className="w-full min-h-75 max-h-120 p-5 pt-16 rounded-2xl theme-fixed bg-ink font-mono text-xs leading-relaxed text-gray-200 overflow-auto scrollbar-themed break-all">
                                                    {previews[type] ?? ''}
                                                </div>
                                            </div>
                                        </TabsContent>
                                    ))}
                                </Tabs>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </TooltipProvider>
    );
}
