import { SAMPLE_RATE } from './audio';

const FRAME = SAMPLE_RATE / 50;
const SILENCE_FRAMES = 30; // 0.6 s of quiet ends a sentence
const MAX_FRAMES = 50 * 14;
const MIN_VOICED_FRAMES = 12;
const LEAD_FRAMES = 10;
// A speaker across the room reaches the microphone very quietly, so this stays low.
const FLOOR = 0.0015;
const SPEECH_OVER_NOISE = 2.5;
const NOISE_RISE = 1.005;
// Digital silence must not drive the background level to zero, where it could never rise again.
const MIN_NOISE = FLOOR / SPEECH_OVER_NOISE;

export interface Utterance {
    /** Seconds from the start of the stream. */
    start: number;
    end: number;
}

/** Splits a live stream into sentences at pauses, adapting to the room's background noise. */
export class Segmenter {
    private rest = new Float32Array(0);
    private frame = 0;
    private first: number | null = null;
    private voiced = 0;
    private silence = 0;
    private noise = MIN_NOISE;

    constructor(private readonly onUtterance: (utterance: Utterance) => void) {}

    push(samples: Float32Array): void {
        const data = new Float32Array(this.rest.length + samples.length);
        data.set(this.rest);
        data.set(samples, this.rest.length);
        let at = 0;
        for (; at + FRAME <= data.length; at += FRAME) this.read(data.subarray(at, at + FRAME));
        this.rest = data.slice(at);
    }

    /** The sentence still being spoken, if any. */
    current(): Utterance | null {
        return this.first !== null && this.voiced >= MIN_VOICED_FRAMES ? this.span() : null;
    }

    flush(): void {
        const utterance = this.current();
        this.first = null;
        this.voiced = 0;
        this.silence = 0;
        if (utterance) this.onUtterance(utterance);
    }

    private span(): Utterance {
        return {
            start: (Math.max(0, (this.first ?? 0) - LEAD_FRAMES) * FRAME) / SAMPLE_RATE,
            end: (this.frame * FRAME) / SAMPLE_RATE,
        };
    }

    private read(frame: Float32Array): void {
        let sum = 0;
        for (const sample of frame) sum += sample * sample;
        const level = Math.sqrt(sum / frame.length);
        const loud = level > Math.max(FLOOR, this.noise * SPEECH_OVER_NOISE);
        // The background level: follows quiet moments quickly and creeps up otherwise, so that a fan
        // starting mid-meeting stops counting as speech after a few seconds.
        const next = level < this.noise ? this.noise + (level - this.noise) * 0.2 : this.noise * NOISE_RISE;
        this.noise = Math.max(MIN_NOISE, level < this.noise ? next : Math.min(level, next));
        this.frame++;
        if (loud) {
            this.first ??= this.frame - 1;
            this.voiced++;
            this.silence = 0;
        } else if (this.first !== null) this.silence++;
        if (this.first === null) return;
        if (this.silence >= SILENCE_FRAMES || this.frame - this.first >= MAX_FRAMES) this.flush();
    }
}
