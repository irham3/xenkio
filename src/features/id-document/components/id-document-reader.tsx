'use client';

import { useEffect, useRef, useState } from 'react';
import {
    ArrowCounterClockwise,
    Check,
    Copy,
    DownloadSimple,
    ShieldCheck,
    UploadSimple,
    Warning,
} from '@phosphor-icons/react/dist/ssr';
import type { Worker } from 'tesseract.js';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { downloadAll } from '@/lib/batch-download';
import { ocrDownloadId } from '@/lib/downloads';
import { MRZ_LANGUAGE } from '@/lib/downloads/catalog';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { CornerEditor } from '@/features/document-scanner/components/corner-editor';
import type { ScanPage } from '@/features/document-scanner/lib/scan';
import { toCsv } from '../lib/export';
import { recheck, type MrzCheck, type MrzResult } from '../lib/mrz';
import { createMrzWorker, openPassport, readPassport } from '../lib/read-passport';

type FieldKey = Exclude<keyof MrzResult, 'checks' | 'digits'>;

const FIELDS: { key: FieldKey; label: string; type?: 'date'; check?: MrzCheck }[] = [
    { key: 'surname', label: 'Surname' },
    { key: 'givenNames', label: 'Given names' },
    { key: 'documentNumber', label: 'Passport number', check: 'documentNumber' },
    { key: 'issuingState', label: 'Issuing country' },
    { key: 'nationality', label: 'Nationality' },
    { key: 'birthDate', label: 'Date of birth', type: 'date', check: 'birthDate' },
    { key: 'sex', label: 'Sex' },
    { key: 'expiryDate', label: 'Expiry date', type: 'date', check: 'expiryDate' },
    { key: 'personalNumber', label: 'Personal number', check: 'personalNumber' },
];

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function CheckNote({ ok }: { ok: boolean }) {
    return ok ? (
        <span className="inline-flex items-center gap-1 text-xs text-success-700">
            <Check className="size-3.5" weight="bold" aria-hidden="true" />
            Check digit OK
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-error-600">
            <Warning className="size-3.5" weight="bold" aria-hidden="true" />
            Check digit failed: compare with the passport
        </span>
    );
}

