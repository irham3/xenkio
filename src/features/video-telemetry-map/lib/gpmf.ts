/** Reader for GoPro's GPMF metadata: nested key, type, size, repeat records, big-endian. */
import { isValidPosition, type Sample } from './telemetry';

const SCENES: Record<string, string> = {
    SNOW: 'Snow',
    URBA: 'Urban',
    INDO: 'Indoor',
    WATE: 'Water',
    VEGE: 'Vegetation',
    BEAC: 'Beach',
};

interface Context {
    scale: number[];
    fix?: number;
    dop?: number;
}

interface Entry {
    key: string;
    type: string;
    size: number;
    repeat: number;
    start: number;
    end: number;
}

const fourCC = (view: DataView, at: number) =>
    String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));

function numbers(view: DataView, entry: Entry): number[] {
    const readers: Record<string, [number, (at: number) => number]> = {
        l: [4, (at) => view.getInt32(at)],
        L: [4, (at) => view.getUint32(at)],
        s: [2, (at) => view.getInt16(at)],
        S: [2, (at) => view.getUint16(at)],
        f: [4, (at) => view.getFloat32(at)],
    };
    const reader = readers[entry.type];
    if (!reader) return [];
    const [width, read] = reader;
    const values: number[] = [];
    for (let at = entry.start; at + width <= entry.end; at += width) values.push(read(at));
    return values;
}

/** Mean length of the XYZ vectors in an accelerometer or gyroscope record. */
function meanMagnitude(view: DataView, entry: Entry, divisor: number): number | undefined {
    let total = 0;
    let count = 0;
    for (let row = entry.start; entry.size >= 6 && row + 6 <= entry.end; row += entry.size) {
        total += Math.hypot(view.getInt16(row), view.getInt16(row + 2), view.getInt16(row + 4)) / divisor;
        count++;
    }
    return count > 0 ? total / count : undefined;
}

function topScene(view: DataView, entry: Entry): string | undefined {
    let best: [string, number] | undefined;
    for (let row = entry.start; entry.size >= 8 && row + 8 <= entry.end; row += entry.size) {
        const probability = view.getFloat32(row + 4);
        if (!best || probability > best[1]) best = [fourCC(view, row), probability];
    }
    if (!best || best[1] < 0.25) return undefined;
    return `${SCENES[best[0]] ?? best[0]} (${Math.round(best[1] * 100)}%)`;
}

/** GPS5 rows are 5 int32s. GPS9 rows add date, time, DOP and fix, ending in two uint16s. */
function positions(view: DataView, entry: Entry, context: Context): Sample[] {
    const [latScale = 1e7, lonScale = 1e7, altScale = 1e3, speedScale = 1e3] = context.scale;
    const isGps9 = entry.key === 'GPS9';
    const samples: Sample[] = [];
    if (entry.size < (isGps9 ? 32 : 20)) return samples;

    for (let row = entry.start; row + entry.size <= entry.end; row += entry.size) {
        const fix = isGps9 ? view.getUint16(row + 30) : context.fix;
        const lat = view.getInt32(row) / latScale;
        const lon = view.getInt32(row + 4) / lonScale;
        if (fix === 0 || !isValidPosition(lat, lon)) continue;
        samples.push({
            time: 0,
            lat,
            lon,
            alt: view.getInt32(row + 8) / altScale,
            speedKmh: Math.abs(view.getInt32(row + 12) / speedScale) * 3.6,
            // GPS9 carries its own precision per row; GPS5 relies on the GPSP record.
            gpsDop: isGps9 ? view.getUint16(row + 28) / 100 || undefined : context.dop,
        });
    }
    return samples;
}

/** All readings in one `gpmd` MP4 sample that starts at `time` and lasts `duration` seconds. */
export function parseGpmf(data: Uint8Array, time: number, duration: number): Sample[] {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    // HERO11 records the same positions twice, as GPS5 and as GPS9.
    const gps5: Sample[] = [];
    const gps9: Sample[] = [];
    const sensors: Omit<Sample, 'time'> = {};

    function walk(from: number, to: number, inherited: Context) {
        const context = { ...inherited };
        let at = from;
        while (at + 8 <= to) {
            const typeByte = view.getUint8(at + 4);
            const size = view.getUint8(at + 5);
            const repeat = view.getUint16(at + 6);
            const length = size * repeat;
            const entry: Entry = {
                key: fourCC(view, at),
                type: String.fromCharCode(typeByte),
                size,
                repeat,
                start: at + 8,
                end: Math.min(to, at + 8 + length),
            };

            if (typeByte === 0) {
                walk(entry.start, entry.end, context);
            } else {
                read(entry, context);
            }
            at += 8 + Math.ceil(length / 4) * 4;
        }
    }

    function read(entry: Entry, context: Context) {
        const first = () => numbers(view, entry)[0];
        switch (entry.key) {
            case 'SCAL':
                context.scale = numbers(view, entry).map((value) => value || 1);
                break;
            case 'GPSF':
                context.fix = first();
                break;
            case 'GPSP': {
                const dop = first();
                context.dop = dop > 0 && dop < 9999 ? dop / 100 : undefined;
                break;
            }
            case 'ACCL': {
                const metresPerSecond2 = meanMagnitude(view, entry, context.scale[0] ?? 418);
                if (metresPerSecond2 !== undefined) sensors.gForce = metresPerSecond2 / 9.80665;
                break;
            }
            case 'GYRO': {
                const radiansPerSecond = meanMagnitude(view, entry, context.scale[0] ?? 1878);
                if (radiansPerSecond !== undefined) sensors.gyroDegS = (radiansPerSecond * 180) / Math.PI;
                break;
            }
            case 'ISOE':
                sensors.iso = first() || undefined;
                break;
            case 'SHUT': {
                const seconds = first();
                if (seconds > 0 && seconds < 60) {
                    sensors.shutter = seconds < 0.5 ? `1/${Math.round(1 / seconds)}s` : `${seconds.toFixed(2)}s`;
                }
                break;
            }
            case 'WBAL': {
                const kelvin = first();
                if (kelvin >= 1500 && kelvin <= 20000) sensors.colorTemp = `${kelvin}K`;
                break;
            }
            case 'YAVG':
                if (entry.end > entry.start) sensors.luminance = view.getUint8(entry.start);
                break;
            case 'SCEN':
                sensors.scene = topScene(view, entry);
                break;
            case 'GPS5':
                gps5.push(...positions(view, entry, context));
                break;
            case 'GPS9':
                gps9.push(...positions(view, entry, context));
                break;
        }
    }

    walk(0, view.byteLength, { scale: [] });
    const gps = gps9.length > 0 ? gps9 : gps5;

    if (gps.length === 0) {
        return Object.values(sensors).some((value) => value !== undefined) ? [{ ...sensors, time }] : [];
    }
    return gps.map((sample, index) => ({ ...sensors, ...sample, time: time + (index / gps.length) * duration }));
}
