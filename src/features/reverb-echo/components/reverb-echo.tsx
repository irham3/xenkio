'use client';

import { StartSheet } from '@/components/tools/start-sheet';
import { ReverbScene } from './reverb-scene';
import { useEffect, useMemo, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DownloadRows } from '@/components/tools/download-rows';
import { Switch } from '@/components/ui/switch';
import { BusyBar } from '@/features/audio-editor/components/busy-bar';
import { ChoiceCard } from '@/features/audio-editor/components/choice-card';
import { formatTime } from '@/features/audio-editor/lib/time';
import { useMediaQuery } from '@/hooks';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { usePreview } from '../hooks/use-preview';
import { useReverbEcho } from '../hooks/use-reverb-echo';
import { PRESETS, type EffectSettings } from '../lib/settings';
import { PhoneDock } from './phone-dock';
import { MiniPlayer, Player, type PlayerProps } from './player';
import { SavePanel } from './save-panel';
import { SettingSlider } from './setting-slider';

/** Audio and video types; extensions sit under concrete types for files whose type the system does not know. */
const ACCEPT = {
    'audio/*': [],
    'video/*': [],
    'audio/mpeg': ['.mp3'],
    'audio/wav': ['.wav'],
    'audio/mp4': ['.m4a', '.aac'],
    'audio/ogg': ['.ogg', '.oga', '.opus'],
    'audio/flac': ['.flac'],
    'video/x-matroska': ['.mkv'],
};

const percent = (value: number) => `${Math.round(value * 100)}%`;
const decibels = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(1)} dB`;
const seconds = (value: number) => `${value.toFixed(1)} s`;
const millis = (value: number) => `${Math.round(value)} ms`;
const hertz = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)} kHz` : `${Math.round(value)} Hz`);

