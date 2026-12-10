import { isValidPosition, type Sample } from './telemetry';

const NUMBER = String.raw`([+-]?\d+(?:\.\d+)?)`;

function match(text: string, pattern: string): string | undefined {
    return new RegExp(pattern, 'i').exec(text)?.[1];
}

function num(value: string | undefined): number | undefined {
    const parsed = value === undefined ? NaN : Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : undefined;
}

function toKmh(value: number | undefined, unit: string): number | undefined {
    if (value === undefined) return undefined;
    if (unit === 'm/s') return value * 3.6;
    return unit === 'mph' ? value * 1.60934 : value;
}

/** `ddmm.mmmm` plus hemisphere, as NMEA writes it. */
function nmeaDegrees(value: string | undefined, hemisphere: string | undefined): number | undefined {
    const raw = num(value);
    if (raw === undefined || !hemisphere) return undefined;
    const degrees = Math.floor(raw / 100);
    const decimal = degrees + (raw - degrees * 100) / 60;
    return /[sw]/i.test(hemisphere) ? -decimal : decimal;
}

function parseNmea(text: string): Omit<Sample, 'time'> | undefined {
    const gga = /\$(?:GP|GN|GL|GA)GGA,([^*\r\n]+)/i.exec(text)?.[1].split(',');
    if (gga && gga[5] !== '0') {
        const lat = nmeaDegrees(gga[1], gga[2]);
        const lon = nmeaDegrees(gga[3], gga[4]);
        if (isValidPosition(lat, lon)) return { lat, lon, sats: num(gga[6]), alt: num(gga[8]) };
    }
    const rmc = /\$(?:GP|GN|GL|GA)RMC,([^*\r\n]+)/i.exec(text)?.[1].split(',');
    if (rmc && rmc[1]?.toUpperCase() === 'A') {
        const lat = nmeaDegrees(rmc[2], rmc[3]);
        const lon = nmeaDegrees(rmc[4], rmc[5]);
        const knots = num(rmc[6]);
        const course = num(rmc[7]);
        if (isValidPosition(lat, lon)) {
            return {
                lat,
                lon,
                speedKmh: knots === undefined ? undefined : knots * 1.852,
                headingDeg: course === undefined ? undefined : ((course % 360) + 360) % 360,
                headingFromSensor: course !== undefined,
            };
        }
    }
    return undefined;
}

/** DJI's newer format. Some firmware spells it `longtitude` and writes `[altitude: ]`. */
function parseDjiBrackets(text: string): Omit<Sample, 'time'> | undefined {
    const lat = num(match(text, String.raw`\[(?:latitude|lat)\s*:\s*${NUMBER}\]`));
    const lon = num(match(text, String.raw`\[(?:longt?itude|lon|lng)\s*:\s*${NUMBER}\]`));
    if (lat === undefined || lon === undefined) return undefined;

    const speed = /\[(?:h_?speed|speed)\s*:\s*([+-]?\d+(?:\.\d+)?)\s*(km\/h|m\/s|mph)?\]/i.exec(text);
    // DJI writes focal length in tenths of a millimetre (240 means 24 mm).
    const rawFocal = num(match(text, String.raw`\[(?:focal_len|focal)\s*:\s*${NUMBER}\]`));
    const focal = rawFocal !== undefined && rawFocal >= 100 ? rawFocal / 10 : rawFocal;
    const fnum = num(match(text, String.raw`\[fnum\s*:\s*${NUMBER}\]`));
    const colorTemp = match(text, String.raw`\[ct\s*:\s*(\d+)\]`);

    return {
        lat,
        lon,
        alt:
            num(match(text, String.raw`rel_alt\s*:\s*${NUMBER}`)) ??
            num(match(text, String.raw`abs_alt\s*:\s*${NUMBER}`)) ??
            num(match(text, String.raw`\[altitude\s*:\s*${NUMBER}\]`)),
        speedKmh: speed ? toKmh(num(speed[1]), (speed[2] ?? 'm/s').toLowerCase()) : undefined,
        vSpeedMs: num(match(text, String.raw`\[v_?speed\s*:\s*${NUMBER}`)),
        sats: num(match(text, String.raw`\[(?:sats|sat|gps_sats)\s*:\s*(\d+)\]`)),
        hfovDeg: focal ? (2 * Math.atan(36 / (2 * focal)) * 180) / Math.PI : undefined,
        iso: num(match(text, String.raw`\[iso\s*:\s*(\d+)\]`)),
        shutter: match(text, String.raw`\[shutter\s*:\s*([^\]]+)\]`)?.trim(),
        aperture: fnum ? `f/${(fnum >= 100 ? fnum / 100 : fnum).toFixed(1).replace(/\.0$/, '')}` : undefined,
        ev: match(text, String.raw`\[ev\s*:\s*${NUMBER}\]`),
        colorTemp: colorTemp ? `${colorTemp}K` : undefined,
        colorMode: match(text, String.raw`\[color_md\s*:\s*([^\]]+)\]`)?.trim(),
    };
}

