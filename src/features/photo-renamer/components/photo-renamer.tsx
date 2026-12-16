'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DownloadSimple, FolderSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { canSaveToDisk } from '@/features/file-encryptor/lib/destination';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { readPhoto } from '../lib/read';
import { DEFAULT_PATTERN, planNames, TOKENS, type Fallback, type Photo } from '../lib/rename';
import { download, saveToDisk, type Renamed } from '../lib/save';

const FALLBACKS: { value: Fallback; label: string }[] = [
    { value: 'file-date', label: 'Use the file date' },
    { value: 'skip', label: 'Skip them' },
];

const SOURCES = { taken: 'Capture date', 'file-date': 'File date', skipped: 'Skipped' } as const;

export function PhotoRenamer() {
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [reading, setReading] = useState(false);
    const [pattern, setPattern] = useState(DEFAULT_PATTERN);
    const [fallback, setFallback] = useState<Fallback>('file-date');
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<string | null>(null);

    const plan = useMemo(() => planNames(photos, pattern, fallback), [photos, pattern, fallback]);
    const renamed = plan.flatMap(({ name, file }): Renamed[] => (name ? [{ name, file }] : []));
    const undated = photos.filter((photo) => !photo.taken).length;

    const add = async (files: File[]) => {
        setReading(true);
        setStatus(null);
        const read: Photo[] = [];
        // One at a time, so a few thousand photos are not all open at once
        for (const file of files) read.push(await readPhoto(file));
        setPhotos((current) => [...current, ...read]);
        setReading(false);
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[], rejected) => {
            if (rejected.length > 0) {
                toast.error(`Not a supported photo type: ${rejected.map(({ file }) => file.name).join(', ')}`);
            }
            void add(files);
        },
        accept: {
            'image/*': [
                '.jpg',
                '.jpeg',
                '.png',
                '.heic',
                '.heif',
                '.tif',
                '.tiff',
                '.webp',
                '.avif',
                '.dng',
                '.cr2',
                '.nef',
                '.arw',
            ],
        },
        disabled: reading,
    });

    // A "Saved" message would be about the old names
    const edit = (next: string) => {
        setPattern(next);
        setStatus(null);
    };

    const run = async (work: () => Promise<string | null>) => {
        setBusy(true);
        setStatus(null);
        try {
            setStatus(await work());
        } catch (error) {
            console.error(error);
            setStatus('Saving failed. Check the free space and permission, then try again.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="w-full space-y-5">
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer text-center',
                    photos.length > 0 ? 'p-6' : 'p-8 sm:p-16',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} aria-label="Choose photos" />
                {photos.length === 0 && <UploadSimple className="mx-auto mb-3 size-8 text-brand" weight="bold" />}
                <p className="text-base font-semibold text-gray-700">
                    {reading
                        ? 'Reading dates…'
                        : photos.length > 0
                          ? 'Add more photos'
                          : 'Drop photos or click to choose'}
                </p>
                <p className="text-sm text-gray-600">
                    JPG, HEIC, PNG, TIFF, WebP and most raw files. Nothing is uploaded.
                </p>
                <DriveLinkImport onFile={(file) => void add([file])} />
            </div>

            {photos.length > 0 && (
                <>
                    <div className="panel space-y-4 p-4 sm:p-5">
                        <div className="space-y-2">
                            <label htmlFor="rename-pattern" className="block text-sm font-semibold text-ink">
                                Name pattern
                            </label>
                            <input
                                id="rename-pattern"
                                value={pattern}
                                onChange={(event) => edit(event.target.value)}
                                spellCheck={false}
                                className="min-h-11 w-full rounded-lg border border-gray-300 bg-surface px-3 font-mono text-sm text-ink"
                            />
                            <div className="flex flex-wrap gap-2">
                                {TOKENS.map((token) => (
                                    <button
                                        key={token}
                                        type="button"
                                        onClick={() => edit(pattern + token)}
                                        className="min-h-11 rounded-lg border border-gray-200 px-3 font-mono text-xs text-gray-700 hover:bg-gray-50"
                                    >
                                        {token}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {undated > 0 && (
                            <fieldset className="flex flex-wrap items-center gap-2">
                                <legend className="mb-2 text-sm font-semibold text-ink">
                                    {undated} of {photos.length} have no capture date
                                </legend>
                                {FALLBACKS.map(({ value, label }) => (
                                    <label
                                        key={value}
                                        className="flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 px-3 text-sm text-ink"
                                    >
                                        <input
                                            type="radio"
                                            name="fallback"
                                            checked={fallback === value}
                                            onChange={() => {
                                                setFallback(value);
                                                setStatus(null);
                                            }}
                                        />
                                        {label}
                                    </label>
                                ))}
                            </fieldset>
                        )}
                    </div>

                    <div className="panel max-h-[28rem] overflow-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="sticky top-0 bg-surface text-gray-600">
                                <tr>
                                    <th className="p-3 font-medium">Current name</th>
                                    <th className="p-3 font-medium">New name</th>
                                    <th className="p-3 font-medium">Date from</th>
                                </tr>
                            </thead>
                            <tbody>
                                {plan.map((row, index) => (
                                    <tr key={index} className="border-t border-gray-100">
                                        <td className="p-3 break-all text-gray-600">{row.file.name}</td>
                                        <td className="p-3 font-medium break-all text-ink">{row.name ?? '—'}</td>
                                        <td className="p-3 text-gray-600">{SOURCES[row.source]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            className="btn-primary"
                            disabled={busy || reading || renamed.length === 0}
                            onClick={() => void run(() => download(renamed).then(() => null))}
                        >
                            <DownloadSimple className="size-4" weight="bold" />
                            {renamed.length === 1 ? 'Download photo' : 'Download ZIP'}
                        </button>
                        {canSaveToDisk(renamed.length) && (
                            <button
                                type="button"
                                className="min-h-11 rounded-full border border-gray-300 px-5 text-sm font-semibold text-ink hover:bg-gray-50 disabled:opacity-50"
                                disabled={busy || reading || renamed.length === 0}
                                onClick={() => void run(() => saveToDisk(renamed))}
                            >
                                <FolderSimple className="mr-2 inline size-4" weight="bold" />
                                {renamed.length === 1 ? 'Save as' : 'Save to a folder'}
                            </button>
                        )}
                        <button
                            type="button"
                            className="min-h-11 px-3 text-sm text-gray-600 underline"
                            disabled={busy || reading}
                            onClick={() => {
                                setPhotos([]);
                                setStatus(null);
                            }}
                        >
                            Clear all
                        </button>
                        <p role="status" className="text-sm text-gray-600">
                            {status}
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
