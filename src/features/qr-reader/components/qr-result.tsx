'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { QrReaderResult } from '../types';
import { Button } from '@/components/ui/button';
import {
    Copy,
    Check,
    ArrowSquareOut,
    ArrowsClockwise,
    Trash,
    Globe,
    FileText,
    Calendar,
    Info,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { isValidUrl } from '../lib/qr-utils';
import Image from 'next/image';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface QrResultProps {
    result: QrReaderResult;
    onClear: () => void;
    onRescan: () => void;
}

export function QrResult({ result, onClear, onRescan }: QrResultProps) {
    const [copied, setCopied] = useState(false);
    const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isUrl = isValidUrl(result.data);

    useEffect(
        () => () => {
            if (copiedTimer.current) clearTimeout(copiedTimer.current);
        },
        [],
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(result.data);
            setCopied(true);
            if (copiedTimer.current) clearTimeout(copiedTimer.current);
            copiedTimer.current = setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
            toast.error('Could not copy to clipboard');
        }
    };

    const formatDate = (timestamp: number) => {
        return new Intl.DateTimeFormat('en-US', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(new Date(timestamp));
    };

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return 'Unknown size';
        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unitIndex = 0;
        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }
        return `${size.toFixed(1)} ${units[unitIndex]}`;
    };

    return (
        <div className="w-full max-w-3xl mx-auto">
            <div className="panel overflow-hidden p-5 space-y-6 sm:p-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-1">
                    <div className="flex items-center gap-4">
                        <div
                            className={cn(
                                'w-12 h-12 rounded-2xl flex items-center justify-center transition-colors',
                                isUrl ? 'bg-primary-50 text-primary-600' : 'bg-gray-50 text-gray-600',
                            )}
                        >
                            {isUrl ? (
                                <Globe className="w-6 h-6" weight="duotone" />
                            ) : (
                                <FileText className="w-6 h-6" weight="duotone" />
                            )}
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-xl font-semibold text-ink">Scanned result</h2>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600 font-medium">
                                <div className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5" weight="duotone" />
                                    <span>{formatDate(result.timestamp)}</span>
                                </div>
                                <span className="hidden sm:inline opacity-50">•</span>
                                <div className="flex items-center gap-1.5">
                                    <span className="px-2 py-0.5 bg-gray-100 rounded text-gray-700 font-mono text-xs">
                                        {result.type}
                                    </span>
                                </div>
                                {result.fileName && (
                                    <>
                                        <span className="opacity-50">•</span>
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <div className="flex items-center gap-1.5 cursor-help group transition-colors hover:text-gray-600">
                                                        <Info className="w-3.5 h-3.5" weight="duotone" />
                                                        <span className="max-w-[120px] truncate underline decoration-dotted underline-offset-2">
                                                            {result.fileName}
                                                        </span>
                                                        <span className="opacity-70">
                                                            ({formatFileSize(result.fileSize)})
                                                        </span>
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent className="bg-solid border-ink text-white p-3 rounded-xl">
                                                    <div className="space-y-1">
                                                        <p className="font-semibold text-xs text-gray-300">
                                                            File details
                                                        </p>
                                                        <p className="text-sm font-medium">{result.fileName}</p>
                                                        <p className="text-xs text-gray-300">
                                                            {formatFileSize(result.fileSize)}
                                                        </p>
                                                    </div>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" onClick={onRescan} className="cursor-pointer">
                            <ArrowsClockwise className="w-4 h-4 mr-2" weight="duotone" />
                            Scan another
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onClear}
                            className="h-11 text-gray-600 hover:text-error-600 hover:bg-error-50 cursor-pointer"
                        >
                            <Trash className="w-4 h-4 mr-2" weight="duotone" />
                            Clear
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {result.imageUrl && (
                        <div className="md:col-span-4 space-y-3">
                            <p className="text-xs font-semibold text-gray-600 pl-1">Source image</p>
                            <div className="aspect-square relative rounded-xl bg-washi border border-gray-200 overflow-hidden">
                                <Image
                                    src={result.imageUrl}
                                    alt="Uploaded QR Code"
                                    fill
                                    className="object-contain p-4 transition-transform duration-500"
                                />
                            </div>
                        </div>
                    )}

                    <div className={cn('space-y-3', result.imageUrl ? 'md:col-span-8' : 'md:col-span-12')}>
                        <p className="text-xs font-semibold text-gray-600 pl-1">Decoded data</p>
                        <div className="relative group/text">
                            <div className="absolute top-3 right-3 z-10 opacity-100 sm:opacity-0 sm:group-hover/text:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-200">
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={handleCopy}
                                    className={cn(
                                        'border border-gray-200 cursor-pointer',
                                        copied
                                            ? 'bg-affirm text-white border-success-600 hover:bg-affirm hover:text-white'
                                            : 'bg-surface hover:bg-washi-deep text-ink',
                                    )}
                                >
                                    {copied ? (
                                        <Check className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                    )}
                                    {copied ? 'Copied' : 'Copy result'}
                                </Button>
                            </div>

                            <div className="w-full min-h-50 max-h-80 p-6 pt-16 rounded-xl theme-fixed bg-ink font-mono text-sm leading-relaxed text-gray-100 break-all overflow-auto scrollbar-themed">
                                {result.data}
                            </div>
                        </div>
                    </div>
                </div>

                {isUrl && (
                    <div className="flex justify-end pt-2">
                        <Button
                            size="lg"
                            className="w-full sm:w-auto cursor-pointer"
                            onClick={() => window.open(result.data, '_blank', 'noopener,noreferrer')}
                        >
                            <ArrowSquareOut className="w-4 h-4 mr-2" weight="duotone" />
                            Open link
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
