import { describe, expect, it } from 'vitest';
import { parseGpmf } from './gpmf';
import { parseSrt, parseText } from './parse';
import { buildTrack, findDwells, sampleAt } from './telemetry';

const klv = (key: string, type: string, size: number, repeat: number, payload: number[]) => {
    const head = [...key].map((c) => c.charCodeAt(0));
    head.push(type ? type.charCodeAt(0) : 0, size, repeat >> 8, repeat & 255);
    return [...head, ...payload, ...Array<number>((4 - (payload.length % 4)) % 4).fill(0)];
};
const int32 = (...values: number[]) => values.flatMap((v) => [v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255]);

describe('video telemetry', () => {
    it('reads the DJI and NMEA subtitle formats', () => {
        expect(parseText('[latitude: -6.2] [longitude: 106.8] [rel_alt: 40.5 abs_alt: 60]', 1)).toMatchObject({
            lat: -6.2,
            lon: 106.8,
            alt: 40.5,
        });
        expect(parseText('GPS (106.8, -6.2, 15) H 12.5m H.S 10m/s', 0)).toMatchObject({
            lat: -6.2,
            lon: 106.8,
            sats: 15,
            speedKmh: 36,
        });
        expect(parseText('$GPGGA,0,0612.000,S,10648.000,E,1,08,1,12.0,M', 0)).toMatchObject({ lat: -6.2, lon: 106.8 });
        expect(parseText('GPS (0, 0, 0)', 0)).toBeUndefined();
    });

    it('reads the variants found in real DJI files', () => {
        expect(parseText('[latitude : 31.45] [longtitude : 74.39] [altitude: 213.9]', 0)).toMatchObject({
            lon: 74.39,
            alt: 213.9,
        });
        expect(parseText('GPS(36.61,-6.11,0.0M) BAROMETER:4.1M', 0)).toMatchObject({ lat: 36.61, alt: 4.1 });
        const old = parseText('GPS(149.02,-20.25,16) Hb:1.9 Hs:118.7 ISO:100 TV:60 EV: 0 IR:F2.8', 0);
        expect(old).toMatchObject({ lat: -20.25, alt: 1.9, iso: 100, aperture: 'f/2.8', speedKmh: undefined });
        const noCue = '1\n2017.08.05 14:11:51,393\n[latitude : -20.25] [longtitude : 149.02]\n\n';
        const next = '2\n2017.08.05 14:11:53,393\n[latitude : -20.26] [longtitude : 149.02]';
        expect(parseSrt(noCue + next).map((s) => s.time)).toEqual([0, 2]);
    });

    it('builds a route from SRT and interpolates between cues', () => {
        const srt = [
            '1\n00:00:00,000 --> 00:00:01,000\nlat: -6.2, lon: 106.8, alt: 10',
            '2\n00:00:10,000 --> 00:00:11,000\nlat: -6.2, lon: 106.801, alt: 20',
        ].join('\n\n');
        const track = buildTrack(parseSrt(srt));
        expect(track.distanceM).toBeCloseTo(110.5, 0);
        expect(sampleAt(track.samples, 5)).toMatchObject({ alt: 15 });
        expect(track.route[1].headingDeg).toBeCloseTo(90, 0);
    });

    it('points a fast-logging route in its direction of travel from the start', () => {
        // 10 points a second while walking east: each step is far below a metre.
        const walk = Array.from({ length: 30 }, (_, i) => ({ time: i / 10, lat: -6.2, lon: 106.8 + i * 0.000001 }));
        const headings = buildTrack(walk).route.map((p) => Math.round(p.headingDeg ?? -1));
        expect(new Set(headings)).toEqual(new Set([90]));
    });

    it('finds where the camera stayed put', () => {
        const route = [0, 2, 4].map((time) => ({ time, lat: -6.2, lon: 106.8 }));
        expect(findDwells(route)).toEqual([expect.objectContaining({ start: 0, end: 4 })]);
    });

    it('uses GPS9 alone when a camera records both, with its own precision', () => {
        const scale5 = klv('SCAL', 'l', 4, 5, int32(10_000_000, 10_000_000, 1000, 1000, 100));
        const gps5 = klv('GPS5', 'l', 20, 1, int32(-62_000_000, 1_068_000_000, 12_000, 5000, 500));
        const scale9 = klv('SCAL', 'l', 4, 4, int32(10_000_000, 10_000_000, 1000, 1000));
        // The last word of a GPS9 row is two uint16s: precision 179 and fix 3.
        const gps9 = klv(
            'GPS9',
            '?',
            32,
            1,
            int32(-62_000_000, 1_068_000_000, 12_000, 5000, 500, 0, 0, 179 * 65536 + 3),
        );
        const stream = [...klv('STRM', '', 1, scale5.length + gps5.length, [...scale5, ...gps5])];
        stream.push(...klv('STRM', '', 1, scale9.length + gps9.length, [...scale9, ...gps9]));
        const samples = parseGpmf(new Uint8Array(klv('DEVC', '', 1, stream.length, stream)), 0, 1);
        expect(samples).toEqual([expect.objectContaining({ lat: -6.2, gpsDop: 1.79 })]);
    });

    it('reads GoPro GPS5 records with their scale', () => {
        const scale = klv('SCAL', 'l', 4, 5, int32(10_000_000, 10_000_000, 1000, 1000, 100));
        const gps = klv('GPS5', 'l', 20, 1, int32(-62_000_000, 1_068_000_000, 12_000, 5000, 500));
        const stream = [...scale, ...gps];
        const data = new Uint8Array(klv('DEVC', '', 1, stream.length, stream));
        expect(parseGpmf(data, 2, 1)).toEqual([
            expect.objectContaining({ time: 2, lat: -6.2, lon: 106.8, alt: 12, speedKmh: 18 }),
        ]);
    });
});
