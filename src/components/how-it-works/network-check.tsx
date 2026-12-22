'use client';

import { useState } from 'react';

const SAMPLE = '/samples/spacewalk.jpg';

interface Result {
    before: number;
    after: number;
    requests: number;
}

const kilobytes = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
const requestCount = () =>
    performance.getEntriesByType('resource').filter((entry) => /^https?:/.test(entry.name)).length;

async function shrinkInPage(photo: Blob): Promise<Blob> {
    const bitmap = await createImageBitmap(photo);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
    bitmap.close();
    return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image was made'))), 'image/jpeg', 0.6),
    );
}

async function measure(): Promise<Result> {
    const response = await fetch(SAMPLE);
    if (!response.ok) throw new Error('The photo did not load');
    const photo = await response.blob();
    // The photo is in memory from here on, so every later request would come from the work itself.
    performance.clearResourceTimings();
    const small = await shrinkInPage(photo);
    return { before: photo.size, after: small.size, requests: requestCount() };
}

/** Shrinks a photo in the page and reports the requests the browser made while it worked. */
export function NetworkCheck() {
    const [result, setResult] = useState<Result | null>(null);
    const [state, setState] = useState<'idle' | 'working' | 'failed'>('idle');

    const run = async () => {
        setState('working');
        try {
            setResult(await measure());
            setState('idle');
        } catch {
            setState('failed');
        }
    };

    const outcome = !result
        ? 'You can do the same with any file tool: open developer tools, then the Network tab.'
        : result.requests === 0
          ? 'The photo was read, resized and encoded without leaving this page.'
          : `${result.requests} requests were made. Look them up in the Network tab.`;

    return (
        <section aria-labelledby="check-title" className="paper">
            <div className="paper-sheet grid md:grid-cols-2">
                <div className="flex flex-col items-start gap-4 p-6 sm:p-10">
                    <h2 id="check-title" className="text-3xl font-semibold tracking-tight text-ink">
                        Check it yourself
                    </h2>
                    <p className="text-[1.0625rem] leading-relaxed text-gray-700">
                        This loads a NASA photo, shrinks it in the page and counts every network request the browser
                        makes while it works.
                    </p>
                    <button type="button" onClick={run} disabled={state === 'working'} className="btn-primary">
                        {state === 'working' ? 'Working' : result ? 'Run it again' : 'Run the check'}
                    </button>
                    <p role="status" className="text-gray-700">
                        {state === 'failed' ? 'The photo did not load. Check your connection and try again.' : outcome}
                    </p>
                </div>
                <dl className="theme-fixed flex flex-col justify-center bg-[#0a1a2a] p-6 text-lg text-white sm:p-10">
                    {[
                        { label: 'Photo before', value: result && kilobytes(result.before) },
                        { label: 'Photo after', value: result && kilobytes(result.after) },
                    ].map(({ label, value }) => (
                        <div
                            key={label}
                            className="flex items-baseline justify-between gap-4 border-b border-dashed border-[#46627b] py-3.5"
                        >
                            <dt>{label}</dt>
                            <dd className="text-2xl font-semibold tabular-nums">{value ?? 'Not run'}</dd>
                        </div>
                    ))}
                    <div className="flex items-baseline justify-between gap-4 py-3.5 text-[#ffe08a]">
                        <dt>Network requests</dt>
                        <dd className="text-4xl font-semibold tabular-nums">{result?.requests ?? 'Not run'}</dd>
                    </div>
                </dl>
            </div>
        </section>
    );
}
