'use client';

import { useId, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { BusyBar } from '@/features/audio-editor/components/busy-bar';
import { ChoiceCard } from '@/features/audio-editor/components/choice-card';
import type { BusyState } from '@/features/audio-editor/hooks/use-engine-job';
import { formatBytes, formatInfo, FORMATS } from '@/features/audio-editor/lib/formats';
import { downloadAll } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { OutputFormat, SavedResult, SaveOptions } from '../hooks/use-reverb-echo';
import { TARGET_LUFS } from '../lib/render';

interface SavePanelProps {
    step: number;
    isVideo: boolean;
    busy: BusyState | null;
    onCancel: () => void;
    onSave: (options: SaveOptions) => Promise<SavedResult | null>;
    /** Changes whenever the settings or the file change, so an old result is not offered as current. */
    version: unknown;
}

const download = (result: SavedResult) => void downloadAll([{ name: result.name, blob: result.blob }], result.name);

function Option(props: { checked: boolean; onChange: (checked: boolean) => void; label: string; hint: string }) {
    return (
        <label className="flex cursor-pointer items-start gap-3 py-1">
            <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-primary"
                checked={props.checked}
                onChange={(event) => props.onChange(event.target.checked)}
            />
            <span className="space-y-0.5">
                <span className="block text-sm font-medium text-ink">{props.label}</span>
                <span className="block text-xs text-gray-600">{props.hint}</span>
            </span>
        </label>
    );
}

/** Output choice and the one main action of the page. */
export function SavePanel({ step, isVideo, busy, onCancel, onSave, version }: SavePanelProps) {
    const bitrateId = useId();
    const [format, setFormat] = useState<OutputFormat>(isVideo ? 'video' : 'mp3');
    const [bitrates, setBitrates] = useState<Partial<Record<OutputFormat, number>>>({});
    const [keepTail, setKeepTail] = useState(true);
    const [holdLastFrame, setHoldLastFrame] = useState(false);
    const [evenLoudness, setEvenLoudness] = useState(true);
    const [saved, setSaved] = useState<(SavedResult & { version: unknown }) | null>(null);
    const engine = useDownloaded('ffmpeg');

    const info = format === 'video' ? null : formatInfo(format);
    const bitrate = info ? (bitrates[format] ?? info.defaultBitrate) : 0;
    // WAV needs no encoder, and Ogg tries the browser's own one first
    const needsEngine = !engine && format !== 'wav' && format !== 'ogg';
    const fresh = saved && saved.version === version ? saved : null;

    const choices: Array<{ id: OutputFormat; title: string; detail: string }> = [
        ...(isVideo ? [{ id: 'video' as const, title: 'Video', detail: 'Picture kept, new sound' }] : []),
        ...FORMATS.map((option) => ({ id: option.id, title: option.label, detail: option.hint })),
    ];

    const run = async () => {
        const result = await onSave({ format, bitrate, keepTail, holdLastFrame, evenLoudness });
        if (!result) return;
        setSaved({ ...result, version });
        download(result);
    };

    return (
        <section aria-labelledby="reverb-save-heading" className="panel space-y-5 p-5">
            <StepHeading step={step}>
                <span id="reverb-save-heading">Save</span>
            </StepHeading>

            <fieldset className="grid grid-cols-2 gap-2" disabled={busy !== null}>
                <legend className="sr-only">Format</legend>
                {choices.map((choice) => (
                    <ChoiceCard
                        key={choice.id}
                        name="reverb-format"
                        checked={format === choice.id}
                        onSelect={() => setFormat(choice.id)}
                        title={choice.title}
                        detail={choice.detail}
                        numeric={false}
                    />
                ))}
            </fieldset>

            {info?.bitrates && (
                <div className="space-y-1">
                    <label htmlFor={bitrateId} className="text-xs font-medium text-gray-600">
                        Quality
                    </label>
                    <select
                        id={bitrateId}
                        className="field font-mono tabular-nums"
                        value={bitrate}
                        disabled={busy !== null}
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

            <fieldset className="space-y-1" disabled={busy !== null}>
                <legend className="sr-only">Options</legend>
                <Option
                    checked={evenLoudness}
                    onChange={setEvenLoudness}
                    label="Even out loudness"
                    hint={`${TARGET_LUFS} LUFS with peaks under -1.5 dB, the level social video and streaming use.`}
                />
                {format === 'video' ? (
                    <Option
                        checked={holdLastFrame}
                        onChange={setHoldLastFrame}
                        label="Hold the last frame while the echo fades"
                        hint="Makes the video longer and re-encodes the picture, which is slower. Off keeps the picture untouched and the length the same."
                    />
                ) : (
                    <Option
                        checked={keepTail}
                        onChange={setKeepTail}
                        label="Let the echo ring out at the end"
                        hint="Adds the fade time after the last word instead of cutting it off."
                    />
                )}
            </fieldset>

            <div className="space-y-3">
                {busy?.task === 'export' && <BusyBar busy={busy} onCancel={onCancel} />}
                <Button
                    type="button"
                    className="w-full gap-2 font-semibold"
                    onClick={() => void run()}
                    disabled={busy !== null || needsEngine}
                >
                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                    Save {info ? info.label : 'video'}
                </Button>
                {/* Mounted before it has text, so screen readers announce the save */}
                <p className="text-center text-xs text-gray-600 empty:hidden" role="status">
                    {fresh && (
                        <>
                            Saved {fresh.name} ({formatBytes(fresh.blob.size)}).{' '}
                            <button
                                type="button"
                                onClick={() => download(fresh)}
                                className="inline-flex min-h-11 items-center rounded font-medium text-primary-800 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                Download again
                            </button>
                        </>
                    )}
                </p>
                <p className="text-xs text-gray-600">
                    Video, MP3, M4A and FLAC use the audio engine. WAV and Ogg work without it.
                </p>
                <DownloadRows ids={['ffmpeg']} />
            </div>
        </section>
    );
}
