const SEGMENT_SECONDS = 60;
const SEARCH_SECONDS = 5;
const WINDOW_SECONDS = 0.1;

/** Sample index of the quietest 100 ms window in [from, to), so a cut there rarely lands inside a word. */
function quietestPoint(audio: Float32Array, from: number, to: number, window: number): number {
    let best = from;
    let bestEnergy = Infinity;
    for (let start = from; start + window <= to; start += window) {
        let energy = 0;
        for (let i = start; i < start + window; i++) energy += audio[i] * audio[i];
        if (energy < bestEnergy) {
            bestEnergy = energy;
            best = start;
        }
    }
    return best + Math.floor(window / 2);
}

/** Cut points for transcribing long audio one minute at a time: [0, ...cuts, audio.length]. */
export function segmentBounds(audio: Float32Array, sampleRate: number): number[] {
    const target = SEGMENT_SECONDS * sampleRate;
    const reach = SEARCH_SECONDS * sampleRate;
    const window = Math.round(WINDOW_SECONDS * sampleRate);
    const bounds = [0];
    let start = 0;
    while (audio.length - start > target + reach) {
        start = quietestPoint(audio, start + target - reach, start + target + reach, window);
        bounds.push(start);
    }
    bounds.push(audio.length);
    return bounds;
}
