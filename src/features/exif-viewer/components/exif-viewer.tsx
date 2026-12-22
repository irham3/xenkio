'use client';

import { FoldBody } from '@/components/shared/fold';
import { cn } from '@/lib/utils';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useDropzone } from '@/lib/file-drop';
import { ExifViewerScene } from './exif-viewer-scene';
import { useState, useCallback, useEffect, useRef } from 'react';
import Image from 'next/image';
import { MapPin, WarningCircle, Copy, Check, DownloadSimple, CaretDown } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { buildSections, formatFileSize, getCoordinates, toJson, type ExifData } from '../lib/exif-format';

interface Photo {
    file: File;
    url: string;
    /** null while the file is being read. */
    exif: ExifData | null;
}

// HEIC files often arrive with an empty MIME type.
const IMAGE_EXTENSION = /\.(jpe?g|tiff?|png|heic|heif|avif)$/i;

const isExifData = (value: unknown): value is ExifData => typeof value === 'object' && value !== null;

async function readExif(file: File): Promise<ExifData> {
    const data: unknown = await (
        await import('exifr')
    ).default.parse(file, {
        tiff: true,
        exif: true,
        gps: true,
        xmp: true,
        iptc: true,
        ihdr: true,
        mergeOutput: true,
    });
    return isExifData(data) ? data : {};
}

function Preview({ url, alt }: { url: string; alt: string }) {
    const [failed, setFailed] = useState(false);
    return failed ? (
        <p className="text-[0.9375rem] text-gray-600 px-6 text-center">This browser cannot preview this format.</p>
    ) : (
        <Image src={url} alt={alt} fill className="object-contain p-2" unoptimized onError={() => setFailed(true)} />
    );
}

