'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef } from 'react';
import { CHECKERBOARD } from '@/components/tools/compare-view';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useBackgroundEditor } from '../hooks/use-background-editor';
import { BackgroundPanel } from './background-panel';
import { EditorHeader } from './editor-header';
import { FixPanel } from './fix-panel';
import { MarkLayer } from './mark-layer';

interface BackgroundEditorProps {
    originalUrl: string;
    resultUrl: string;
    onSave: (blob: Blob) => void;
    onCancel: () => void;
}

export function BackgroundEditor({ originalUrl, resultUrl, onSave, onCancel }: BackgroundEditorProps) {
    const editor = useBackgroundEditor({ originalUrl, resultUrl, onSave });
    const { canvasRef, frameRef, size, view, activeTab, setActiveTab, tool, brush, flaws, preview, comparing } = editor;
    const isFixing = activeTab === 'fix';
    const dialog = useRef<HTMLDivElement>(null);

    // The page behind must not scroll or take the keyboard while the editor covers it.
    useEffect(() => {
        const before = document.activeElement;
        const { overflow } = document.documentElement.style;
        document.documentElement.style.overflow = 'hidden';
        dialog.current?.focus();
        return () => {
            document.documentElement.style.overflow = overflow;
            if (before instanceof HTMLElement) before.focus();
        };
    }, []);

    const { selection } = editor.object;
    const marks = useMemo(() => {
        if (preview) return [{ mask: preview.mask, kind: preview.mode }];
        if (!flaws) return [];
        return [
            { mask: flaws.missing, kind: 'restore' as const },
            { mask: flaws.leftover, kind: 'erase' as const },
        ];
    }, [preview, flaws]);
    const selected = useMemo(() => (selection ? [{ mask: selection, kind: 'restore' as const }] : []), [selection]);

    const showPhoto =
        isFixing &&
        ((tool === 'brush' && brush.mode === 'restore') || (tool === 'click' && editor.click.mode === 'restore'));
    const cursor = view.spaceHeld ? 'grab' : !isFixing ? 'default' : tool === 'brush' ? 'none' : 'crosshair';

    return (
        <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Edit cut-out"
            tabIndex={-1}
            className="fixed inset-0 z-50 flex flex-col bg-washi outline-none"
        >
            <EditorHeader editor={editor} onCancel={onCancel} />
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <div
                    ref={frameRef}
                    data-lenis-prevent
                    className="flex min-h-0 min-w-0 flex-1 touch-none overflow-auto bg-washi-deep select-none"
                    style={{ cursor }}
                    {...view.pointerHandlers}
                    onPointerLeave={() => {
                        view.pointerHandlers.onPointerLeave();
                        editor.clearPreview();
                    }}
                >
                    <div
                        className="relative m-auto shrink-0 shadow-medium"
                        style={{
                            ...CHECKERBOARD,
                            width: size ? size.width * view.zoom : 0,
                            height: size ? size.height * view.zoom : 0,
                        }}
                    >
                        <div className="absolute inset-0" style={editor.backgroundStyle} />
                        {showPhoto && <Image src={originalUrl} alt="" fill unoptimized className="opacity-30" />}
                        <canvas
                            ref={canvasRef}
                            aria-label="The cut-out"
                            role="img"
                            className={cn('absolute inset-0 size-full', comparing && 'invisible')}
                        />
                        {comparing && (
                            <Image src={originalUrl} alt="The original photo" fill unoptimized draggable={false} />
                        )}
                        {isFixing && !comparing && editor.guideSize && tool === 'click' && (
                            <MarkLayer {...editor.guideSize} marks={marks} />
                        )}
                        {isFixing && !comparing && size && tool === 'object' && (
                            <MarkLayer {...size} marks={selected} />
                        )}
                    </div>
                    {editor.failed && (
                        <p role="alert" className="m-auto p-6 font-medium text-error-600">
                            {editor.failed}. Close the editor and add the picture again.
                        </p>
                    )}
                </div>

                <aside
                    data-lenis-prevent
                    className="max-h-[46vh] shrink-0 overflow-y-auto border-t border-gray-200 bg-surface p-4 sm:p-5 lg:max-h-none lg:w-[22rem] lg:border-t-0 lg:border-l"
                >
                    <Tabs value={activeTab} onValueChange={(tab) => setActiveTab(tab === 'fix' ? 'fix' : 'background')}>
                        <TabsList className="mb-4">
                            <TabsTrigger value="fix">Fix cut-out</TabsTrigger>
                            <TabsTrigger value="background">Background</TabsTrigger>
                        </TabsList>
                        <TabsContent value="fix">
                            <FixPanel editor={editor} />
                        </TabsContent>
                        <TabsContent value="background">
                            <BackgroundPanel background={editor.background} />
                        </TabsContent>
                    </Tabs>
                </aside>
            </div>
            {view.cursor && isFixing && tool === 'brush' && !view.spaceHeld && (
                <span
                    aria-hidden
                    className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
                    style={{ left: view.cursor.x, top: view.cursor.y, width: brush.pixels, height: brush.pixels }}
                />
            )}
        </div>
    );
}