/**
 * DJI's older formats. They write `GPS(longitude, latitude, satellites)`, except the one that
 * ends the group with an altitude (`0.0M`), which puts latitude first.
 */
function parseDjiClassic(text: string): Omit<Sample, 'time'> | undefined {
    const gps =
        /GPS\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)(?:\s*,\s*([+-]?\d+(?:\.\d+)?)(M)?)?\s*\)/i.exec(
            text,
        );
    if (!gps) return undefined;
    const latitudeFirst = Boolean(gps[4]);
    // `Hs` in the oldest files is a height, so only `H.S` is a speed.
    const speed = /\bH\.S\b\s*:?\s*([+-]?\d+(?:\.\d+)?)\s*(m\/s|km\/h)?/i.exec(text);
    const aperture = match(text, String.raw`(?:\bF\/|\bFnum\s*:\s*|\bIR\s*:\s*F)(\d+(?:\.\d+)?)`);
    const shutter = match(text, String.raw`\b(?:SS|Shutter\s*:|TV\s*:)\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)`);
    return {
        lat: num(gps[latitudeFirst ? 1 : 2]),
        lon: num(gps[latitudeFirst ? 2 : 1]),
        sats: latitudeFirst ? undefined : num(gps[3]),
        alt: num(
            match(text, String.raw`\bH\s*:?\s*${NUMBER}\s*m\b`) ??
                match(text, String.raw`\b(?:BAROMETER|Hb)\s*:\s*${NUMBER}`),
        ),
        homeDistanceM: num(match(text, String.raw`\bD\s*:?\s*${NUMBER}\s*m\b`)),
        speedKmh: speed ? toKmh(num(speed[1]), (speed[2] ?? 'm/s').toLowerCase()) : undefined,
        vSpeedMs: num(match(text, String.raw`\bV\.S\b\s*:?\s*${NUMBER}`)),
        aperture: aperture ? `f/${aperture}` : undefined,
        shutter: shutter ? `SS ${shutter}` : undefined,
        iso: num(match(text, String.raw`\bISO\s*:?\s*(\d+)`)),
        ev: match(text, String.raw`\bEV\s*:?\s*${NUMBER}`),
    };
}

/** Labelled pairs used by many dashcams: `lat: -6.17, lon: 106.82, alt: 45m, speed: 30 km/h`. */
function parseLabelled(text: string): Omit<Sample, 'time'> | undefined {
    const lat = num(match(text, String.raw`\b(?:latitude|lat)\s*[:=]\s*${NUMBER}`));
    const lon = num(match(text, String.raw`\b(?:longitude|long|lon|lng)\s*[:=]\s*${NUMBER}`));
    if (lat === undefined || lon === undefined) return undefined;
    const speed = /\b(?:speed|spd)\s*[:=]\s*([+-]?\d+(?:\.\d+)?)\s*(km\/h|kmh|kph|m\/s|mph)?/i.exec(text);
    return {
        lat,
        lon,
        alt: num(match(text, String.raw`\b(?:altitude|alt|ele)\s*[:=]\s*${NUMBER}`)),
        speedKmh: speed ? toKmh(num(speed[1]), (speed[2] ?? 'km/h').toLowerCase()) : undefined,
    };
}

