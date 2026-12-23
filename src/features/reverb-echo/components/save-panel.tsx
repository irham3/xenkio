'use client';

import { useState } from 'react';
import { Fold } from '@/components/shared/fold';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { BusyBar } from '@/features/audio-editor/components/busy-bar';
import { FormatField } from '@/features/audio-editor/components/format-field';
import type { BusyState } from '@/features/audio-editor/hooks/use-engine-job';
import { formatBytes, formatInfo, FORMATS } from '@/features/audio-editor/lib/formats';
import { downloadAll } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { OutputFormat, SavedResult, SaveOptions } from '../hooks/use-reverb-echo';
import { TARGET_LUFS } from '../lib/render';

interface SavePanelProps {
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
                className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                checked={props.checked}
                onChange={(event) => props.onChange(event.target.checked)}
            />
            <span className="space-y-0.5">
                <span className="block text-ink">{props.label}</span>
                <span className="block text-[0.9375rem] text-gray-600">{props.hint}</span>
            </span>
        </label>
    );
}

const VIDEO = { id: 'video' as const, label: 'Video', hint: 'Picture kept, new sound', bitrates: null };

/** Output choice and the one main action of the page. */
export function SavePanel({ isVideo, busy, onCancel, onSave, version }: SavePanelProps) {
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

    const run = async () => {
        const result = await onSave({ format, bitrate, keepTail, holdLastFrame, evenLoudness });
        if (!result) return;
        setSaved({ ...result, version });
        download(result);
    };

    return (
        <div className="space-y-3">
            <FormatField<OutputFormat>
                options={isVideo ? [VIDEO, ...FORMATS] : FORMATS}
                value={format}
                onChange={setFormat}
                bitrate={bitrate}
                onBitrate={(kbps) => setBitrates((prev) => ({ ...prev, [format]: kbps }))}
                disabled={busy !== null}
            />

            <Fold label="More options">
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
            </Fold>

            {needsEngine && (
                <div className="space-y-1">
                    <p className="text-[0.9375rem] text-gray-600">
                        This format needs the video engine. Download it at the top of the tool, or choose WAV.
                    </p>
                    <DownloadRows ids={['ffmpeg']} />
                </div>
            )}

            <div className="tool-action space-y-3">
                {busy?.task === 'export' && <BusyBar busy={busy} onCancel={onCancel} />}
                <button
                    type="button"
                    className="btn-primary min-h-12 w-full"
                    onClick={() => void run()}
                    disabled={busy !== null || needsEngine}
                >
                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                    Save {info ? info.label : 'video'}
                </button>
                {/* Mounted before it has text, so screen readers announce the save */}
                <p className="text-center text-gray-600 empty:hidden" role="status">
                    {fresh && (
                        <>
                            Saved {fresh.name} ({formatBytes(fresh.blob.size)}).{' '}
                            <button type="button" onClick={() => download(fresh)} className="link-action">
                                Download again
                            </button>
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}
