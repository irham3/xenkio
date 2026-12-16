'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, DownloadSimple, Trash, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { downloadAll } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { handOff } from '@/lib/file-handoff';
import { cn } from '@/lib/utils';
import type { Mode } from '../lib/enhance';
import { openPage, renderPage, toPdf, type ScanPage } from '../lib/scan';
import { CornerEditor } from './corner-editor';

const MODES: { value: Mode; label: string }[] = [
    { value: 'colour', label: 'Colour' },
    { value: 'grey', label: 'Greyscale' },
    { value: 'bw', label: 'Black and white' },
];
const PREVIEW_SIDE = 1000;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function DocumentScanner() {
    const router = useRouter();
    const [pages, setPages] = useState<ScanPage[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [mode, setMode] = useState<Mode>('colour');
    const [preview, setPreview] = useState<string | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const urls = useRef(new Set<string>());

    const index = pages.findIndex((page) => page.id === selected);
    const page = pages[index];

    useEffect(() => {
        const made = urls.current;
        return () => made.forEach((url) => URL.revokeObjectURL(url));
    }, []);

    useEffect(() => {
        if (!page) return;
        let url = '';
        let stale = false;
        // A short wait, so dragging a corner does not flatten the page on every move
        const timer = window.setTimeout(async () => {
            try {
                const blob = await renderPage(page, mode, PREVIEW_SIDE);
                if (stale) return;
                url = URL.createObjectURL(blob);
                setPreview(url);
            } catch (failure) {
                setError(message(failure));
            }
        }, 250);
        return () => {
            stale = true;
            window.clearTimeout(timer);
            URL.revokeObjectURL(url);
        };
    }, [page, mode]);

    const add = async (files: File[]) => {
        setError(null);
        setBusy('Reading photos…');
        for (const file of files) {
            try {
                const opened = await openPage(file);
                urls.current.add(opened.url);
                setPages((all) => [...all, opened]);
                setSelected((current) => current ?? opened.id);
            } catch {
                setError(`${file.name} could not be read as a photo.`);
            }
        }
        setBusy(null);
    };

    const work = async (label: string, job: () => Promise<void>) => {
        setError(null);
        setBusy(label);
        try {
            await job();
        } catch (failure) {
            setError(message(failure));
        }
        setBusy(null);
    };

    const createPdf = () =>
        work('Making the PDF…', async () => {
            await downloadAll([{ name: 'scan.pdf', blob: await toPdf(pages, mode) }], 'scan.pdf');
        });

    const readText = () =>
        work('Preparing the page…', async () => {
            const blob = await renderPage(page, mode);
            const name = `scan-page-${index + 1}.${mode === 'bw' ? 'png' : 'jpg'}`;
            handOff(new File([blob], name, { type: blob.type }), '/tools/image-to-text');
            router.push('/tools/image-to-text');
        });

    const remove = () => {
        URL.revokeObjectURL(page.url);
        const rest = pages.filter((item) => item.id !== page.id);
        setPages(rest);
        setSelected(rest[Math.min(index, rest.length - 1)]?.id ?? null);
    };

    const shift = (by: number) => {
        const next = [...pages];
        [next[index], next[index + by]] = [next[index + by], next[index]];
        setPages(next);
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => void add(files),
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.heic', '.bmp'] },
    });

    return (
        <div className="w-full space-y-5">
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer text-center',
                    page ? 'p-6' : 'p-8 sm:p-16',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} id="scan-files" aria-label="Choose photos of pages" />
                {!page && <UploadSimple className="mx-auto mb-3 size-8 text-brand" weight="bold" />}
                <p className="text-base font-semibold text-gray-700">
                    {page ? 'Add more pages' : 'Drop photos of your pages or click to choose'}
                </p>
                <p className="text-sm text-gray-600">A page on a darker surface is found by itself.</p>
                <DriveLinkImport onFile={(file) => void add([file])} />
            </div>

            <p role="status" className="sr-only">
                {busy}
            </p>
            {error && (
                <p role="alert" className="panel p-4 text-sm font-medium text-error-600">
                    {error}
                </p>
            )}

            {page && (
                <>
                    <div className="panel space-y-4 p-4 sm:p-5">
                        <ol className="flex gap-2 overflow-x-auto pb-1" aria-label="Pages">
                            {pages.map((item, i) => (
                                <li key={item.id} className="shrink-0">
                                    <button
                                        type="button"
                                        aria-current={item.id === page.id}
                                        aria-label={`Page ${i + 1}`}
                                        className={cn(
                                            'rounded-lg border-2 p-1',
                                            item.id === page.id ? 'border-primary' : 'border-gray-200',
                                        )}
                                        onClick={() => setSelected(item.id)}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL */}
                                        <img src={item.url} alt="" className="size-16 object-cover" />
                                    </button>
                                </li>
                            ))}
                        </ol>
                        <div className="flex flex-wrap items-end gap-3">
                            <label className="mr-auto block space-y-1 text-sm font-semibold text-ink">
                                Look
                                <select
                                    className="field h-11 px-3 font-normal"
                                    value={mode}
                                    onChange={(event) => setMode(event.target.value as Mode)}
                                >
                                    {MODES.map((item) => (
                                        <option key={item.value} value={item.value}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button
                                type="button"
                                className="btn-secondary text-sm"
                                aria-label="Move page earlier"
                                disabled={index === 0}
                                onClick={() => shift(-1)}
                            >
                                <ArrowLeft className="size-4" weight="bold" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                className="btn-secondary text-sm"
                                aria-label="Move page later"
                                disabled={index === pages.length - 1}
                                onClick={() => shift(1)}
                            >
                                <ArrowRight className="size-4" weight="bold" aria-hidden="true" />
                            </button>
                            <button type="button" className="btn-secondary text-sm" onClick={remove}>
                                <Trash className="size-4" weight="bold" aria-hidden="true" />
                                Remove page
                            </button>
                            <button
                                type="button"
                                className="btn-secondary text-sm"
                                disabled={Boolean(busy)}
                                onClick={() => void readText()}
                            >
                                Read this page’s text
                            </button>
                            <button
                                type="button"
                                className="btn-primary text-sm"
                                disabled={Boolean(busy)}
                                onClick={() => void createPdf()}
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                {busy ?? `Download PDF (${pages.length} ${pages.length === 1 ? 'page' : 'pages'})`}
                            </button>
                        </div>
                    </div>
                    <div className="grid items-start gap-5 lg:grid-cols-2">
                        <figure className="panel space-y-3 p-4">
                            <figcaption className="text-sm">
                                <span className="font-semibold text-ink">Corners</span>{' '}
                                <span className="text-gray-600">
                                    {page.found ? 'Drag them if they are off.' : 'No page found: drag them into place.'}
                                </span>
                            </figcaption>
                            <CornerEditor
                                page={page}
                                onChange={(corners) =>
                                    setPages((all) =>
                                        all.map((item) => (item.id === page.id ? { ...item, corners } : item)),
                                    )
                                }
                            />
                        </figure>
                        <figure className="panel space-y-3 p-4">
                            <figcaption className="text-sm font-semibold text-ink">Result</figcaption>
                            {preview && (
                                // eslint-disable-next-line @next/next/no-img-element -- a local object URL
                                <img
                                    src={preview}
                                    alt="The flattened page"
                                    className="mx-auto max-h-[70vh] max-w-full border border-gray-200"
                                />
                            )}
                        </figure>
                    </div>
                </>
            )}
        </div>
    );
}
