'use client';

import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { FilePreview } from '@/components/tools/file-preview';
import { Button } from '@/components/ui/button';
import { downloadAll, save, safeName, type BatchEntry } from '@/lib/batch-download';

function sizeLabel(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

interface OutputFilesProps {
    files: BatchEntry[];
    /** Name of the ZIP behind "Download all". */
    zipName: string;
    onClose?: () => void;
    /** Replaces the built-in "Download all", for output too large to zip in memory. */
    onDownloadAll?: () => void;
}

/** Lists every output file with its own download button; the ZIP is an extra, never the only way. */
export function OutputFiles({ files, zipName, onClose, onDownloadAll }: OutputFilesProps) {
    if (files.length === 0) return null;
    return (
        <section aria-label="Output files" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-lg font-semibold text-ink" aria-live="polite">
                    {files.length} {files.length === 1 ? 'file' : 'files'} ready
                </p>
                <div className="flex flex-wrap gap-2">
                    {files.length > 1 && (
                        <Button size="sm" onClick={onDownloadAll ?? (() => void downloadAll(files, zipName))}>
                            Download all (ZIP)
                        </Button>
                    )}
                    {onClose && (
                        <Button size="sm" variant="outline" onClick={onClose}>
                            Close
                        </Button>
                    )}
                </div>
            </div>
            <ul className="max-h-96 divide-y divide-dashed divide-gray-300 overflow-y-auto border-y border-dashed border-gray-300">
                {files.map((file) => (
                    <li key={file.name} className="flex items-center gap-3 py-2.5 pr-1">
                        <FilePreview file={file.blob} name={file.name} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-ink" title={file.name}>
                                {file.name}
                            </p>
                            <p className="text-[0.9375rem] text-gray-600">{sizeLabel(file.blob.size)}</p>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => save(file.blob, safeName(file.name))}
                            aria-label={`Download ${file.name}`}
                        >
                            <DownloadSimple className="mr-1.5 size-4" weight="bold" />
                            Download
                        </Button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
