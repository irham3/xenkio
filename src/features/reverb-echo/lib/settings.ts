/** Everything that shapes the sound. Times in ms unless named in seconds. */
export interface EffectSettings {
    /** Shapes the voice like a studio microphone first: low rumble off, less boom, clearer words, light compression. */
    studioVoice: boolean;
    /** Level of the original sound, 0..1. */
    dry: number;
    /** Level of the reverb against the original, in dB: 0 is as loud as the original. */
    wetDb: number;
    /** Seconds for the reverb to fall by 60 dB. */
    decay: number;
    /** 0 is a small, close space; 1 a very large one with late, spread-out first reflections. */
    size: number;
    /** Gap before the reverb starts, in ms. */
    preDelay: number;
    /** Reverb below this frequency is removed, so it does not boom. */
    lowCut: number;
    /** Reverb above this frequency is removed, so it sounds darker. */
    highCut: number;
    echoOn: boolean;
    /** Time between repeats, in ms. */
    echoTime: number;
    /** Share of each repeat fed into the next one, 0..0.9. */
    echoFeedback: number;
    /** Level of the repeats, 0..1. */
    echoLevel: number;
    /** Each repeat loses the treble above this frequency, like a real echo. */
    echoTone: number;
}

export type PresetId = 'room' | 'studio' | 'warm' | 'hall' | 'grand' | 'majestic' | 'stadium' | 'cave' | 'echo';

export interface Preset {
    id: PresetId;
    label: string;
    hint: string;
    settings: EffectSettings;
}

const OPEN_TONE = { lowCut: 20, highCut: 20000 } as const;
const NO_ECHO = { echoOn: false, echoTime: 350, echoFeedback: 0.35, echoLevel: 0.3, echoTone: 5000 } as const;
const BASE = { studioVoice: true, dry: 1, size: 0.5, ...OPEN_TONE, ...NO_ECHO } as const;

/**
 * Studio, Warm, Hall, Grand and Majestic use the reverb length, level and pre-delay of the owner's recitation
 * script (`suara-ngaji`), so a file comes out sounding like its `_studio` to `_agung` versions.
 */
export const PRESETS: Preset[] = [
    {
        id: 'room',
        label: 'Room',
        hint: 'Short and close',
        settings: { ...BASE, wetDb: -16, decay: 0.6, size: 0.15, preDelay: 5 },
    },
    {
        id: 'studio',
        label: 'Studio',
        hint: 'A touch of space',
        settings: { ...BASE, wetDb: -17, decay: 1.1, preDelay: 25 },
    },
    {
        id: 'warm',
        label: 'Warm',
        hint: 'Soft and natural',
        settings: { ...BASE, wetDb: -14, decay: 1.9, preDelay: 35 },
    },
    { id: 'hall', label: 'Hall', hint: 'Medium, clear', settings: { ...BASE, wetDb: -12, decay: 2.9, preDelay: 50 } },
    { id: 'grand', label: 'Grand', hint: 'Big, long echo', settings: { ...BASE, wetDb: -4, decay: 6, preDelay: 90 } },
    {
        id: 'majestic',
        label: 'Majestic',
        hint: 'Largest; can blur fast speech',
        settings: { ...BASE, wetDb: -2, decay: 7.5, preDelay: 100 },
    },
    {
        id: 'stadium',
        label: 'Stadium',
        hint: 'Huge, with a slap back',
        settings: {
            ...BASE,
            wetDb: -8,
            decay: 6,
            size: 1,
            preDelay: 70,
            highCut: 7000,
            echoOn: true,
            echoTime: 280,
            echoFeedback: 0.25,
            echoLevel: 0.2,
            echoTone: 3500,
        },
    },
    {
        id: 'cave',
        label: 'Cave',
        hint: 'Dark, layered echoes',
        settings: {
            ...BASE,
            wetDb: -6,
            decay: 5,
            size: 0.7,
            preDelay: 20,
            highCut: 4500,
            echoOn: true,
            echoTime: 190,
            echoFeedback: 0.35,
            echoLevel: 0.22,
            echoTone: 3000,
        },
    },
    {
        id: 'echo',
        label: 'Echo',
        hint: 'Repeats you can count',
        settings: {
            ...BASE,
            wetDb: -24,
            decay: 1,
            size: 0.3,
            preDelay: 10,
            echoOn: true,
            echoTime: 380,
            echoFeedback: 0.45,
            echoLevel: 0.45,
            echoTone: 5000,
        },
    },
];

export const DEFAULT_PRESET: PresetId = 'grand';

export const presetSettings = (id: PresetId): EffectSettings =>
    (PRESETS.find((preset) => preset.id === id) ?? PRESETS[0]).settings;

export type NumberKey = {
    [K in keyof EffectSettings]: EffectSettings[K] extends number ? K : never;
}[keyof EffectSettings];

/** Slider ranges. `step` is the slider's fine step; `nudge` is what the − and + buttons move it by. */
export const LIMITS: Record<NumberKey, { min: number; max: number; step: number; nudge: number }> = {
    dry: { min: 0, max: 1, step: 0.01, nudge: 0.05 },
    wetDb: { min: -30, max: 6, step: 0.5, nudge: 1 },
    decay: { min: 0.3, max: 10, step: 0.1, nudge: 0.5 },
    size: { min: 0, max: 1, step: 0.01, nudge: 0.1 },
    preDelay: { min: 0, max: 200, step: 1, nudge: 10 },
    lowCut: { min: 20, max: 1000, step: 10, nudge: 20 },
    highCut: { min: 1000, max: 20000, step: 100, nudge: 500 },
    echoTime: { min: 50, max: 2000, step: 10, nudge: 50 },
    echoFeedback: { min: 0, max: 0.9, step: 0.01, nudge: 0.05 },
    echoLevel: { min: 0, max: 1, step: 0.01, nudge: 0.05 },
    echoTone: { min: 500, max: 16000, step: 100, nudge: 500 },
};

/** Keeps a value inside its slider's range, on the slider's step. */
export function clampSetting(key: NumberKey, value: number): number {
    const { min, max, step } = LIMITS[key];
    const snapped = Math.round(value / step) * step;
    return Number(Math.min(max, Math.max(min, snapped)).toFixed(4));
}

/** Longest ring-out added after the end of the sound, in seconds. */
const MAX_TAIL = 15;

/**
 * How long the effect keeps sounding after the input stops: the reverb until it has fallen 60 dB, and the echo
 * until its repeats have fallen as far.
 */
export function tailSeconds(settings: EffectSettings): number {
    const reverb = settings.preDelay / 1000 + settings.decay;
    let echo = 0;
    if (settings.echoOn && settings.echoLevel > 0) {
        const repeats = settings.echoFeedback > 0.001 ? Math.log(0.001) / Math.log(settings.echoFeedback) : 1;
        echo = (settings.echoTime / 1000) * Math.ceil(repeats);
    }
    return Math.min(MAX_TAIL, Math.max(reverb, echo));
}
