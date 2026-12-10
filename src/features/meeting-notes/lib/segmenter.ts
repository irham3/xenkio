import { SAMPLE_RATE } from './audio';

const FRAME = SAMPLE_RATE / 50;
const SILENCE_FRAMES = 30; // 0.6 s of quiet ends a sentence
const MAX_FRAMES = 50 * 14;
const MIN_VOICED_FRAMES = 12;
const LEAD_FRAMES = 10;
const FLOOR = 0.008;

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
    private noise = FLOOR / 3;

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
        const loud = level > Math.max(FLOOR, this.noise * 3);
        // Follow the room quickly when it gets quieter and slowly when it gets louder.
        if (!loud) this.noise += (level - this.noise) * (level < this.noise ? 0.2 : 0.02);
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
