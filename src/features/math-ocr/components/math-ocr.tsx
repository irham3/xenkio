'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import ReactCrop, { type PercentCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { MATH_MODEL_IDS, MATH_MODELS, mathDownloadId, type MathModelId } from '../lib/models';
import type { ReadRequest, ReadResponse } from '../lib/ocr.worker';
import { formulaPixels } from '../lib/pixels';
import { FormulaResult } from './formula-result';

const DOWNLOAD_IDS = MATH_MODEL_IDS.map(mathDownloadId);

export function MathOcr() {
    const [picture, setPicture] = useState<{ name: string; url: string } | null>(null);
    const [crop, setCrop] = useState<PercentCrop>();
    const [model, setModel] = useState<MathModelId>('mfr');
    const [status, setStatus] = useState('');
    const [result, setResult] = useState<{ latex: string; model: MathModelId; crop?: PercentCrop } | null>(null);
    const [error, setError] = useState('');
    const worker = useRef<Worker | null>(null);
    const image = useRef<HTMLImageElement>(null);
    const modelSelect = useId();
    const { items } = useDownloads(DOWNLOAD_IDS);
    const ready = items[mathDownloadId(model)]?.status === 'saved';
    const busy = status !== '';

    const stop = () => {
        worker.current?.terminate();
        worker.current = null;
        setStatus('');
    };

    useEffect(() => () => worker.current?.terminate(), []);
    useEffect(() => () => void (picture && URL.revokeObjectURL(picture.url)), [picture]);
    useLeaveGuard(busy, stop);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
        multiple: false,
        onDrop: ([file]) => {
            if (!file) return;
            stop();
            setCrop(undefined);
            setResult(null);
            setError('');
            setPicture({ name: file.name, url: URL.createObjectURL(file) });
        },
    });

    const read = () => {
        if (!image.current) return;
        setError('');
        setStatus('Loading the model');
        const current = (worker.current ??= new Worker(new URL('../lib/ocr.worker.ts', import.meta.url), {
            type: 'module',
        }));
        current.onerror = () => {
            stop();
            setError('The formula reader stopped. Try again or choose a different model.');
        };
        current.onmessage = ({ data }: MessageEvent<ReadResponse>) => {
            if ('tokens' in data) return setStatus(`Reading, ${data.tokens} symbols so far`);
            setStatus('');
            if ('latex' in data) setResult({ latex: data.latex, model, crop });
            else setError(data.error);
        };
        try {
            const request: ReadRequest = { model, pixels: formulaPixels(image.current, crop) };
            current.postMessage(request, [request.pixels.buffer]);
        } catch (problem) {
            stop();
            setError(problem instanceof Error ? problem.message : 'The picture could not be read.');
        }
    };

    return (
        <div className="w-full space-y-5">
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer text-center',
                    picture ? 'p-6' : 'p-8 sm:p-16',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} aria-label="Choose a picture of a formula" />
                {!picture && <UploadSimple className="mx-auto mb-3 size-8 text-brand" weight="bold" />}
                <p className="text-base font-semibold break-all text-gray-700">
                    {picture ? `${picture.name} · open another` : 'Drop a picture of a formula or click to choose'}
                </p>
                <p className="text-sm text-gray-600">The picture is read on this device and never uploaded.</p>
            </div>

            {picture && (
                <div className="space-y-2">
                    <p className="text-sm text-gray-600">Drag a box around one formula, as close to it as you can.</p>
                    <ReactCrop
                        disabled={busy}
                        crop={crop}
                        onChange={(_, percent) => setCrop(percent)}
                        className="max-w-full"
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL */}
                        <img
                            ref={image}
                            src={picture.url}
                            alt="The picture to read the formula from"
                            className="max-h-[70vh] max-w-full bg-white"
                            onError={() => setError('This picture could not be opened.')}
                        />
                    </ReactCrop>
                </div>
            )}

            <div className="panel space-y-3 p-4 sm:p-5">
                <label htmlFor={modelSelect} className="block text-sm font-semibold text-ink">
                    Model
                </label>
                <select
                    id={modelSelect}
                    value={model}
                    disabled={busy}
                    onChange={(event) => {
                        const next = MATH_MODEL_IDS.find((id) => id === event.target.value);
                        if (next) setModel(next);
                        setError('');
                    }}
                    className="field min-h-11 w-full text-sm"
                >
                    {MATH_MODEL_IDS.map((id) => {
                        const size = items[mathDownloadId(id)]?.size;
                        const label = MATH_MODELS[id].label;
                        return (
                            <option key={id} value={id}>
                                {size ? `${label} (${formatDownloadSize(size)})` : label}
                            </option>
                        );
                    })}
                </select>
                <p className="text-sm text-gray-600">{MATH_MODELS[model].hint}.</p>
                <DownloadRows ids={[mathDownloadId(model)]} compact />
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Button type="button" className="min-h-11" disabled={!picture || !ready || busy} onClick={read}>
                    Read formula
                </Button>
                {busy && (
                    <Button type="button" variant="outline" className="min-h-11" onClick={stop}>
                        Cancel
                    </Button>
                )}
                <span role="status" className="text-sm text-gray-600">
                    {status}
                </span>
            </div>
            {error && (
                <p role="alert" className="text-sm text-red-700 dark:text-red-400">
                    {error}
                </p>
            )}
            {result && !busy && (
                <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                        {result.model !== model || result.crop !== crop || error
                            ? `Previous result from ${MATH_MODELS[result.model].label}. Select Read formula to update it.`
                            : `Result from ${MATH_MODELS[result.model].label}`}
                    </p>
                    <FormulaResult latex={result.latex} onChange={(latex) => setResult({ ...result, latex })} />
                </div>
            )}
        </div>
    );
}
