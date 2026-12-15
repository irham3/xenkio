import { useCallback, useMemo, useState } from 'react';
import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { useEngineJob } from '@/features/audio-editor/hooks/use-engine-job';
import { decodeFile } from '@/features/audio-editor/lib/decode';
import { reduceNoise } from '@/features/audio-editor/lib/denoise';
import { encodeAudio } from '@/features/audio-editor/lib/engine';
import { formatInfo, type ExportFormat } from '@/features/audio-editor/lib/formats';
import type { Pcm } from '@/features/audio-editor/lib/pcm';
import { encodeWav } from '@/features/audio-editor/lib/wav';
import { renderEffect } from '../lib/render';
import { DEFAULT_PRESET, presetSettings, tailSeconds, type EffectSettings, type PresetId } from '../lib/settings';
import { replaceVideoSound, videoOutput } from '../lib/video';
import { soundSpectrum } from '../lib/spectrum';
import { pickVoiceChannel, studioLevelGain } from '../lib/voice';

/** `video` keeps the picture and replaces its sound; the others save the sound alone. */
export type OutputFormat = ExportFormat | 'video';

export interface SaveOptions {
    format: OutputFormat;
    bitrate: number;
    /** Sound only: make room at the end for the reverb and echo to fade. */
    keepTail: boolean;
    /** Video only: hold the last frame while the echo fades (re-encodes the picture). */
    holdLastFrame: boolean;
    /** Bring the result to -14 LUFS with peaks under -1.5 dBFS. */
    evenLoudness: boolean;
}

export interface SavedResult {
    blob: Blob;
    name: string;
}

/** True when the file has a picture track, so the result can be saved as a video again. */
async function hasPicture(file: File): Promise<boolean> {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
        return (await input.getPrimaryVideoTrack()) !== null;
    } catch {
        return false;
    } finally {
        input.dispose();
    }
}

const sameSettings = (a: EffectSettings, b: EffectSettings) =>
    (Object.keys(a) as Array<keyof EffectSettings>).every((key) => a[key] === b[key]);

export function outputName(sourceName: string, format: OutputFormat, holdLastFrame: boolean): string {
    const base = sourceName.replace(/\.[^/.]+$/, '').trim() || 'sound';
    const ext = format === 'video' ? videoOutput(sourceName, holdLastFrame).ext : formatInfo(format).ext;
    return `${base}-reverb.${ext}`;
}

/** The opened file, its decoded sound, the effect settings and the slow work of opening and saving. */
export function useReverbEcho() {
    const { busy, error, setError, needsEngine, run, cancel } = useEngineJob();
    const [file, setFile] = useState<File | null>(null);
    const [original, setOriginal] = useState<Pcm | null>(null);
    /** The sound with background noise reduced, made the first time it is asked for. */
    const [cleaned, setCleaned] = useState<Pcm | null>(null);
    const [noiseReduced, setNoiseReduced] = useState(false);
    const [isVideo, setIsVideo] = useState(false);
    const pcm = noiseReduced && cleaned ? cleaned : original;
    const levelGain = useMemo(() => (pcm ? studioLevelGain(pcm) : 1), [pcm]);
    const spectrum = useMemo(() => (pcm ? soundSpectrum(pcm.channels) : new Float64Array(0)), [pcm]);
    const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
    const [settings, setSettings] = useState<EffectSettings>(() => presetSettings(DEFAULT_PRESET));

    const open = useCallback(
        async (next: File) => {
            const opened = await run('open', 'Reading the sound', async (job) => {
                const [decoded, picture] = await Promise.all([decodeFile(next, null, job), hasPicture(next)]);
                return { sound: pickVoiceChannel(decoded), picture };
            });
            if (!opened) return;
            setFile(next);
            setOriginal(opened.sound);
            setCleaned(null);
            setNoiseReduced(false);
            setIsVideo(opened.picture);
        },
        [run],
    );

    const reduceBackgroundNoise = useCallback(
        async (on: boolean) => {
            if (!on || cleaned || !original) {
                setNoiseReduced(on);
                return;
            }
            const result = await run('edit', 'Reducing background noise', (job) => reduceNoise(original, null, job));
            if (!result) return;
            setCleaned(result);
            setNoiseReduced(true);
        },
        [cleaned, original, run],
    );

    const close = useCallback(() => {
        setFile(null);
        setOriginal(null);
        setCleaned(null);
        setNoiseReduced(false);
        setIsVideo(false);
        setError(null);
    }, [setError]);

    const choosePreset = useCallback((id: PresetId) => {
        setPreset(id);
        setSettings(presetSettings(id));
    }, []);

    const change = useCallback(
        <K extends keyof EffectSettings>(key: K, value: EffectSettings[K]) =>
            setSettings((prev) => ({ ...prev, [key]: value })),
        [],
    );

    const adjusted = useMemo(() => !sameSettings(settings, presetSettings(preset)), [settings, preset]);
    const reset = useCallback(() => setSettings(presetSettings(preset)), [preset]);

    const save = useCallback(
        async (options: SaveOptions): Promise<SavedResult | null> => {
            if (!file || !pcm) return null;
            const { format } = options;
            const toVideo = format === 'video';
            const label = toVideo ? 'Saving the video' : `Saving ${formatInfo(format).label}`;
            const blob = await run('export', label, async (job) => {
                // A video without a held frame keeps its length, so the sound stays in step with the picture
                const keepTail = toVideo ? options.holdLastFrame : options.keepTail;
                const processed = await renderEffect(
                    pcm,
                    settings,
                    { keepTail, levelGain, spectrum, evenLoudness: options.evenLoudness },
                    job.signal,
                );
                if (toVideo) {
                    const hold = options.holdLastFrame ? tailSeconds(settings) : 0;
                    return replaceVideoSound(file, processed, hold, job);
                }
                if (format === 'wav') return encodeWav(processed);
                return encodeAudio(processed, format, options.bitrate, job);
            });
            return blob ? { blob, name: outputName(file.name, format, toVideo && options.holdLastFrame) } : null;
        },
        [file, pcm, settings, levelGain, spectrum, run],
    );

    return {
        file,
        pcm,
        isVideo,
        levelGain,
        spectrum,
        noiseReduced,
        reduceBackgroundNoise,
        preset,
        settings,
        adjusted,
        busy,
        error,
        setError,
        needsEngine,
        cancel,
        open,
        close,
        choosePreset,
        change,
        reset,
        save,
    };
}
