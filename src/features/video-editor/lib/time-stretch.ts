/**
 * Changes audio speed without changing its pitch, using WSOLA (waveform similarity overlap-add). Audio arrives in
 * chunks, as a decoder hands it over; each push returns the output that is ready so far.
 */
export class TimeStretcher {
    private readonly frame: number;
    private readonly hop: number;
    private readonly analysisHop: number;
    private readonly search: number;
    private readonly window: Float32Array;
    private input: Float32Array[];
    /** Samples held in `input`. */
    private length = 0;
    /** Absolute index of input[0]. */
    private offset = 0;
    /** Absolute position where the next frame would be taken with no search. */
    private nominal = 0;
    /** Absolute start of the last frame used, or null before the first. */
    private previous: number | null = null;
    private tail: Float32Array[];

    constructor(
        private readonly channels: number,
        sampleRate: number,
        private readonly speed: number,
    ) {
        // 40 ms frames with 50% overlap, searching 10 ms either way, the usual choice for speech and music
        this.frame = Math.max(64, Math.round((sampleRate * 0.04) / 2) * 2);
        this.hop = this.frame / 2;
        this.analysisHop = this.hop * speed;
        this.search = Math.round(sampleRate * 0.01);
        this.window = new Float32Array(this.frame);
        for (let i = 0; i < this.frame; i++) this.window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / this.frame);
        this.input = Array.from({ length: channels }, () => new Float32Array(this.frame * 8));
        this.tail = Array.from({ length: channels }, () => new Float32Array(this.hop));
    }

    /** Adds planar samples (one array per channel) and returns the planar output ready so far. */
    push(planes: Float32Array[]): Float32Array[] {
        this.append(planes);
        const out: Float32Array[][] = Array.from({ length: this.channels }, () => []);
        for (;;) {
            const start = this.pickStart();
            if (start === null) break;
            const local = start - this.offset;
            for (let c = 0; c < this.channels; c++) {
                const source = this.input[c];
                const chunk = new Float32Array(this.hop);
                const tail = this.tail[c];
                for (let i = 0; i < this.hop; i++) {
                    // The first frame plays as it is; later ones cross-fade into the previous frame's tail
                    chunk[i] =
                        this.previous === null ? source[local + i] : tail[i] + this.window[i] * source[local + i];
                    tail[i] = this.window[i + this.hop] * source[local + this.hop + i];
                }
                out[c].push(chunk);
            }
            this.previous = start;
            this.nominal += this.analysisHop;
            this.discardUsed();
        }
        return out.map(concat);
    }

    /** Returns what is still held at the end of the stream. */
    flush(): Float32Array[] {
        return this.previous === null ? this.input.map((plane) => plane.slice(0, this.length)) : this.tail;
    }

    private append(planes: Float32Array[]) {
        const added = planes[0]?.length ?? 0;
        if (this.length + added > this.input[0].length) {
            const size = Math.max(this.input[0].length * 2, this.length + added);
            this.input = this.input.map((plane) => {
                const grown = new Float32Array(size);
                grown.set(plane.subarray(0, this.length));
                return grown;
            });
        }
        for (let c = 0; c < this.channels; c++) this.input[c].set(planes[c] ?? planes[0], this.length);
        this.length += added;
    }

    /** Where the next frame starts: near the nominal spot, where it best continues the previous frame. */
    private pickStart(): number | null {
        const nominal = Math.round(this.nominal);
        if (this.previous === null) return nominal + this.frame <= this.offset + this.length ? nominal : null;
        const low = Math.max(nominal - this.search, this.offset);
        const high = nominal + this.search;
        if (high + this.frame > this.offset + this.length) return null;
        const natural = this.previous + this.hop;
        // Coarse search every 4th shift on every 4th sample, then refine around the best
        let best = this.bestShift(natural, low, high, 4);
        best = this.bestShift(natural, Math.max(low, best - 3), Math.min(high, best + 3), 1);
        return best;
    }

    private bestShift(natural: number, low: number, high: number, step: number): number {
        const signal = this.input[0];
        const base = natural - this.offset;
        let best = low;
        let bestScore = -Infinity;
        for (let start = low; start <= high; start += step) {
            const local = start - this.offset;
            let score = 0;
            for (let i = 0; i < this.hop; i += 4) score += signal[base + i] * signal[local + i];
            if (score > bestScore) {
                bestScore = score;
                best = start;
            }
        }
        return best;
    }

    /** Drops input no later frame can reach, so memory stays flat on long videos. */
    private discardUsed() {
        const keepFrom = Math.min(Math.round(this.nominal) - this.search, (this.previous ?? 0) + this.hop);
        const drop = Math.floor(keepFrom - this.offset);
        if (drop < this.frame * 4) return;
        for (const plane of this.input) plane.copyWithin(0, drop, this.length);
        this.length -= drop;
        this.offset += drop;
    }
}

function concat(chunks: Float32Array[]): Float32Array {
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Float32Array(total);
    let at = 0;
    for (const chunk of chunks) {
        result.set(chunk, at);
        at += chunk.length;
    }
    return result;
}
