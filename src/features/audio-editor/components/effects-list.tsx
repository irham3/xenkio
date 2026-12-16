'use client';

import { useId, useState, type ReactNode } from 'react';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { Slider } from '@/components/ui/slider';
import { PRESETS, type PresetId } from '@/features/reverb-echo/lib/settings';
import { LOUDNESS_TARGETS, MAX_SPEED, MIN_SPEED, type LoudnessTarget } from '../lib/ffmpeg-args';
import { DEFAULT_SILENCE, type SilenceOptions } from '../lib/pcm';
import { PODCAST_LUFS } from '../lib/podcast';
import { ChoiceCard } from './choice-card';

interface EffectsListProps {
    hasSelection: boolean;
    isMono: boolean;
    duration: number;
    onFadeIn: (seconds: number) => void;
    onFadeOut: (seconds: number) => void;
    onGain: (db: number) => void;
    onNormalize: (target: LoudnessTarget) => void;
    onDenoise: () => void;
    onPodcast: () => void;
    onReverb: (preset: PresetId) => void;
    onSpeed: (rate: number) => void;
    onRemoveSilence: (options: SilenceOptions) => void;
    onMono: () => void;
    onReverse: () => void;
}

interface RowProps {
    title: string;
    hint: string;
    action: ReactNode;
    children?: ReactNode;
}

function Row({ title, hint, action, children }: RowProps) {
    return (
        <div className="space-y-3 border-b border-dashed border-gray-200 py-4 last:border-b-0">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="text-sm font-medium text-ink">{title}</h3>
                    <p className="text-xs text-gray-600">{hint}</p>
                </div>
                <div className="shrink-0">{action}</div>
            </div>
            {children}
        </div>
    );
}

interface LabelledSliderProps {
    label: string;
    value: number;
    readout: string;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
}

function LabelledSlider({ label, value, readout, min, max, step, onChange }: LabelledSliderProps) {
    const id = useId();
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
                <span id={id} className="text-xs font-medium text-gray-600">
                    {label}
                </span>
                <span className="font-mono text-xs tabular-nums text-gray-600">{readout}</span>
            </div>
            <Slider
                aria-labelledby={id}
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
            />
        </div>
    );
}

const actionButton = (label: string, onClick: () => void, disabled = false, name?: string) => (
    <Button type="button" variant="outline" onClick={onClick} disabled={disabled} aria-label={name}>
        {label}
    </Button>
);

/** Most rows end in an Apply button, so each one names its effect for screen readers. */
const applyButton = (effect: string, onClick: () => void, disabled = false) =>
    actionButton('Apply', onClick, disabled, `Apply ${effect}`);

