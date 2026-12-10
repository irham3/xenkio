'use client';

import { useId, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { downloadAll } from '@/lib/batch-download';
import { DownloadRows } from '@/components/tools/download-rows';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { BusyState, ExportResult } from '../hooks/use-audio-editor';
import { estimateSize, exportName, formatBytes, formatInfo, FORMATS, type ExportFormat } from '../lib/formats';
import { frameCount, type Pcm } from '../lib/pcm';
import { formatDuration } from '../lib/time';
import { BusyBar } from './busy-bar';
import { ChoiceCard } from './choice-card';

interface ExportPanelProps {
    step: number;
    pcm: Pcm;
    sourceName: string;
    /** Total size and length of the files that were opened. */
    before: { size: number; duration: number; loudness: number | null };
    /** Loudness of the audio as it is now: undefined while measuring, null when it cannot be measured. */
    loudness: number | null | undefined;
    busy: BusyState | null;
    onCancel: () => void;
    defaultFormat: ExportFormat;
    onExport: (format: ExportFormat, bitrate: number) => Promise<ExportResult | null>;
}

const lufs = (value: number | null | undefined) =>
    value === undefined ? 'measuring' : value === null ? 'not measured' : value.toFixed(1);

const save = (result: ExportResult) => void downloadAll([{ name: result.name, blob: result.blob }], result.name);

/** Format choice, before and after summary, and the one main action of the page. */
export function ExportPanel(props: ExportPanelProps) {
    const { step, pcm, sourceName, before, defaultFormat, onExport } = props;
    const busy = props.busy !== null;
    const bitrateId = useId();
    const [format, setFormat] = useState<ExportFormat>(defaultFormat);
    const [bitrates, setBitrates] = useState<Partial<Record<ExportFormat, number>>>({});
    const [result, setResult] = useState<(ExportResult & { source: Pcm }) | null>(null);
    const info = formatInfo(format);
    const engine = useDownloaded('ffmpeg');
    // WAV needs no encoder, and Ogg tries the browser's own one first.
    const needsEngine = !engine && format !== 'wav' && format !== 'ogg';
    const bitrate = bitrates[format] ?? info.defaultBitrate;
    const frames = frameCount(pcm);
    const after = frames / pcm.sampleRate;
    const estimate = estimateSize(format, bitrate, frames, pcm.channels.length, pcm.sampleRate);
    const fresh = result && result.source === pcm && result.name === exportName(sourceName, format) ? result : null;

    const run = async () => {
        const exported = await onExport(format, bitrate);
        if (!exported) return;
        setResult({ ...exported, source: pcm });
        save(exported);
    };

    return (
        <section aria-labelledby="audio-export-heading" className="panel space-y-5 p-5">
            <StepHeading step={step}>
                <span id="audio-export-heading">Export</span>
            </StepHeading>

            <fieldset className="grid grid-cols-2 gap-2" disabled={busy}>
                <legend className="sr-only">Format</legend>
                {FORMATS.map((option) => (
                    <ChoiceCard
                        key={option.id}
                        name="audio-export-format"
                        checked={format === option.id}
                        onSelect={() => setFormat(option.id)}
                        title={option.label}
                        detail={option.hint}
                        numeric={false}
                    />
                ))}
            </fieldset>

            {info.bitrates && (
                <div className="space-y-1">
                    <label htmlFor={bitrateId} className="text-xs font-medium text-gray-600">
                        Quality
                    </label>
                    <select
                        id={bitrateId}
                        className="field font-mono tabular-nums"
                        value={bitrate}
                        disabled={busy}
                        onChange={(event) => setBitrates((prev) => ({ ...prev, [format]: Number(event.target.value) }))}
                    >
                        {info.bitrates.map((kbps) => (
                            <option key={kbps} value={kbps}>
                                {kbps} kbps
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <dl className="text-sm">
                <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-gray-200 py-2">
                    <dt className="text-gray-600">Length</dt>
                    <dd className="font-mono tabular-nums text-ink">
                        {formatDuration(before.duration)} → {formatDuration(after)}
                    </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-gray-200 py-2">
                    <dt className="text-gray-600">Loudness</dt>
                    <dd className="font-mono tabular-nums text-ink">
                        {lufs(before.loudness)} → {lufs(props.loudness)} LUFS
                    </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-gray-200 py-2">
                    <dt className="text-gray-600">Size</dt>
                    <dd className="font-mono tabular-nums text-ink">
                        {formatBytes(before.size)} → {fresh ? '' : format === 'wav' ? '' : 'about '}
                        {formatBytes(fresh ? fresh.blob.size : estimate)}
                    </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                    <dt className="text-gray-600">File</dt>
                    <dd className="min-w-0 text-right font-mono break-all text-ink">
                        {exportName(sourceName, format)}
                    </dd>
                </div>
            </dl>

            <div className="space-y-3">
                {props.busy?.task === 'export' && <BusyBar busy={props.busy} onCancel={props.onCancel} />}
                <Button
                    type="button"
                    className="w-full gap-2 font-semibold"
                    onClick={() => void run()}
                    disabled={busy || needsEngine}
                >
                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                    Export {info.label}
                </Button>
                {/* Mounted before it has text, so screen readers announce the save */}
                <p className="text-center text-xs text-gray-600 empty:hidden" role="status">
                    {fresh && (
                        <>
                            Saved {fresh.name}.{' '}
                            <button
                                type="button"
                                onClick={() => save(fresh)}
                                className="inline-flex min-h-11 items-center rounded font-medium text-primary-800 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                Download again
                            </button>
                        </>
                    )}
                </p>
                <p className="text-xs text-gray-600">
                    MP3, M4A, FLAC, speed and loudness use the video engine. WAV works without it.
                </p>
                <DownloadRows ids={['ffmpeg']} />
            </div>
        </section>
    );
}
