'use client';

import { useEffect, useRef, useState } from 'react';
import { CircleNotch } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { CompareViewMode, PageDiffResult, RenderedPage } from '../types';

interface ComparisonViewProps {
    viewMode: CompareViewMode;
    opacity: number;
    currentPage: number;
    diffPage: PageDiffResult | null;
    getRenderedPage: (side: 'a' | 'b', page: number, signal: AbortSignal) => Promise<RenderedPage | null>;
}

export function ComparisonView({
    viewMode,
    opacity,
    currentPage,
    diffPage,
    getRenderedPage,
}: ComparisonViewProps) {
    const [pageA, setPageA] = useState<RenderedPage | null>(null);
    const [pageB, setPageB] = useState<RenderedPage | null>(null);
    const [loadedPage, setLoadedPage] = useState<number | null>(null);
    const [failedPage, setFailedPage] = useState<number | null>(null);

    const canvasARef = useRef<HTMLCanvasElement>(null);
    const canvasBRef = useRef<HTMLCanvasElement>(null);

    // Derive loading state: pages haven't loaded yet for the current page
    const loading = loadedPage !== currentPage;

    useEffect(() => {
        const controller = new AbortController();

        async function loadPages() {
            const [a, b] = await Promise.all([
                getRenderedPage('a', currentPage, controller.signal),
                getRenderedPage('b', currentPage, controller.signal),
            ]);
            if (controller.signal.aborted) return;
            setPageA(a);
            setPageB(b);
            setFailedPage(null);
            setLoadedPage(currentPage);
        }

        loadPages().catch((error: unknown) => {
            if (controller.signal.aborted) return;
            console.error(error);
            setFailedPage(currentPage);
            setLoadedPage(currentPage);
        });

        return () => controller.abort();
    }, [currentPage, getRenderedPage]);

    // Redraw when the target canvas changes across view mode switches.
    useEffect(() => {
        if (!pageA || !canvasARef.current) return;
        const canvas = canvasARef.current;
        canvas.width = pageA.width;
        canvas.height = pageA.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.putImageData(pageA.imageData, 0, 0);
    }, [pageA, viewMode]);

    // Redraw when the target canvas changes across view mode switches.
    useEffect(() => {
        if (!pageB || !canvasBRef.current) return;
        const canvas = canvasBRef.current;
        canvas.width = pageB.width;
        canvas.height = pageB.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.putImageData(pageB.imageData, 0, 0);
    }, [pageB, viewMode]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-100 text-gray-500">
                <CircleNotch className="w-10 h-10 animate-spin mb-4 text-primary"  weight="duotone"/>
                <p className="text-sm font-medium">Loading page…</p>
            </div>
        );
    }

    if (failedPage === currentPage) {
        return (
            <p role="alert" className="min-h-100 flex items-center justify-center text-sm font-medium text-error-600">
                This page could not be rendered.
            </p>
        );
    }

    if (viewMode === 'ghost') {
        // Both pages keep their own proportions inside a frame that fits the larger one.
        const frameWidth = Math.max(pageA?.width ?? 0, pageB?.width ?? 0);
        const frameHeight = Math.max(pageA?.height ?? 0, pageB?.height ?? 0);
        const sizeInFrame = (page: RenderedPage) => ({
            width: `${(page.width / frameWidth) * 100}%`,
            height: `${(page.height / frameHeight) * 100}%`,
        });

        return (
            <div className="flex flex-col items-center gap-4">
                <div
                    className="panel relative w-full overflow-hidden"
                    style={{ maxWidth: frameWidth, aspectRatio: `${frameWidth} / ${frameHeight}` }}
                >
                    {pageA && (
                        <canvas
                            ref={canvasARef}
                            role="img"
                            aria-label={`Version A, page ${currentPage}`}
                            className="absolute top-0 left-0"
                            style={{ ...sizeInFrame(pageA), opacity: pageB ? 1 : 1 - opacity }}
                        />
                    )}
                    {pageB && (
                        <canvas
                            ref={canvasBRef}
                            role="img"
                            aria-label={`Version B, page ${currentPage}`}
                            className="absolute top-0 left-0"
                            style={{ ...sizeInFrame(pageB), opacity }}
                        />
                    )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-gray-600">
                    <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-primary-200 border border-primary-300 inline-block" />
                        Version A (base)
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-orange-200 border border-orange-300 inline-block" />
                        Version B (overlay {Math.round(opacity * 100)}%)
                    </div>
                </div>
            </div>
        );
    }

    if (viewMode === 'diff' && diffPage) {
        return (
            <div className="flex flex-col items-center gap-4">
                <div className="relative inline-block rounded-xl overflow-hidden border border-gray-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={diffPage.diffUrl}
                        alt={`Pixel diff for page ${currentPage}`}
                        className="block max-w-full"
                    />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-gray-600">
                    <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-red-600 inline-block" />
                        Changed pixels
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-gray-300 inline-block" />
                        Unchanged pixels
                    </div>
                </div>
            </div>
        );
    }

    if (viewMode === 'sidebyside') {
        return (
            <div className="flex flex-col items-center gap-4">
                <div
                    className={cn(
                        'grid gap-4 w-full',
                        pageA && pageB ? 'grid-cols-2' : 'grid-cols-1'
                    )}
                >
                    {pageA && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-center text-primary-700 bg-primary-50 py-1 rounded-xl">
                                Version A
                            </p>
                            <div className="overflow-hidden rounded-xl border border-primary-200">
                                <canvas
                                    ref={canvasARef}
                                    role="img"
                                    aria-label={`Version A, page ${currentPage}`}
                                    className="block w-full"
                                />
                            </div>
                        </div>
                    )}
                    {pageB && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-center text-orange-700 bg-orange-50 py-1 rounded-xl">
                                Version B
                            </p>
                            <div className="overflow-hidden rounded-xl border border-orange-200">
                                <canvas
                                    ref={canvasBRef}
                                    role="img"
                                    aria-label={`Version B, page ${currentPage}`}
                                    className="block w-full"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return null;
}