/** The effects that change sound rather than length: one row each, applied with its own button. */
export function EffectsList(props: EffectsListProps) {
    const [fadeIn, setFadeIn] = useState(2);
    const [fadeOut, setFadeOut] = useState(3);
    const [gain, setGain] = useState(3);
    const [target, setTarget] = useState<LoudnessTarget>(-16);
    const [speed, setSpeed] = useState(1.25);
    const [space, setSpace] = useState<PresetId>('studio');
    const [silence, setSilence] = useState<SilenceOptions>(DEFAULT_SILENCE);
    const maxFade = Math.max(0.1, Math.min(10, Math.floor(props.duration * 10) / 10));
    const scope = props.hasSelection ? 'Applies to the selection' : 'Applies to the whole clip';
    const engine = useDownloaded('ffmpeg');
    const noise = useDownloaded('rnnoise');
    const signed = (db: number) => `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`;

    return (
        <div>
            <Row
                title="Podcast preset"
                hint={`Noise reduction, a gentle compressor and ${PODCAST_LUFS} LUFS in one step. For speech. Applies to the whole clip.`}
                action={applyButton('podcast preset', props.onPodcast, !noise || !engine)}
            >
                <DownloadRows ids={['rnnoise', 'ffmpeg']} />
            </Row>
            <Row
                title="Reduce noise"
                hint={`Takes hiss, hum and room noise out of speech (RNNoise). Not for music. ${scope}.`}
                action={applyButton('noise reduction', props.onDenoise, !noise)}
            >
                <DownloadRows ids={['rnnoise']} />
            </Row>
            <Row
                title="Normalise loudness"
                hint="Sets the average loudness (EBU R128) and keeps peaks under −1.5 dB"
                action={applyButton('loudness', () => props.onNormalize(target), !engine)}
            >
                <fieldset className="grid min-w-0 grid-cols-3 gap-2">
                    <legend className="sr-only">Loudness target</legend>
                    {LOUDNESS_TARGETS.map((option) => (
                        <ChoiceCard
                            key={option.lufs}
                            name="loudness-target"
                            checked={target === option.lufs}
                            onSelect={() => setTarget(option.lufs)}
                            title={option.label}
                            detail={`${option.lufs} LUFS`}
                        />
                    ))}
                </fieldset>
                <p className="text-xs text-gray-600">
                    {LOUDNESS_TARGETS.find((option) => option.lufs === target)?.hint}
                </p>
                <DownloadRows ids={['ffmpeg']} />
            </Row>
            <details>
                <summary className="min-h-11 cursor-pointer content-center rounded-md text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    More effects: reverb, fades, volume, speed, silence, mono, reverse
                </summary>
                <Row
                    title="Reverb and echo"
                    hint="Puts the sound in a space. Adds its ring-out at the end. Applies to the whole clip"
                    action={applyButton('reverb', () => props.onReverb(space))}
                >
                    <select
                        aria-label="Space"
                        value={space}
                        onChange={(event) => {
                            const preset = PRESETS.find((option) => option.id === event.target.value);
                            if (preset) setSpace(preset.id);
                        }}
                        className="field"
                    >
                        {PRESETS.map((preset) => (
                            <option key={preset.id} value={preset.id}>
                                {preset.label}: {preset.hint.toLowerCase()}
                            </option>
                        ))}
                    </select>
                </Row>
                <Row
                    title="Fade in"
                    hint="Rises from silence at the start"
                    action={applyButton('fade in', () => props.onFadeIn(Math.min(fadeIn, maxFade)))}
                >
                    <LabelledSlider
                        label="Length"
                        value={Math.min(fadeIn, maxFade)}
                        readout={`${Math.min(fadeIn, maxFade).toFixed(1)} s`}
                        min={0.1}
                        max={maxFade}
                        step={0.1}
                        onChange={setFadeIn}
                    />
                </Row>
                <Row
                    title="Fade out"
                    hint="Falls to silence at the end"
                    action={applyButton('fade out', () => props.onFadeOut(Math.min(fadeOut, maxFade)))}
                >
                    <LabelledSlider
                        label="Length"
                        value={Math.min(fadeOut, maxFade)}
                        readout={`${Math.min(fadeOut, maxFade).toFixed(1)} s`}
                        min={0.1}
                        max={maxFade}
                        step={0.1}
                        onChange={setFadeOut}
                    />
                </Row>
                <Row title="Volume" hint={scope} action={applyButton('volume', () => props.onGain(gain), gain === 0)}>
                    <LabelledSlider
                        label="Change"
                        value={gain}
                        readout={signed(gain)}
                        min={-20}
                        max={20}
                        step={0.5}
                        onChange={setGain}
                    />
                </Row>
                <Row
                    title="Speed"
                    hint="Faster or slower at the same pitch. Uses the video engine"
                    action={applyButton('speed', () => props.onSpeed(speed), speed === 1 || !engine)}
                >
                    <LabelledSlider
                        label="Speed"
                        value={speed}
                        readout={`${speed.toFixed(2)}×`}
                        min={MIN_SPEED}
                        max={MAX_SPEED}
                        step={0.05}
                        onChange={setSpeed}
                    />
                </Row>
                <Row
                    title="Remove silence"
                    hint="Shortens long pauses, leaving 0.1 s at each side"
                    action={applyButton('silence removal', () => props.onRemoveSilence(silence))}
                >
                    <LabelledSlider
                        label="Quieter than"
                        value={silence.thresholdDb}
                        readout={`${silence.thresholdDb} dB`}
                        min={-70}
                        max={-20}
                        step={1}
                        onChange={(thresholdDb) => setSilence((prev) => ({ ...prev, thresholdDb }))}
                    />
                    <LabelledSlider
                        label="For at least"
                        value={silence.minSilence}
                        readout={`${silence.minSilence.toFixed(1)} s`}
                        min={0.3}
                        max={3}
                        step={0.1}
                        onChange={(minSilence) => setSilence((prev) => ({ ...prev, minSilence }))}
                    />
                </Row>
                <Row
                    title="Mono"
                    hint={props.isMono ? 'Already one channel' : 'Mixes left and right into one channel'}
                    action={actionButton('Make mono', props.onMono, props.isMono)}
                />
                <Row
                    title="Reverse"
                    hint={`Plays backwards. ${scope}`}
                    action={actionButton('Reverse', props.onReverse)}
                />
            </details>
        </div>
    );
}
