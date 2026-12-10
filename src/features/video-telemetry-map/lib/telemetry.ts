// Ported from https://github.com/atiohaidar/video-telemetry-map by Tio Haidar, used with permission.

export interface CameraInfo {
    aperture?: string;
    shutter?: string;
    iso?: number;
    ev?: string;
    colorTemp?: string;
    colorMode?: string;
    luminance?: number;
    scene?: string;
}

/** Numbers a sensor reported at one moment. Fields the file does not have stay undefined. */
export interface Sample extends CameraInfo {
    /** Seconds from the start of the recording. */
    time: number;
    lat?: number;
    lon?: number;
    alt?: number;
    speedKmh?: number;
    vSpeedMs?: number;
    sats?: number;
    homeDistanceM?: number;
    headingDeg?: number;
    /** True when the heading comes from a compass or gimbal, not from GPS movement. */
    headingFromSensor?: boolean;
    hfovDeg?: number;
    gForce?: number;
    gyroDegS?: number;
    gpsDop?: number;
}

export type GpsSample = Sample & { lat: number; lon: number };

export interface Track {
    samples: Sample[];
    /** The samples that have a usable position, in time order. */
    route: GpsSample[];
    distanceM: number;
    maxAlt?: number;
    maxSpeedKmh?: number;
    maxHomeDistanceM?: number;
    hasSensorHeading: boolean;
}

export interface Dwell {
    lat: number;
    lon: number;
    start: number;
    end: number;
}

const EARTH_RADIUS_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;