/** One subtitle block (MP4 timed text, SRT cue or NMEA sentence), or undefined when it has no position. */
export function parseText(raw: string, time: number): Sample | undefined {
    const text = raw.replace(/\0/g, '').trim();
    const nmea = text.includes('$') ? parseNmea(text) : undefined;
    if (nmea) return { ...nmea, time };

    const fields = parseDjiBrackets(text) ?? parseDjiClassic(text) ?? parseLabelled(text);
    if (!fields || !isValidPosition(fields.lat, fields.lon)) return undefined;

    const heading = num(
        match(text, String.raw`(?:\[|\b)(?:gimbal_?yaw|yaw|heading|bearing|course)\s*[:=]\s*${NUMBER}`),
    );
    return heading === undefined
        ? { ...fields, time }
        : { ...fields, time, headingDeg: ((heading % 360) + 360) % 360, headingFromSensor: true };
}

/** `00:00:01,000`, the start of an SRT cue, in seconds. */
function cueSeconds(line: string): number | undefined {
    const stamp = /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/.exec(line);
    if (!stamp) return undefined;
    return Number(stamp[1]) * 3600 + Number(stamp[2]) * 60 + Number(stamp[3]) + Number(stamp[4].padEnd(3, '0')) / 1000;
}

/** Some DJI files have no `-->` line, only `2017.08.05 14:11:51,393`: the wall clock in seconds. */
function clockSeconds(line: string): number | undefined {
    const stamp = /^(\d{4})[.-](\d{1,2})[.-](\d{1,2}) (\d{1,2}):(\d{2}):(\d{2})(?:[,.](\d{1,3}))?/.exec(line);
    if (!stamp) return undefined;
    const [, year, month, day, hour, minute, second, milli = '0'] = stamp;
    return Date.UTC(+year, +month - 1, +day, +hour, +minute, +second, +milli.padEnd(3, '0')) / 1000;
}

export function parseSrt(content: string): Sample[] {
    let clockStart: number | undefined;
    return content
        .replace(/\r\n?/g, '\n')
        .split(/\n{2,}/)
        .flatMap((block) => {
            const lines = block.split('\n').map((line) => line.trim());
            let at = lines.findIndex((line) => line.includes('-->'));
            let time = at < 0 ? undefined : cueSeconds(lines[at]);
            if (at < 0) {
                at = lines.findIndex((line) => clockSeconds(line) !== undefined);
                const clock = at < 0 ? undefined : clockSeconds(lines[at]);
                if (clock !== undefined) time = clock - (clockStart ??= clock);
            }
            if (time === undefined) return [];
            return parseText(lines.slice(at + 1).join(' '), time) ?? [];
        });
}

/**
 * Uses the recorded track, else a planned route, else loose waypoints, so places marked along the
 * way never join the line. Times are relative to the earliest one; points without are a second apart.
 */
export function parseGpx(content: string): Sample[] {
    const xml = new DOMParser().parseFromString(content, 'application/xml');
    const points =
        ['trkpt', 'rtept', 'wpt']
            .map((tag) => Array.from(xml.getElementsByTagName(tag)))
            .find((found) => found.length > 0) ?? [];
    const stamps = points.map((point) => Date.parse(point.querySelector('time')?.textContent?.trim() ?? ''));
    const base = stamps.reduce((min, stamp) => (stamp < min ? stamp : min), Infinity);

    return points.flatMap((point, index) => {
        const lat = num(point.getAttribute('lat') ?? undefined);
        const lon = num(point.getAttribute('lon') ?? undefined);
        if (!isValidPosition(lat, lon)) return [];
        const child = (tag: string) => num(point.querySelector(tag)?.textContent ?? undefined);
        const speed = child('speed');
        return {
            time: Number.isFinite(stamps[index]) ? (stamps[index] - base) / 1000 : index,
            lat,
            lon,
            alt: child('ele'),
            sats: child('sat'),
            speedKmh: speed === undefined ? undefined : speed * 3.6,
        };
    });
}
