'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
    DRIVE_IMPORT_ENABLED,
    DriveImportError,
    type DriveRemote,
    describeLinkProblem,
    fetchDriveFile,
    inspectDriveFile,
    isCancelledImport,
    parseDriveLink,
} from '@/lib/drive-import';
import { useLeaveGuard } from '@/lib/leave-guard';

interface DriveLinkImportProps {
    /** Largest file the tool accepts, in bytes. No limit when left out. */
    maxBytes?: number;
    /** Receives the downloaded file; pass it to the same handler a dropped file goes to. */
    onFile?: (file: File) => void;
    /**
     * For tools that read a file in parts: receives the file's name and size without downloading it.
     * When set, `onFile` is not used and nothing is downloaded up front.
     */
    onRemote?: (remote: DriveRemote) => void;
    disabled?: boolean;
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;

/** Pulls a publicly shared Google Drive file into the browser. Download only: nothing is uploaded. */
export function DriveLinkImport({ maxBytes, onFile, onRemote, disabled = false }: DriveLinkImportProps) {
    const inputId = useId();
    const [value, setValue] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState<{ loaded: number; total: number | null } | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    const cancel = useCallback(() => abortRef.current?.abort(), []);
    useEffect(() => cancel, [cancel]);
    useLeaveGuard(loading, cancel);

    if (!DRIVE_IMPORT_ENABLED) return null;

    const start = async () => {
        const parsed = parseDriveLink(value);
        if (!parsed.ok) {
            setError(describeLinkProblem(parsed.problem));
            return;
        }
        const controller = new AbortController();
        abortRef.current = controller;
        setError('');
        setLoading(true);
        setProgress({ loaded: 0, total: null });
        try {
            if (onRemote) {
                onRemote(await inspectDriveFile(parsed.link, { maxBytes, signal: controller.signal }));
            } else {
                const file = await fetchDriveFile(parsed.link, {
                    maxBytes,
                    signal: controller.signal,
                    onProgress: (loaded, total) => setProgress({ loaded, total }),
                });
                onFile?.(file);
            }
            setValue('');
        } catch (err) {
            if (isCancelledImport(err)) return;
            setError(err instanceof DriveImportError ? err.message : 'Could not import this file. Try again.');
        } finally {
            abortRef.current = null;
            setLoading(false);
            setProgress(null);
        }
    };

    const percent = progress?.total ? Math.round((progress.loaded / progress.total) * 100) : null;

    return (
        <form
            className="space-y-2"
            onSubmit={(event) => {
                event.preventDefault();
                void start();
            }}
        >
            <label htmlFor={inputId} className="text-sm font-medium text-ink">
                Or paste a public Google Drive link
            </label>
            <div className="flex gap-2">
                <Input
                    id={inputId}
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    placeholder="https://drive.google.com/file/d/…"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    disabled={disabled || loading}
                    aria-invalid={error !== ''}
                    aria-describedby={`${inputId}-note`}
                />
                {loading ? (
                    <Button type="button" variant="outline" size="lg" onClick={cancel}>
                        Cancel
                    </Button>
                ) : (
                    <Button type="submit" size="lg" disabled={disabled || value.trim() === ''}>
                        Import
                    </Button>
                )}
            </div>
            {loading && progress && (
                <div className="space-y-1" role="status">
                    <Progress value={percent ?? 0} className="h-2" />
                    <p className="text-xs text-gray-600">
                        {percent !== null
                            ? `Downloading ${mb(progress.loaded)} of ${mb(progress.total ?? 0)}`
                            : `Downloading ${mb(progress.loaded)}`}
                    </p>
                </div>
            )}
            {error && (
                <p role="alert" className="text-sm text-error-600">
                    {error}
                </p>
            )}
            <p id={`${inputId}-note`} className="text-xs text-gray-600">
                {onRemote
                    ? 'Xenkio reads the file from Google in parts, straight into your browser. Google receives the file ID and your IP address; nothing from your device is uploaded.'
                    : 'The file is downloaded straight into your browser and processed here. Google receives the file ID and your IP address; nothing from your device is uploaded.'}
            </p>
        </form>
    );
}
