'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DownloadSimple, FileArrowUp } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { save } from '@/lib/batch-download';
import { MissingDownloadError } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { DOWNLOAD_ID, EXTENSIONS, extensionOf, startOffice, type Office } from '../lib/engine';

const RELOADED = 'office-isolated';

export function OfficeToPdf() {
    const [status, setStatus] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    // The "not downloaded" message is out of date once the engine has been downloaded.
    const [missing, setMissing] = useState(false);
    const downloaded = useDownloaded(DOWNLOAD_ID);
    const [result, setResult] = useState<{ pdf: Blob; name: string } | null>(null);
    // Without it even after a reload, the browser cannot run the engine.
    const isolated = useSyncExternalStore(
        () => () => {},
        () => window.crossOriginIsolated || !sessionStorage.getItem(RELOADED),
        () => true,
    );
    const job = useRef<AbortController | null>(null);
    const office = useRef<Office | null>(null);

    // The engine needs shared memory, which a page reached by a link inside the site does not have yet.
    useEffect(() => {
        if (window.crossOriginIsolated) sessionStorage.removeItem(RELOADED);
        else if (!sessionStorage.getItem(RELOADED)) {
            sessionStorage.setItem(RELOADED, '1');
            window.location.reload();
        }
    }, []);
    useEffect(() => () => job.current?.abort(), []);

    const stop = () => {
        job.current?.abort();
        job.current = null;
        office.current = null;
        setStatus(null);
    };
    useLeaveGuard(status !== null, stop);

    const convert = async (file: File) => {
        setError(null);
        setMissing(false);
        setResult(null);
        if (!EXTENSIONS.includes(extensionOf(file.name))) {
            setError(`Choose one of: ${EXTENSIONS.join(', ')}.`);
            return;
        }
        // The engine stays loaded for the next file, so its controller outlives one conversion.
        const controller = office.current && job.current ? job.current : new AbortController();
        job.current = controller;
        try {
            if (!office.current) {
                setStatus('Starting LibreOffice…');
                office.current = await startOffice(controller.signal);
            }
            setStatus(`Converting ${file.name}…`);
            const pdf = await office.current.toPdf(file);
            setResult({ pdf, name: `${file.name.replace(/\.[^.]+$/, '')}.pdf` });
        } catch (failure) {
            if (controller.signal.aborted) return;
            office.current?.dispose();
            office.current = null;
            setError(failure instanceof Error ? failure.message : String(failure));
            setMissing(failure instanceof MissingDownloadError);
        }
        if (job.current === controller) setStatus(null);
    };

    if (!isolated) {
        return (
            <p role="alert" className="text-sm text-error-600">
                This browser does not give the page the shared memory LibreOffice needs. Try a current Chrome, Edge or
                Firefox.
            </p>
        );
    }

    return (
        <div className="w-full space-y-4">
            <DownloadRows ids={[DOWNLOAD_ID]} compact />
            <div className="flex flex-wrap gap-3">
                <label className="btn-primary inline-flex cursor-pointer">
                    <FileArrowUp weight="bold" /> Choose a file
                    <input
                        type="file"
                        accept={EXTENSIONS.map((extension) => `.${extension}`).join(',')}
                        disabled={status !== null}
                        className="sr-only"
                        aria-label="Office file to convert"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) void convert(file);
                        }}
                    />
                </label>
                {status !== null && (
                    <button type="button" onClick={stop} className="btn-secondary">
                        Stop
                    </button>
                )}
            </div>
            {status && (
                <p role="status" className="text-sm text-gray-600">
                    {status}
                </p>
            )}
            {error && !(missing && downloaded) && (
                <p role="alert" className="text-sm text-error-600">
                    {error}
                </p>
            )}
            {result && (
                <button type="button" onClick={() => save(result.pdf, result.name)} className="btn-primary">
                    <DownloadSimple weight="bold" /> Download {result.name} (
                    {Math.max(1, Math.round(result.pdf.size / 1024))} KB)
                </button>
            )}
        </div>
    );
}
