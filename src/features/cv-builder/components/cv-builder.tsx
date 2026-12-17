'use client';

import { useEffect, useRef, useState } from 'react';
import { DownloadSimple, FileArrowUp } from '@phosphor-icons/react/dist/ssr';
import { save } from '@/lib/batch-download';
import { enginePath } from '@/lib/engine-path';
import { emptyCv, parseCv, sampleCv, type Cv } from '../lib/data';
import { LAYOUTS, PAPERS, type Family } from '../lib/layout';
import { fontFiles, renderCv, type FontBytes, type Rendered } from '../lib/render';
import { CvForm } from './cv-form';
import { PdfPreview } from './pdf-preview';

const STORAGE_KEY = 'xenkio:cv';
const fonts = new Map<Family, Promise<FontBytes>>();

async function fetchFont(file: string): Promise<ArrayBuffer> {
    const response = await fetch(enginePath(`/vendor/cv-fonts/${file}`));
    if (!response.ok) throw new Error('The fonts could not be loaded. Check the connection and try again.');
    return response.arrayBuffer();
}

function loadFonts(family: Family): Promise<FontBytes> {
    let loading = fonts.get(family);
    if (!loading) {
        const files = fontFiles(family);
        loading = Promise.all([fetchFont(files.regular), fetchFont(files.bold)]).then(([regular, bold]) => ({
            regular,
            bold,
        }));
        fonts.set(family, loading);
        loading.catch(() => fonts.delete(family));
    }
    return loading;
}

function stored(): Cv | null {
    try {
        const json = localStorage.getItem(STORAGE_KEY);
        return json ? parseCv(json) : null;
    } catch {
        return null;
    }
}

interface Output {
    rendered: Rendered;
    cv: Cv;
    layoutId: string;
    paperId: string;
}

export function CvBuilder() {
    const [cv, setCv] = useState<Cv>(sampleCv);
    const [keep, setKeep] = useState(false);
    const [layoutId, setLayoutId] = useState(LAYOUTS[0].id);
    const [paperId, setPaperId] = useState<string>(PAPERS[0].id);
    const [output, setOutput] = useState<Output | null>(null);
    const [error, setError] = useState<string | null>(null);
    const input = useRef<HTMLInputElement>(null);
    // The preview lags the form by a moment; saving it then would give the old text under the new name.
    const current = output && output.cv === cv && output.layoutId === layoutId && output.paperId === paperId;
    const result = output?.rendered ?? null;

    useEffect(() => {
        const saved = stored();
        if (!saved) return;
        // Read after the page is shown: the saved copy is only known in the browser.
        const timer = setTimeout(() => {
            setCv(saved);
            setKeep(true);
        });
        return () => clearTimeout(timer);
    }, []);

    const change = (next: Cv, keeping = keep) => {
        setCv(next);
        setKeep(keeping);
        try {
            if (keeping) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            else localStorage.removeItem(STORAGE_KEY);
        } catch {
            setError('This browser would not save the CV. Export the data as a file instead.');
        }
    };

    useEffect(() => {
        let stale = false;
        const timer = setTimeout(async () => {
            const layout = LAYOUTS.find((entry) => entry.id === layoutId) ?? LAYOUTS[0];
            const paper = PAPERS.find((entry) => entry.id === paperId) ?? PAPERS[0];
            try {
                const rendered = await renderCv(cv, layout, paper, await loadFonts(layout.family));
                if (stale) return;
                setOutput({ rendered, cv, layoutId, paperId });
                setError(null);
            } catch (failure) {
                if (!stale) setError(failure instanceof Error ? failure.message : 'The PDF could not be made.');
            }
        }, 300);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [cv, layoutId, paperId]);

    const importData = async (file: File) => {
        try {
            change(parseCv(await file.text()));
            setError(null);
        } catch (failure) {
            setError(failure instanceof SyntaxError ? 'This file is not JSON.' : (failure as Error).message);
        }
    };
    const fileName = (extension: string) => `${cv.name.trim().replace(/[^\p{L}\p{N}]+/gu, '-') || 'cv'}.${extension}`;

    return (
        <div className="w-full space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                <label>
                    Layout{' '}
                    <select
                        value={layoutId}
                        onChange={(e) => setLayoutId(e.target.value)}
                        className="field ml-1 text-sm"
                    >
                        {LAYOUTS.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                                {entry.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Paper{' '}
                    <select value={paperId} onChange={(e) => setPaperId(e.target.value)} className="field ml-1 text-sm">
                        {PAPERS.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                                {entry.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex items-center gap-2">
                    <input type="checkbox" checked={keep} onChange={(e) => change(cv, e.target.checked)} />
                    Save on this device
                </label>
                <button type="button" onClick={() => change(emptyCv())} className="btn-secondary">
                    Clear the form
                </button>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-2xl border border-error-500/40 bg-error-50 p-4 text-sm text-error-600"
                >
                    {error}
                </p>
            )}

            <div className="grid items-start gap-4 lg:grid-cols-2">
                <CvForm cv={cv} onChange={change} />
                <div className="space-y-3 lg:sticky lg:top-24">
                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            disabled={!current}
                            onClick={() =>
                                result &&
                                save(new Blob([result.bytes as BlobPart], { type: 'application/pdf' }), fileName('pdf'))
                            }
                            className="btn-primary"
                        >
                            <DownloadSimple weight="bold" /> PDF
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                save(
                                    new Blob([JSON.stringify(cv, null, 2)], { type: 'application/json' }),
                                    fileName('json'),
                                )
                            }
                            className="btn-secondary"
                        >
                            <DownloadSimple weight="bold" /> Data (JSON)
                        </button>
                        <button type="button" onClick={() => input.current?.click()} className="btn-secondary">
                            <FileArrowUp weight="bold" /> Open data
                        </button>
                        <input
                            ref={input}
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            aria-label="CV data file"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void importData(file);
                                event.target.value = '';
                            }}
                        />
                    </div>
                    {result && (
                        <p role="status" className="text-sm text-gray-600">
                            {result.pages === 1 ? '1 page' : `${result.pages} pages`}
                            {result.missing.length > 0 &&
                                `. This font cannot draw ${result.missing.slice(0, 10).join(' ')}, so it is left out.`}
                        </p>
                    )}
                    {result && <PdfPreview bytes={result.bytes} />}
                </div>
            </div>
        </div>
    );
}
