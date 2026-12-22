'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { MotionConfig } from 'motion/react';
import { toast } from 'sonner';
import { Fold } from '@/components/shared/fold';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { useRedactPdf } from '../hooks/use-redact-pdf';
import { useWindowDrop } from '@/hooks/use-window-drop';
import type { BoxColor, Method, Quality } from '../types';
import { ExportPanel } from './export-panel';
import { FindPanel } from './find-panel';
import { PageView } from './page-view';
import { RedactScene } from './redact-scene';
import { ReviewPanel } from './review-panel';

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

function WhatItDoes() {
    return (
        <div className="max-w-[70ch] space-y-3 text-gray-700">
            <h2 className="text-xl font-semibold text-ink">What redaction does here</h2>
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
    const { doc, loading, loadError, open, boxes, undo, redo } = api;
    const [method, setMethod] = useState<Method>('remove');
    const [quality, setQuality] = useState<Quality>('200');
    const [color, setColor] = useState<BoxColor>('black');
    const [announcement, setAnnouncement] = useState('');
    // Opening another file waits for a yes while there are boxes to lose.
    const [pending, setPending] = useState<File | null>(null);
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
            if (doc && boxes.length > 0) setPending(file);
            else void open(file);
        },
        [doc, boxes.length, open],
    );

    // The picker comes from react-dropzone; drops are taken anywhere in the window instead.
    const dropzone = useDropzone({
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
                <p className="sr-only" aria-live="polite">
                    {announcement}
                </p>

                {isDragActive && (
                    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-washi/80">
                        <p className="panel px-6 py-4 text-lg font-semibold text-ink">Drop the PDF to open it</p>
                    </div>
                )}

                {!doc ? (
                    <div className="space-y-4">
                        <StartSheet
                            dropzone={dropzone}
                            title="Drop a PDF here"
                            hint="Mark words or areas and they are cut out of the file"
                            action={loading ? 'Opening the PDF' : 'Choose a PDF'}
                            disabled={loading}
                            inputLabel="Choose a PDF to redact"
                            onFiles={onDrop}
                            sample={{ label: 'Try a sample contract', files: ['contract'] }}
                            scene={<RedactScene />}
                        />
                        {loadError && (
                            <p role="alert" className="text-error-600">
                                {loadError}
                            </p>
                        )}
                        <div className="mt-10 border-t border-dashed border-gray-300 pt-8">
                            <WhatItDoes />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="break-words text-ink">
                            <span className="text-xl font-semibold">{doc.name}</span>{' '}
                            <span className="text-gray-600">
                                {doc.pages.length} {doc.pages.length === 1 ? 'page' : 'pages'}
                            </span>
                        </p>

                        {pending && (
                            <div role="alert" className="panel flex flex-wrap items-center justify-between gap-3 p-4">
                                <p className="text-ink">
                                    Open {pending.name}? The {boxes.length} {boxes.length === 1 ? 'box' : 'boxes'} on{' '}
                                    {doc.name} will be lost.
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={() => {
                                            void open(pending);
                                            setPending(null);
                                        }}
                                    >
                                        Open it
                                    </button>
                                    <button
                                        ref={keepRef}
                                        type="button"
                                        className="btn-secondary"
                                        onClick={() => setPending(null)}
                                    >
                                        Keep working
                                    </button>
                                </div>
                            </div>
                        )}
                        {loadError && (
                            <p role="alert" className="text-error-600">
                                {loadError}
                            </p>
                        )}

                        <div className="grid grid-cols-1 items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_22rem]">
                            <div className="min-[54rem]:col-start-2 min-[54rem]:row-start-1">
                                <FindPanel api={api} onFound={announce} />
                            </div>
                            <div
                                ref={pageRef}
                                className="min-w-0 scroll-mt-24 min-[54rem]:sticky min-[54rem]:top-24 min-[54rem]:col-start-1 min-[54rem]:row-span-2 min-[54rem]:row-start-1"
                            >
                                <PageView api={api} color={color} onAnnounce={announce} />
                            </div>
                            <div className="space-y-5 min-[54rem]:col-start-2 min-[54rem]:row-start-2">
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
                                <Fold label="What redaction does and does not cover">
                                    <div className="pb-4">
                                        <WhatItDoes />
                                    </div>
                                </Fold>
                                <AddFiles dropzone={dropzone} label="Choose another PDF" disabled={api.busy} />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </MotionConfig>
    );
}
