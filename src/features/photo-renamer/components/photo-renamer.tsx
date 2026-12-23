'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DownloadSimple, FolderSimple } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { canSaveToDisk } from '@/features/file-encryptor/lib/destination';
import { useDropzone } from '@/lib/file-drop';
import { readPhoto } from '../lib/read';
import { DEFAULT_PATTERN, planNames, TOKENS, type Fallback, type Photo } from '../lib/rename';
import { download, saveToDisk, type Renamed } from '../lib/save';
import { PhotoRenamerScene } from './photo-renamer-scene';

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

    const dropzone = useDropzone({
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

    if (photos.length === 0) {
        return (
            <StartSheet
                dropzone={dropzone}
                title={reading ? 'Reading dates' : 'Drop your photos here'}
                hint="JPG, HEIC, PNG, TIFF, WebP and most raw files. Renamed by capture date, nothing uploaded"
                action="Choose photos"
                scene={<PhotoRenamerScene />}
                onFiles={(files) => void add(files)}
                sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                disabled={reading}
            />
        );
    }

    return (
        <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="tool-stage min-w-0 space-y-4">
                <p className="text-xl font-semibold text-ink">
                    {renamed.length} of {photos.length} photos get a new name
                </p>
                <div className="max-h-[28rem] overflow-auto">
                    <table className="w-full text-left text-[0.9375rem]">
                        <thead className="sticky top-0 bg-surface text-gray-600">
                            <tr>
                                <th className="py-2 pr-3 font-medium">Current name</th>
                                <th className="py-2 pr-3 font-medium">New name</th>
                                <th className="py-2 font-medium">Date from</th>
                            </tr>
                        </thead>
                        <tbody>
                            {plan.map((row, index) => (
                                <tr key={index} className="border-t border-dashed border-gray-300">
                                    <td className="py-2 pr-3 break-all text-gray-600">{row.file.name}</td>
                                    <td className="py-2 pr-3 font-medium break-all text-ink">{row.name ?? '—'}</td>
                                    <td className="py-2 text-gray-600">{SOURCES[row.source]}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {/* The wrapper stops a drop here from also reaching the page. */}
                <div onDrop={(event) => event.stopPropagation()}>
                    <AddFiles
                        dropzone={dropzone}
                        label={reading ? 'Reading dates' : 'Add more photos'}
                        disabled={reading}
                        drive={{ onFiles: (files) => void add(files) }}
                    />
                </div>
            </div>

            <div className="tool-side min-w-0 space-y-5">
                <div className="space-y-2">
                    <label htmlFor="rename-pattern" className="block text-lg font-semibold text-ink">
                        Name pattern
                    </label>
                    <input
                        id="rename-pattern"
                        value={pattern}
                        onChange={(event) => edit(event.target.value)}
                        spellCheck={false}
                        className="field min-h-11 w-full px-3 font-mono text-[0.9375rem]"
                    />
                    <div className="flex flex-wrap gap-x-4">
                        {TOKENS.map((token) => (
                            <button
                                key={token}
                                type="button"
                                onClick={() => edit(pattern + token)}
                                className="link-action min-h-11 font-mono text-[0.9375rem]"
                            >
                                {token}
                            </button>
                        ))}
                    </div>
                </div>

                {undated > 0 && (
                    <Choices
                        showLegend
                        legend={`${undated} of ${photos.length} have no capture date`}
                        name="fallback"
                        value={fallback}
                        options={FALLBACKS}
                        onChange={(value) => {
                            setFallback(value);
                            setStatus(null);
                        }}
                    />
                )}

                <div className="tool-action flex flex-wrap items-center gap-3 border-t border-dashed border-gray-300 pt-5">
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
                            className="btn-secondary"
                            disabled={busy || reading || renamed.length === 0}
                            onClick={() => void run(() => saveToDisk(renamed))}
                        >
                            <FolderSimple className="size-4" weight="bold" />
                            {renamed.length === 1 ? 'Save as' : 'Save to a folder'}
                        </button>
                    )}
                    <p role="status" className="text-gray-600">
                        {status}
                    </p>
                </div>
            </div>
        </div>
    );
}