export function IdDocumentReader() {
    const [page, setPage] = useState<ScanPage | null>(null);
    const [result, setResult] = useState<MrzResult | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const worker = useRef<Worker | null>(null);
    const ready = useDownloaded(ocrDownloadId(MRZ_LANGUAGE));

    useLeaveGuard(Boolean(busy));

    useEffect(
        () => () => {
            void worker.current?.terminate();
            worker.current = null;
        },
        [],
    );

    const photoUrl = page?.url;
    useEffect(() => {
        if (!photoUrl) return;
        return () => URL.revokeObjectURL(photoUrl);
    }, [photoUrl]);

    const open = async (file: File) => {
        setError(null);
        setResult(null);
        setBusy('Opening the photo…');
        try {
            setPage(await openPassport(file));
        } catch {
            setError(`${file.name} could not be read as a photo.`);
        }
        setBusy(null);
    };

    const read = async () => {
        if (!page) return;
        setError(null);
        setBusy('Reading the passport…');
        try {
            worker.current ??= await createMrzWorker();
            const found = await readPassport(page, worker.current);
            if (found) setResult(found);
            else
                setError(
                    'No machine readable zone found. Move the corners onto the edges of the data page and try again.',
                );
        } catch (failure) {
            setError(message(failure));
        }
        setBusy(null);
    };

    const startOver = () => {
        setPage(null);
        setResult(null);
        setError(null);
    };

    const edit = (key: FieldKey, value: string) => {
        if (!result) return;
        const next = { ...result, [key]: value };
        setResult({ ...next, checks: recheck(next) });
    };

    const fields = result ? FIELDS.map((field) => ({ label: field.label, value: result[field.key] })) : [];
    const json = () =>
        JSON.stringify(Object.fromEntries(FIELDS.map((field) => [field.key, result?.[field.key] ?? ''])), null, 2);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(json());
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => {
            if (files[0]) void open(files[0]);
        },
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.heic', '.bmp'] },
        multiple: false,
    });

    return (
        <div className="w-full space-y-5">
            <p className="flex items-start gap-2 text-sm text-gray-700">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" weight="bold" aria-hidden="true" />
                The photo and what is read from it stay on this device. Nothing is uploaded or saved, and closing the
                tab clears it.
            </p>

            {!page && (
                <div
                    {...getRootProps()}
                    className={cn(
                        'dropzone cursor-pointer p-8 text-center sm:p-16',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} aria-label="Choose a photo of the passport data page" />
                    <UploadSimple className="mx-auto mb-3 size-8 text-brand" weight="bold" aria-hidden="true" />
                    <p className="text-base font-semibold text-gray-700">
                        Drop a photo of the passport data page or click to choose
                    </p>
                    <p className="text-sm text-gray-600">
                        The page with the photo and the two code lines at the bottom. Flat, sharp and without glare.
                    </p>
                </div>
            )}

            <DownloadRows ids={[ocrDownloadId(MRZ_LANGUAGE)]} compact />

            <p role="status" className="sr-only">
                {busy}
            </p>
            {error && (
                <p role="alert" className="panel p-4 text-sm font-medium text-error-600">
                    {error}
                </p>
            )}

            {page && (
                <div className="grid items-start gap-5 lg:grid-cols-2">
                    <figure className="panel space-y-3 p-4">
                        <figcaption className="text-sm">
                            <span className="font-semibold text-ink">Corners of the data page</span>{' '}
                            <span className="text-gray-600">Drag them onto the page edges if they are off.</span>
                        </figcaption>
                        <CornerEditor page={page} onChange={(corners) => setPage({ ...page, corners })} />
                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                className="btn-primary text-sm"
                                disabled={Boolean(busy) || !ready}
                                onClick={() => void read()}
                            >
                                {busy ?? (result ? 'Read again' : 'Read passport')}
                            </button>
                            <button type="button" className="btn-secondary text-sm" onClick={startOver}>
                                <ArrowCounterClockwise className="size-4" weight="bold" aria-hidden="true" />
                                Start over
                            </button>
                        </div>
                        {!ready && <p className="text-xs text-gray-600">Download Passport MRZ reading above first.</p>}
                    </figure>

                    {result && (
                        <section className="panel space-y-4 p-4" aria-labelledby="passport-fields">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h2 id="passport-fields" className="text-sm font-semibold text-ink">
                                    Passport data
                                </h2>
                                <CheckNote ok={result.checks.composite} />
                            </div>
                            {Object.values(result.checks).filter((ok) => !ok).length >= 3 && (
                                <p role="alert" className="text-sm font-medium text-error-600">
                                    Most checks failed, so this read is not reliable. Try a sharper photo with the code
                                    lines large and free of glare.
                                </p>
                            )}
                            <div className="grid gap-3 sm:grid-cols-2">
                                {FIELDS.map((field) => (
                                    <label key={field.key} className="block space-y-1 text-sm font-semibold text-ink">
                                        {field.label}
                                        <input
                                            className="field h-11 w-full px-3 font-normal"
                                            type={field.type ?? 'text'}
                                            value={result[field.key]}
                                            autoComplete="off"
                                            spellCheck={false}
                                            onChange={(event) => edit(field.key, event.target.value)}
                                        />
                                        {field.check && <CheckNote ok={result.checks[field.check]} />}
                                    </label>
                                ))}
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <button type="button" className="btn-primary text-sm" onClick={() => void copy()}>
                                    {copied ? (
                                        <Check className="size-4" weight="bold" aria-hidden="true" />
                                    ) : (
                                        <Copy className="size-4" weight="bold" aria-hidden="true" />
                                    )}
                                    {copied ? 'Copied' : 'Copy JSON'}
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary text-sm"
                                    onClick={() =>
                                        void downloadAll(
                                            [
                                                {
                                                    name: 'passport.json',
                                                    blob: new Blob([json()], { type: 'application/json' }),
                                                },
                                            ],
                                            '',
                                        )
                                    }
                                >
                                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                    Download .json
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary text-sm"
                                    onClick={() =>
                                        void downloadAll(
                                            [
                                                {
                                                    name: 'passport.csv',
                                                    blob: new Blob([toCsv(fields)], { type: 'text/csv;charset=utf-8' }),
                                                },
                                            ],
                                            '',
                                        )
                                    }
                                >
                                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                    Download .csv
                                </button>
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
}