/** Rejects out-of-range values and the 0,0 that cameras write before they have a fix. */
export function isValidPosition(lat: number | undefined, lon: number | undefined): boolean {
    if (lat === undefined || lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return false;
    return Math.abs(lat) >= 1e-6 || Math.abs(lon) >= 1e-6;
}

const isGps = (sample: Sample): sample is GpsSample => isValidPosition(sample.lat, sample.lon);

export function distanceMeters(a: GpsSample, b: GpsSample): number {
    const h =
        Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
        Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
    return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function bearingDeg(a: GpsSample, b: GpsSample): number {
    const dLon = rad(b.lon - a.lon);
    const y = Math.sin(dLon) * Math.cos(rad(b.lat));
    const x =
        Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dLon);
    return (deg(Math.atan2(y, x)) + 360) % 360;
}

const maxOf = (values: (number | undefined)[]) =>
    values.reduce<number | undefined>(
        (max, value) => (value !== undefined && (max === undefined || value > max) ? value : max),
        undefined,
    );

/**
 * Gives points without a compass the direction of travel. Cameras log many points a second, so the
 * direction is measured from the last point at least a metre away, not from the previous one.
 */
function fillHeadings(route: GpsSample[]): void {
    let anchor = route[0];
    let heading: number | undefined;
    const waiting: GpsSample[] = [];
    for (const point of route) {
        if (point.headingDeg !== undefined) {
            heading = point.headingDeg;
            anchor = point;
        } else if (distanceMeters(anchor, point) >= 1) {
            heading = bearingDeg(anchor, point);
            anchor = point;
        }
        if (heading === undefined) {
            waiting.push(point);
            continue;
        }
        point.headingDeg ??= heading;
        // The points before the first movement face the same way.
        for (const earlier of waiting.splice(0)) earlier.headingDeg = heading;
    }
}

/** Sorts samples, merges those within 50 ms, fills headings from GPS movement and totals the route. */
export function buildTrack(raw: Sample[]): Track {
    const samples: Sample[] = [];
    for (const sample of [...raw].sort((a, b) => a.time - b.time)) {
        const previous = samples[samples.length - 1];
        if (previous && sample.time - previous.time < 0.05) {
            samples[samples.length - 1] = { ...sample, ...previous };
        } else {
            samples.push({ ...sample });
        }
    }

    const route = samples.filter(isGps);
    const distanceM = route.reduce((sum, current, i) => (i ? sum + distanceMeters(route[i - 1], current) : 0), 0);
    fillHeadings(route);

    return {
        samples,
        route,
        distanceM,
        maxAlt: maxOf(samples.map((s) => s.alt)),
        maxSpeedKmh: maxOf(samples.map((s) => s.speedKmh)),
        maxHomeDistanceM: maxOf(samples.map((s) => s.homeDistanceM)),
        hasSensorHeading: samples.some((s) => s.headingFromSensor),
    };
}

/** Stretches of at least `minSeconds` spent within `radiusM` of where the stretch began. */
export function findDwells(route: GpsSample[], radiusM = 2.5, minSeconds = 3): Dwell[] {
    const dwells: Dwell[] = [];
    let start = 0;
    while (start < route.length) {
        let end = start;
        while (end + 1 < route.length && distanceMeters(route[start], route[end + 1]) <= radiusM) end++;
        if (route[end].time - route[start].time >= minSeconds) {
            const stay = route.slice(start, end + 1);
            dwells.push({
                lat: stay.reduce((sum, p) => sum + p.lat, 0) / stay.length,
                lon: stay.reduce((sum, p) => sum + p.lon, 0) / stay.length,
                start: route[start].time,
                end: route[end].time,
            });
        }
        start = end + 1;
    }
    return dwells;
}

const LINEAR_FIELDS = [
    'lat',
    'lon',
    'alt',
    'speedKmh',
    'vSpeedMs',
    'homeDistanceM',
    'gForce',
    'gyroDegS',
    'gpsDop',
    'hfovDeg',
] as const;

/** The reading at `time`, interpolated between the two samples around it. */
export function sampleAt(samples: Sample[], time: number): Sample | undefined {
    if (samples.length === 0) return undefined;
    let low = 0;
    let high = samples.length - 1;
    while (low < high - 1) {
        const mid = (low + high) >> 1;
        if (samples[mid].time <= time) low = mid;
        else high = mid;
    }
    const a = samples[low];
    const b = samples[high];
    const span = b.time - a.time;
    const t = span > 1e-6 ? Math.max(0, Math.min(1, (time - a.time) / span)) : 0;
    const result: Sample = { ...(t < 0.5 ? a : b), time };

    for (const field of LINEAR_FIELDS) {
        const from = a[field];
        const to = b[field];
        result[field] = from !== undefined && to !== undefined ? from + (to - from) * t : (from ?? to);
    }
    if (a.headingDeg !== undefined && b.headingDeg !== undefined) {
        const turn = ((((b.headingDeg - a.headingDeg) % 360) + 540) % 360) - 180;
        result.headingDeg = (a.headingDeg + turn * t + 360) % 360;
    }
    return result;
}

function offset(lat: number, lon: number, meters: number, bearing: number): [number, number] {
    return [
        lat + deg((meters * Math.cos(rad(bearing))) / EARTH_RADIUS_M),
        lon + deg((meters * Math.sin(rad(bearing))) / (EARTH_RADIUS_M * Math.cos(rad(lat)))),
    ];
}

/** Where a 16:9 camera's frame meets flat ground: four corners and the centre of view. */
export function groundFootprint(view: {
    lat: number;
    lon: number;
    alt: number | undefined;
    headingDeg: number;
    hfovDeg: number;
    tiltDeg: number;
}) {
    const height = view.alt !== undefined && view.alt > 1.5 ? view.alt : 30;
    const limit = Math.min(600, height * 12);
    const halfH = rad(view.hfovDeg) / 2;
    const halfV = Math.atan(Math.tan(halfH) * (9 / 16));
    const tilt = rad(view.tiltDeg);

    const ray = (yaw: number, pitch: number) => {
        // Rays near or above the horizon would run off to infinity.
        const down = -Math.min(rad(-4), pitch);
        const forward = Math.max(0.5, Math.min(limit, height / Math.tan(down)));
        const side = forward * Math.tan(yaw);
        const range = Math.min(limit, Math.hypot(forward, side));
        return offset(view.lat, view.lon, range, view.headingDeg + deg(Math.atan2(side, forward)));
    };

    return {
        corners: [
            ray(-halfH, tilt + halfV),
            ray(halfH, tilt + halfV),
            ray(halfH, tilt - halfV),
            ray(-halfH, tilt - halfV),
        ],
        center: ray(0, tilt),
    };
}

export function formatClock(seconds: number): string {
    const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
    const minutes = Math.floor(safe / 60);
    return `${String(minutes).padStart(2, '0')}:${(safe % 60).toFixed(1).padStart(4, '0')}`;
}

export function formatDistance(meters: number): string {
    return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
}