function SwitchRow(props: {
    label: string;
    hint: string;
    checked: boolean;
    onChange: (on: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <label className="flex cursor-pointer items-start justify-between gap-4">
            <span className="space-y-0.5">
                <span className="block font-semibold text-ink">{props.label}</span>
                <span className="block text-[0.9375rem] text-gray-600">{props.hint}</span>
            </span>
            <Switch
                checked={props.checked}
                onCheckedChange={props.onChange}
                disabled={props.disabled}
                className="mt-0.5"
            />
        </label>
    );
}

/** Adds reverb and echo to the sound of an audio file or a video, with a live preview, all in the browser. */
export function ReverbEcho() {
    const tool = useReverbEcho();
    const { pcm, settings, busy } = tool;
    const [bypass, setBypass] = useState(false);
    const [loop, setLoop] = useState(true);
    const wide = useMediaQuery('(min-width: 54rem)');
    const noiseModel = useDownloaded('rnnoise');
    const preview = usePreview(pcm, tool.levelGain, tool.spectrum, settings, bypass, loop);
    useLeaveGuard(busy !== null, tool.cancel);

    const videoUrl = useMemo(
        () => (tool.file && tool.isVideo ? URL.createObjectURL(tool.file) : null),
        [tool.file, tool.isVideo],
    );
    useEffect(() => () => (videoUrl ? URL.revokeObjectURL(videoUrl) : undefined), [videoUrl]);

    const dropzone = useDropzone({
        onDrop: (files) => files[0] && void tool.open(files[0]),
        accept: ACCEPT,
        multiple: false,
        noClick: true,
        noKeyboard: true,
        disabled: busy !== null,
        onDropRejected: () => tool.setError('That file type is not supported. Choose an audio file or a video.'),
    });

    const { getRootProps, getInputProps, isDragActive, open } = dropzone;

    const set =
        <K extends keyof EffectSettings>(key: K) =>
        (value: EffectSettings[K]) =>
            tool.change(key, value);
    const presetLabel = PRESETS.find((preset) => preset.id === tool.preset)?.label ?? '';

    const player: PlayerProps | null = pcm && {
        preview,
        channels: pcm.channels,
        bypass,
        onBypass: setBypass,
        loop,
        onLoop: setLoop,
        videoUrl,
    };
    const savePanel = (
        <SavePanel
            key={`${tool.file?.name}:${tool.isVideo}`}
            isVideo={tool.isVideo}
            busy={busy}
            onCancel={tool.cancel}
            onSave={tool.save}
            version={`${tool.file?.name}:${tool.file?.lastModified}:${JSON.stringify(settings)}`}
        />
    );

    return (
        // Before a file is open the start sheet takes the drop itself.
        <div {...(pcm ? getRootProps() : {})} className="relative w-full space-y-6 outline-none">
            {pcm && <input {...getInputProps()} aria-label="Choose an audio file or a video" />}
            {isDragActive && pcm && (
                <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-3xl border-2 border-dashed border-primary bg-primary-50/90">
                    <p className="text-base font-semibold text-ink">Drop to open this file instead</p>
                </div>
            )}

            {!pcm ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop audio or a video here"
                    hint="MP3, WAV, M4A, Ogg or FLAC, or an MP4, MOV, WebM or MKV video. The file stays on this device"
                    action="Choose a file"
                    inputLabel="Choose an audio file or a video"
                    onFiles={(files) => files[0] && void tool.open(files[0])}
                    disabled={busy !== null}
                    scene={<ReverbScene />}
                />
            ) : null}

            {tool.needsEngine && (
                <div>
                    <DownloadRows ids={['ffmpeg']} />
                    <p className="text-gray-600">Download the engine under Models and engines above, then try again.</p>
                </div>
            )}

            {tool.error && (
                <div role="alert" className="flex items-start gap-3 bg-error-50 px-4 py-2 text-error-600">
                    <p className="min-w-0 flex-1 py-2">{tool.error}</p>
                    <button type="button" onClick={() => tool.setError(null)} className="link-action">
                        Dismiss
                    </button>
                </div>
            )}

            {busy?.task === 'open' && <BusyBar busy={busy} onCancel={tool.cancel} />}

            {pcm && (
                <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem] min-[54rem]:items-start">
                    <section aria-labelledby="reverb-adjust-heading" className="min-w-0 space-y-6">
                        <h2 id="reverb-adjust-heading" className="sr-only">
                            Adjust while it plays
                        </h2>
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="min-w-0 text-gray-600">
                                <span className="font-semibold break-all text-ink">{tool.file?.name}</span>
                                <span className="block tabular-nums">
                                    {formatTime(preview.duration)}, {(pcm.sampleRate / 1000).toFixed(1)} kHz
                                </span>
                            </p>
                            <button type="button" className="btn-secondary" onClick={open} disabled={busy !== null}>
                                Choose another file
                            </button>
                        </div>

                        <fieldset className="space-y-2">
                            <legend className="float-left mb-2 w-full text-xl font-semibold text-ink">Space</legend>
                            <div className="clear-left grid grid-cols-2 gap-x-4 sm:grid-cols-3">
                                {PRESETS.map((preset) => (
                                    <ChoiceCard
                                        key={preset.id}
                                        name="reverb-preset"
                                        checked={tool.preset === preset.id}
                                        onSelect={() => tool.choosePreset(preset.id)}
                                        title={preset.label}
                                        detail={preset.hint}
                                        numeric={false}
                                    />
                                ))}
                            </div>
                            {tool.adjusted && (
                                <div className="flex flex-wrap items-center gap-x-4 text-gray-600">
                                    <span>{presetLabel}, adjusted.</span>
                                    <button type="button" className="link-action" onClick={tool.reset}>
                                        Reset to {presetLabel}
                                    </button>
                                </div>
                            )}
                        </fieldset>

                        <SwitchRow
                            label="Studio voice"
                            hint="Takes off rumble and boom, makes words clearer and evens the level, like a studio microphone. Turn it off for music."
                            checked={settings.studioVoice}
                            onChange={set('studioVoice')}
                        />

                        <div className="space-y-3">
                            <SwitchRow
                                label="Reduce background noise"
                                hint="Takes out hiss, hum and room noise so the reverb does not make them louder. Made for speech."
                                checked={tool.noiseReduced}
                                onChange={(on) => void tool.reduceBackgroundNoise(on)}
                                disabled={busy !== null || (!noiseModel && !tool.noiseReduced)}
                            />
                            {busy?.task === 'edit' && <BusyBar busy={busy} onCancel={tool.cancel} />}
                            {!noiseModel && <DownloadRows ids={['rnnoise']} />}
                        </div>

                        <div className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                            <h3 className="text-xl font-semibold text-ink">Reverb</h3>
                            <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
                                <SettingSlider
                                    name="wetDb"
                                    label="Reverb level"
                                    hint="0 dB is as loud as the voice."
                                    value={settings.wetDb}
                                    format={decibels}
                                    onChange={set('wetDb')}
                                />
                                <SettingSlider
                                    name="decay"
                                    label="Length"
                                    hint="How long the reverb takes to die away."
                                    value={settings.decay}
                                    format={seconds}
                                    onChange={set('decay')}
                                />
                                <SettingSlider
                                    name="preDelay"
                                    label="Pre-delay"
                                    hint="Gap before it starts; more keeps words clear."
                                    value={settings.preDelay}
                                    format={millis}
                                    onChange={set('preDelay')}
                                />
                                <SettingSlider
                                    name="size"
                                    label="Space size"
                                    hint="Where the first reflections land."
                                    value={settings.size}
                                    format={percent}
                                    onChange={set('size')}
                                />
                                <SettingSlider
                                    name="lowCut"
                                    label="Low cut"
                                    hint="Raise it if the reverb booms."
                                    value={settings.lowCut}
                                    format={hertz}
                                    onChange={set('lowCut')}
                                />
                                <SettingSlider
                                    name="highCut"
                                    label="High cut"
                                    hint="Lower it for a darker, softer reverb."
                                    value={settings.highCut}
                                    format={hertz}
                                    onChange={set('highCut')}
                                />
                                <SettingSlider
                                    name="dry"
                                    label="Original sound"
                                    value={settings.dry}
                                    format={percent}
                                    onChange={set('dry')}
                                />
                            </div>
                        </div>

                        <div className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                            <SwitchRow
                                label="Echo"
                                hint="Separate repeats on top of the reverb."
                                checked={settings.echoOn}
                                onChange={set('echoOn')}
                            />
                            {settings.echoOn && (
                                <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
                                    <SettingSlider
                                        name="echoTime"
                                        label="Time between repeats"
                                        value={settings.echoTime}
                                        format={millis}
                                        onChange={set('echoTime')}
                                    />
                                    <SettingSlider
                                        name="echoFeedback"
                                        label="Repeats"
                                        hint="Higher keeps repeating longer."
                                        value={settings.echoFeedback}
                                        format={percent}
                                        onChange={set('echoFeedback')}
                                    />
                                    <SettingSlider
                                        name="echoLevel"
                                        label="Echo level"
                                        value={settings.echoLevel}
                                        format={percent}
                                        onChange={set('echoLevel')}
                                    />
                                    <SettingSlider
                                        name="echoTone"
                                        label="Echo tone"
                                        hint="Lower is darker, like a far wall."
                                        value={settings.echoTone}
                                        format={hertz}
                                        onChange={set('echoTone')}
                                    />
                                </div>
                            )}
                        </div>
                    </section>

                    {wide && player && (
                        <aside aria-label="Listen and save" className="tool-side-ruled min-w-0 space-y-4">
                            <Player {...player} />
                            <div className="space-y-3 border-t border-dashed border-gray-300 pt-4">
                                <h2 className="text-xl font-semibold text-ink">Save</h2>
                                {savePanel}
                            </div>
                        </aside>
                    )}
                </div>
            )}
            {!wide && player && <PhoneDock player={<MiniPlayer {...player} />}>{savePanel}</PhoneDock>}
        </div>
    );
}
