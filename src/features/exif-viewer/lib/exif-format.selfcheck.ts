// Run: npx jiti src/features/exif-viewer/lib/exif-format.selfcheck.ts
import assert from 'node:assert/strict';
import { buildSections, formatCoordinate, formatExposure, getCoordinates, toJson } from './exif-format';

assert.equal(formatExposure(1 / 250), '1/250 s');
assert.equal(formatExposure(0.4), '0.4 s');
assert.equal(formatExposure(0), '0 s');
assert.equal(formatCoordinate(-6.999999999, 'lat'), `7° 0' 0.00" S`);
assert.equal(formatCoordinate(106.8166667, 'lng'), `106° 49' 0.00" E`);
assert.equal(getCoordinates({ latitude: NaN, longitude: 1 }), null);

const taken = new Date(2024, 0, 2, 3, 4, 5);
const exif = {
    DateTimeOriginal: taken,
    ModifyDate: new Date(0, -1, 0),
    GPSAltitude: 12.34,
    GPSAltitudeRef: new Uint8Array([1]),
    Artist: 'A',
};
const sections = buildSections(exif);
assert.deepEqual(sections.find((s) => s.id === 'datetime')?.fields, [
    { label: 'Date Taken', value: '2024-01-02 03:04:05' },
]);
assert.equal(sections.find((s) => s.id === 'gps')?.fields[0].value, '-12.3 m');
assert.ok(sections.find((s) => s.id === 'other')?.fields.some((f) => f.label === 'Artist'));
const json = toJson({ name: 'a.jpg', size: 1, type: 'image/jpeg', lastModified: 0 }, exif);
assert.ok(json.includes('"DateTimeOriginal": "2024-01-02 03:04:05"'));
assert.ok(json.includes('"GPSAltitudeRef": "1 bytes"'));