export function ExifViewer() {
    const [photo, setPhoto] = useState<Photo | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(['other']));
    const latestFile = useRef<File | null>(null);

    const url = photo?.url;
    useEffect(
        () => () => {
            if (url) URL.revokeObjectURL(url);
        },
        [url],
    );

    const processFile = useCallback(async (file: File) => {
        if (!file.type.startsWith('image/') && !IMAGE_EXTENSION.test(file.name)) {
            setError('Choose an image file (JPEG, TIFF, HEIC, AVIF or PNG).');
            return;
        }

        latestFile.current = file;
        setError(null);
        const next = { file, url: URL.createObjectURL(file), exif: null };
        setPhoto(next);

        let exif: ExifData = {};
        let failure: string | null = null;
        try {
            exif = await readExif(file);
        } catch (cause) {
            failure =
                cause instanceof Error && cause.message === 'Unknown file format'
                    ? 'Metadata can only be read from JPEG, TIFF, HEIC, AVIF and PNG files.'
                    : 'This file could not be read. It may be damaged.';
        }
        if (latestFile.current !== file) return;
        setPhoto({ ...next, exif });
        setError(failure);
    }, []);

    const openFirst = (files: File[]) => {
        if (files[0]) void processFile(files[0]);
    };
    const dragging = useWindowDrop(openFirst, photo !== null);
    const dropzone = useDropzone({
        // Rejected files are passed on too, so a wrong file gets the same message as a dropped one.
        onDrop: (files, rejected) => openFirst([...files, ...rejected.map(({ file }) => file)]),
        accept: { 'image/*': ['.heic', '.heif', '.avif', '.tif', '.tiff'] },
        multiple: false,
        noDrag: photo !== null,
    });

    const handleCopy = async () => {
        if (!photo?.exif) return;
        try {
            await navigator.clipboard.writeText(toJson(photo.file, photo.exif));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy to clipboard');
        }
    };

    const handleExport = () => {
        if (!photo?.exif) return;
        const downloadUrl = URL.createObjectURL(
            new Blob([toJson(photo.file, photo.exif)], { type: 'application/json' }),
        );
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `${photo.file.name.replace(/\.[^/.]+$/, '')}-exif.json`;
        link.click();
        // Revoking in the same tick cancels the download in some browsers.
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    };

    const toggleSection = (id: string) => {
        setCollapsed((prev) => {
            const next = new Set(prev);
            if (!next.delete(id)) next.add(id);
            return next;
        });
    };

    const sections = photo?.exif ? buildSections(photo.exif) : [];
    const coordinates = photo?.exif ? getCoordinates(photo.exif) : null;

    return (
        <div className="w-full space-y-6">
            {!photo ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a photo here"
                    hint="JPEG, TIFF, HEIC, AVIF and PNG. See what the file says about itself"
                    action="Choose a photo"
                    scene={<ExifViewerScene />}
                    onFiles={openFirst}
                />
            ) : (
                <div className="grid items-start gap-x-10 gap-y-8 min-[60rem]:grid-cols-2">
                    <div className="min-w-0 space-y-4">
                        <div className="space-y-2">
                            <div className="relative flex aspect-square items-center justify-center">
                                <Preview key={photo.url} url={photo.url} alt={photo.file.name} />
                            </div>
                            <div>
                                <p className="truncate font-semibold text-ink" title={photo.file.name}>
                                    {photo.file.name}
                                </p>
                                <p className="text-[0.9375rem] text-gray-600">
                                    {formatFileSize(photo.file.size)}
                                    {photo.file.type ? ` · ${photo.file.type}` : ''}
                                </p>
                            </div>
                        </div>

                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another photo" />

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            <button type="button" className="btn-primary" onClick={handleExport} disabled={!photo.exif}>
                                <DownloadSimple weight="bold" className="size-4" aria-hidden />
                                Export
                            </button>
                            <button type="button" className="btn-secondary" onClick={handleCopy} disabled={!photo.exif}>
                                {copied ? (
                                    <Check weight="bold" className="size-4" aria-hidden />
                                ) : (
                                    <Copy weight="bold" className="size-4" aria-hidden />
                                )}
                                {copied ? 'Copied' : 'Copy JSON'}
                            </button>
                        </div>

                        {coordinates && (
                            <a
                                href={`https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=15/${coordinates.latitude}/${coordinates.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="link-action items-start"
                            >
                                <MapPin weight="bold" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
                                <span>
                                    View on OpenStreetMap
                                    <span className="block text-[0.9375rem] font-normal">
                                        Opening the map sends these coordinates to openstreetmap.org
                                    </span>
                                </span>
                            </a>
                        )}
                    </div>

                    <div className="min-w-0" aria-live="polite">
                        {!photo.exif && (
                            <p className="py-16 text-center text-[0.9375rem] text-gray-600">Reading metadata…</p>
                        )}

                        {photo.exif && sections.length === 0 && !error && (
                            <p className="py-6 text-lg text-gray-700">No EXIF, XMP or IPTC data in this image</p>
                        )}

                        {sections.map((section) => {
                            const isOpen = !collapsed.has(section.id);
                            return (
                                <div key={section.id} className="border-b border-dashed border-gray-300">
                                    <h2>
                                        <button
                                            type="button"
                                            onClick={() => toggleSection(section.id)}
                                            aria-expanded={isOpen}
                                            className="flex min-h-14 w-full cursor-pointer items-center gap-3 text-left text-lg font-semibold text-ink"
                                        >
                                            <span className="min-w-0 flex-1">
                                                {section.label}{' '}
                                                <span className="font-normal text-gray-600">
                                                    {section.fields.length}
                                                </span>
                                            </span>
                                            <CaretDown
                                                weight="bold"
                                                className={cn(
                                                    'size-4 shrink-0 transition-transform duration-300',
                                                    isOpen && 'rotate-180',
                                                )}
                                                aria-hidden
                                            />
                                        </button>
                                    </h2>

                                    <FoldBody open={isOpen}>
                                        <dl className="divide-y divide-dashed divide-gray-300 pb-3">
                                            {section.fields.map((field) => (
                                                <div
                                                    key={field.label}
                                                    className="flex items-start justify-between gap-4 py-2"
                                                >
                                                    <dt className="w-36 shrink-0 break-all text-gray-600">
                                                        {field.label}
                                                    </dt>
                                                    <dd className="min-w-0 text-right font-medium break-words [overflow-wrap:anywhere] text-ink">
                                                        {field.value}
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </FoldBody>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {error && (
                <div role="alert" className="flex items-center gap-3 bg-error-50 p-4 font-medium text-error-600">
                    <WarningCircle weight="bold" className="w-4 h-4 shrink-0" aria-hidden />
                    {error}
                </div>
            )}
        </div>
    );
}
