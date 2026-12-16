// Links detections across video frames, so a face stays covered when the detector misses it.

export interface Region {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface Track {
    /** Box per frame index, gaps already filled. */
    boxes: Map<number, Region>;
    last: number;
}

const centre = (box: Region) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

/** Frames the speed of a face is read from, at either end of its track. */
const VELOCITY_FRAMES = 6;

/** Distance between two boxes in face sizes. Under 1 they are taken to be the same face. */
function distance(a: Region, b: Region): number {
    const from = centre(a);
    const to = centre(b);
    return Math.hypot(from.x - to.x, from.y - to.y) / Math.max(a.width, a.height, b.width, b.height);
}

const between = (a: Region, b: Region, t: number): Region => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    width: a.width + (b.width - a.width) * t,
    height: a.height + (b.height - a.height) * t,
});

function link(frames: Region[][], maxGap: number): Track[] {
    const tracks: Track[] = [];
    for (const [frame, detections] of frames.entries()) {
        const open = tracks.filter((track) => frame - track.last <= maxGap + 1);
        const pairs = detections
            .flatMap((box) => open.map((track) => ({ box, track, far: distance(track.boxes.get(track.last)!, box) })))
            .filter((pair) => pair.far < 1)
            .sort((a, b) => a.far - b.far);

        const taken = new Set<Region | Track>();
        for (const { box, track } of pairs) {
            if (taken.has(box) || taken.has(track)) continue;
            taken.add(box).add(track);
            const from = track.boxes.get(track.last)!;
            for (let i = track.last + 1; i < frame; i++) {
                track.boxes.set(i, between(from, box, (i - track.last) / (frame - track.last)));
            }
            track.boxes.set(frame, box);
            track.last = frame;
        }
        for (const box of detections) {
            if (!taken.has(box)) tracks.push({ boxes: new Map([[frame, box]]), last: frame });
        }
    }
    return tracks;
}

/** Evens out detector jitter with the neighbouring frames of the same track. */
function smoothed(track: Track, frame: number): Region {
    const near = [-2, -1, 0, 1, 2].map((offset) => track.boxes.get(frame + offset)).filter((box) => box !== undefined);
    // At the ends of a track the window is one-sided, which would pull a moving box off the face.
    if (near.length < 5) return track.boxes.get(frame)!;
    const mean = (pick: (box: Region) => number) => near.reduce((sum, box) => sum + pick(box), 0) / near.length;
    return { x: mean((b) => b.x), y: mean((b) => b.y), width: mean((b) => b.width), height: mean((b) => b.height) };
}

/** The box at one end of a track, moved on as the face was moving there, for faces entering or leaving. */
function extrapolated(track: Track, end: number, inward: number, frames: number): Region {
    const box = track.boxes.get(end)!;
    let steps = 0;
    while (steps < VELOCITY_FRAMES && track.boxes.has(end + inward * (steps + 1))) steps++;
    if (steps === 0) return box;
    const from = centre(box);
    const to = centre(track.boxes.get(end + inward * steps)!);
    const scale = frames / steps;
    return { ...box, x: box.x + (from.x - to.x) * scale, y: box.y + (from.y - to.y) * scale };
}

/**
 * Boxes to cover in each frame. `maxGap` is how many missed frames a face may be bridged over, and `hold`
 * how many frames its box carries on before the first and after the last sighting.
 */
export function trackFaces(frames: Region[][], { maxGap, hold }: { maxGap: number; hold: number }): Region[][] {
    const covered: Region[][] = frames.map(() => []);
    for (const track of link(frames, maxGap)) {
        const indexes = [...track.boxes.keys()];
        const first = indexes[0];
        const from = Math.max(0, first - hold);
        const to = Math.min(frames.length - 1, track.last + hold);
        for (let frame = from; frame <= to; frame++) {
            if (frame < first) covered[frame].push(extrapolated(track, first, 1, first - frame));
            else if (frame > track.last) covered[frame].push(extrapolated(track, track.last, -1, frame - track.last));
            else covered[frame].push(smoothed(track, frame));
        }
    }
    return covered;
}

/** Grows a box by `ratio` of its size on every side, kept inside the frame. */
export function padRegion(box: Region, ratio: number, frameWidth: number, frameHeight: number): Region {
    const x = Math.max(0, box.x - box.width * ratio);
    const y = Math.max(0, box.y - box.height * ratio);
    return {
        x,
        y,
        width: Math.min(frameWidth, box.x + box.width * (1 + ratio)) - x,
        height: Math.min(frameHeight, box.y + box.height * (1 + ratio)) - y,
    };
}
