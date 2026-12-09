'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { MotionConfig } from 'motion/react';
import { FilePdf, Plus, SpinnerGap, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { cn } from '@/lib/utils';
import { useRedactPdf } from '../hooks/use-redact-pdf';
import { useWindowDrop } from '../hooks/use-window-drop';
import type { BoxColor, Method, Quality } from '../types';
import { ExportPanel } from './export-panel';
import { FindPanel } from './find-panel';
import { PageView } from './page-view';
import { ReviewPanel } from './review-panel';

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

function WhatItDoes() {
    return (
        <div className="space-y-2 text-sm text-gray-700">
            <h2 className="font-medium text-ink">What redaction does here</h2>
            <p>
                The text, pictures and drawings under each box are cut out of the file, not just covered, and the rest
                of the page stays selectable. Document details, bookmarks, attachments and scripts are removed too, and
                the result lists them. Afterwards the new file is opened again and searched for every redacted word.
            </p>
            <p>
                It does not catch what you do not mark: other copies of a name, text inside pictures you skip, or
                details someone could guess from what is left. Look through the result before you share it.
            </p>
        </div>
    );
}

export default function RedactPdfTool() {
    const api = useRedactPdf();
    const { doc, loading, loadError, open, close, boxes, undo, redo } = api;
    const [method, setMethod] = useState<Method>('remove');
    const [quality, setQuality] = useState<Quality>('200');
    const [color, setColor] = useState<BoxColor>('black');
    const [announcement, setAnnouncement] = useState('');
    // Opening another file or closing this one waits for a yes while there are boxes to lose.
    const [pending, setPending] = useState<{ file: File | null } | null>(null);
    const pageRef = useRef<HTMLDivElement>(null);
    const keepRef = useRef<HTMLButtonElement>(null);

    // Clear first, so the same message twice in a row is still read out.
    const announce = useCallback((message: string) => {
        setAnnouncement('');
        requestAnimationFrame(() => setAnnouncement(message));
    }, []);

    useEffect(() => {
        if (pending) keepRef.current?.focus();
    }, [pending]);

    const onDrop = useCallback(
        (files: File[]) => {
            const file = files[0];
            if (!file) return;
            if (files.length > 1 || !(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
                toast.error('Choose one PDF file. Other file types cannot be redacted here.');
                return;
            }
            if (doc && boxes.length > 0) setPending({ file });
            else void open(file);
        },
        [doc, boxes.length, open],
    );

    // The picker comes from react-dropzone; drops are taken anywhere in the window instead.
    const { getInputProps, open: browse } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        noDrag: true,
        noClick: true,
        noKeyboard: true,
    });
    const isDragActive = useWindowDrop(onDrop, !loading && !api.busy);

    useEffect(() => {
        if (!doc) return;
        const onKey = (event: KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || isTyping(event.target)) return;
            const key = event.key.toLowerCase();
            if (key === 'z') {
                event.preventDefault();
                if (event.shiftKey) redo();
                else undo();
            } else if (key === 'y') {
                event.preventDefault();
                redo();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [doc, undo, redo]);

    const goTo = (page: number, id?: string) => {
        api.setPageIndex(page);
        api.setSelectedId(id ?? null);
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        pageRef.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    };

    return (
        <MotionConfig reducedMotion="user">
            <div className="relative">
                <input {...getInputProps()} aria-label="Choose a PDF to redact" />
                <p className="sr-only" aria-live="polite">
                    {announcement}
                </p>

                {isDragActive && (
                    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-washi/80">
                        <p className="panel px-6 py-4 text-lg font-semibold text-ink">Drop the PDF to open it</p>
                    </div>
                )}

                {!doc ? (
                    <div className="mx-auto max-w-3xl space-y-4">
                        <StepHeading step={1}>Choose a PDF</StepHeading>
                        <div
                            className={cn(
                                'dropzone cursor-pointer px-6 py-12',
                                isDragActive && 'border-primary bg-primary-50',
                            )}
                            onClick={browse}
                        >
                            <div className="flex flex-col items-center gap-4 text-center">
                                <UploadSimple className="size-10 text-brand" weight="bold" aria-hidden="true" />
                                <p className="text-lg font-semibold text-ink">
                                    {loading ? 'Opening the PDF…' : 'Choose the PDF to redact'}
                                </p>
                                <p className="text-sm text-gray-600 pointer-coarse:hidden">
                                    Or drop it anywhere on this page
                                </p>
                                <Button
                                    size="lg"
                                    type="button"
                                    disabled={loading}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        browse();
                                    }}
                                >
                                    {loading ? (
                                        <SpinnerGap
                                            className="mr-2 size-4 animate-spin"
                                            weight="bold"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Plus className="mr-2 size-4" weight="bold" aria-hidden="true" />
                                    )}
                                    Choose PDF
                                </Button>
                            </div>
                        </div>
                        {loadError && (
                            <p role="alert" className="text-sm text-error-700">
                                {loadError}
                            </p>
                        )}
                        <DriveLinkImport onFile={(file) => void open(file)} disabled={loading} />
                        <div className="panel p-4 sm:p-5">
                            <WhatItDoes />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="flex min-w-0 items-center gap-2 text-sm text-gray-700">
                                <FilePdf className="size-5 shrink-0 text-gray-600" weight="bold" aria-hidden="true" />
                                <span className="truncate font-medium text-ink" title={doc.name}>
                                    {doc.name}
                                </span>
                                <span className="shrink-0 font-mono text-gray-600">
                                    {doc.pages.length} {doc.pages.length === 1 ? 'page' : 'pages'}
                                </span>
                            </p>
                            <Button variant="outline" onClick={browse} disabled={api.busy}>
                                Open another PDF
                            </Button>
                        </div>

                        {pending && (
                            <div role="alert" className="panel flex flex-wrap items-center justify-between gap-3 p-4">
                                <p className="text-sm text-ink">
                                    {pending.file ? `Open ${pending.file.name}?` : 'Close this PDF?'} The {boxes.length}{' '}
                                    {boxes.length === 1 ? 'box' : 'boxes'} on {doc.name} will be lost.
                                </p>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={() => {
                                            if (pending.file) void open(pending.file);
                                            else close();
                                            setPending(null);
                                        }}
                                    >
                                        {pending.file ? 'Open it' : 'Close it'}
                                    </Button>
                                    <Button ref={keepRef} variant="outline" onClick={() => setPending(null)}>
                                        Keep working
                                    </Button>
                                </div>
                            </div>
                        )}
                        {loadError && (
                            <p role="alert" className="text-sm text-error-700">
                                {loadError}
                            </p>
                        )}

                        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
                            <div className="lg:col-start-2 lg:row-start-1">
                                <FindPanel api={api} onFound={announce} />
                            </div>
                            <div
                                ref={pageRef}
                                className="scroll-mt-24 lg:sticky lg:top-24 lg:col-start-1 lg:row-span-2 lg:row-start-1"
                            >
                                <PageView api={api} color={color} onAnnounce={announce} />
                            </div>
                            <div className="space-y-4 lg:col-start-2 lg:row-start-2">
                                <ReviewPanel api={api} onGoTo={goTo} />
                                <ExportPanel
                                    api={api}
                                    method={method}
                                    onMethod={setMethod}
                                    quality={quality}
                                    onQuality={setQuality}
                                    color={color}
                                    onColor={setColor}
                                />
                                <details className="panel p-4 sm:p-5">
                                    <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-ink">
                                        What redaction does and does not cover
                                    </summary>
                                    <div className="pt-2">
                                        <WhatItDoes />
                                    </div>
                                </details>
                                <Button
                                    variant="ghost"
                                    className="w-full"
                                    onClick={() => {
                                        if (boxes.length > 0) setPending({ file: null });
                                        else close();
                                    }}
                                    disabled={api.busy}
                                >
                                    Close this PDF
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </MotionConfig>
    );
}
