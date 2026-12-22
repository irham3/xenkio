'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { OfficeScene } from './office-scene';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { DOWNLOAD_ID, EXTENSIONS, extensionOf, startOffice, type Office } from '../lib/engine';

const RELOADED = 'office-isolated';

export function OfficeToPdf() {
    const [status, setStatus] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<File | null>(null);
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
        setPending(null);
        setResult(null);
        if (!EXTENSIONS.includes(extensionOf(file.name))) {
            setError(`Choose one of: ${EXTENSIONS.join(', ')}.`);
            return;
        }
        if (!downloaded && !office.current) {
            setPending(file);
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
        }
        if (job.current === controller) setStatus(null);
    };

    // Any one file reaches `convert`, which names the accepted formats when it is not one of them.
    const pick = (files: File[]) => {
        if (files[0]) void convert(files[0]);
    };
    const dropzone = useDropzone({
        onDrop: (accepted, rejected) => pick([...accepted, ...rejected.map(({ file }) => file)]),
        accept: { 'application/octet-stream': EXTENSIONS.map((extension) => `.${extension}`) },
        multiple: false,
        disabled: status !== null,
    });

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
            {status === null && !pending && !result ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop an Office file here"
                    hint="Word, Excel, PowerPoint, OpenDocument or RTF"
                    action="Choose a file"
                    inputLabel="Office file to convert"
                    onFiles={pick}
                    drive={false}
                    scene={<OfficeScene />}
                />
            ) : (
                <div className="flex flex-wrap items-center gap-3">
                    <AddFiles dropzone={dropzone} label="Choose another file" disabled={status !== null} />
                    {status !== null && (
                        <button type="button" onClick={stop} className="btn-secondary">
                            Stop
                        </button>
                    )}
                </div>
            )}
            <DownloadRows ids={[DOWNLOAD_ID]} compact />
            {status && (
                <p role="status" className="text-sm text-gray-600">
                    {status}
                </p>
            )}
            {pending && (
                <div className="flex flex-wrap items-center gap-3">
                    <p className="min-w-0 break-all text-sm text-ink">{pending.name}</p>
                    <button
                        type="button"
                        className="btn-primary"
                        disabled={!downloaded}
                        onClick={() => void convert(pending)}
                    >
                        Convert to PDF
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => setPending(null)}>
                        Remove file
                    </button>
                </div>
            )}
            {error && (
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
