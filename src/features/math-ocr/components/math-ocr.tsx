'use client';

import { useEffect, useId, useRef, useState } from 'react';
import ReactCrop, { type PercentCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { DownloadRows } from '@/components/tools/download-rows';
import { cn } from '@/lib/utils';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { MATH_MODEL_IDS, MATH_MODELS, mathDownloadId, type MathModelId } from '../lib/models';
import type { ReadRequest, ReadResponse } from '../lib/ocr.worker';
import { formulaPixels } from '../lib/pixels';
import { FormulaResult } from './formula-result';
import { MathOcrScene } from './math-ocr-scene';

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

    const open = ([file]: File[]) => {
        if (!file) return;
        stop();
        setCrop(undefined);
        setResult(null);
        setError('');
        setPicture({ name: file.name, url: URL.createObjectURL(file) });
    };
    const dropzone = useDropzone({
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
        multiple: false,
        onDrop: open,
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
            {!picture && (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a formula here"
                    hint="A PNG, JPEG or WebP picture. It is read on this device and never uploaded"
                    action="Choose a picture"
                    inputLabel="Choose a picture of a formula"
                    scene={<MathOcrScene />}
                    onFiles={open}
                    drive={false}
                />
            )}

            <div
                className={
                    picture
                        ? 'grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]'
                        : undefined
                }
            >
                {picture && (
                    <div className="tool-stage min-w-0 space-y-3">
                        <p className="text-gray-700">Drag a box around one formula, as close to it as you can</p>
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
                        <p className="break-all text-gray-600">{picture.name}</p>
                        <AddFiles dropzone={dropzone} label="Choose another picture" />
                    </div>
                )}

                <div className={cn('min-w-0 space-y-5', picture && 'tool-side')}>
                    <div className="space-y-3">
                        <label htmlFor={modelSelect} className="block font-medium text-ink">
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
                            className="field min-h-11 w-full"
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
                        <p className="text-gray-600">{MATH_MODELS[model].hint}.</p>
                        <DownloadRows ids={[mathDownloadId(model)]} compact />
                    </div>

                    {picture && (
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                className={result ? 'btn-secondary' : 'btn-primary'}
                                disabled={!ready || busy}
                                onClick={read}
                            >
                                Read formula
                            </button>
                            {busy && (
                                <button type="button" className="btn-secondary" onClick={stop}>
                                    Cancel
                                </button>
                            )}
                            <span role="status" className="text-gray-600">
                                {status}
                            </span>
                        </div>
                    )}
                    {error && (
                        <p role="alert" className="font-medium text-error-600">
                            {error}
                        </p>
                    )}
                    {result && !busy && (
                        <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                            <p className="text-gray-600">
                                {result.model !== model || result.crop !== crop || error
                                    ? `Previous result from ${MATH_MODELS[result.model].label}. Select Read formula to update it.`
                                    : `Result from ${MATH_MODELS[result.model].label}`}
                            </p>
                            <FormulaResult latex={result.latex} onChange={(latex) => setResult({ ...result, latex })} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
