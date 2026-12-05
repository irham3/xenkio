export type ExifData = Record<string, unknown>;

export interface ExifField {
    label: string;
    value: string;
}

export interface ExifSection {
    id: 'camera' | 'settings' | 'datetime' | 'gps' | 'other';
    label: string;
    fields: ExifField[];
}

const MAX_VALUE_LENGTH = 300;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');
const trim = (n: number, digits: number) => String(parseFloat(n.toFixed(digits)));

/** EXIF times carry no zone, so they are printed as the camera's wall clock, never converted. */
export function formatDate(date: Date): string | null {
    // Blank or zeroed tags revive as dates before 1900.
    if (Number.isNaN(date.getTime()) || date.getFullYear() < 1900) return null;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatValue(value: unknown): string | null {
    let text: string | null;
    if (value === null || value === undefined) return null;
    if (value instanceof Date) return formatDate(value);
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return `${value.byteLength} bytes`;
    if (typeof value === 'boolean') text = value ? 'Yes' : 'No';
    else if (Array.isArray(value))
        text = value
            .map(formatValue)
            .filter((v) => v !== null)
            .join(', ');
    else if (typeof value === 'object') text = JSON.stringify(value);
    else text = String(value).replace(/\0/g, '').trim();
    if (!text) return null;
    return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH)}…` : text;
}

export function formatExposure(seconds: number): string {
    return seconds > 0 && seconds < 0.3 ? `1/${Math.round(1 / seconds)} s` : `${trim(seconds, 1)} s`;
}

export function formatCoordinate(value: number, axis: 'lat' | 'lng'): string {
    // Rounding the total first keeps the seconds from showing as 60.00.
    const hundredths = Math.round(Math.abs(value) * 360000);
    const degrees = Math.floor(hundredths / 360000);
    const minutes = Math.floor((hundredths % 360000) / 6000);
    const seconds = ((hundredths % 6000) / 100).toFixed(2);
    const direction = axis === 'lat' ? (value < 0 ? 'S' : 'N') : value < 0 ? 'W' : 'E';
    return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
}

export function getCoordinates(exif: ExifData): { latitude: number; longitude: number } | null {
    const { latitude, longitude } = exif;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

type Formatter = (value: unknown, exif: ExifData) => string | null;

const numeric =
    (format: (n: number) => string): Formatter =>
    (value) =>
        typeof value === 'number' && Number.isFinite(value) ? format(value) : formatValue(value);

const isBelowSeaLevel = (ref: unknown) => ref === 1 || (ref instanceof Uint8Array && ref[0] === 1);

const SPEED_UNITS: Record<string, string> = { K: 'km/h', M: 'mph', N: 'knots' };

const SECTIONS: { id: ExifSection['id']; label: string; tags: [string, string, Formatter?][] }[] = [
    {
        id: 'camera',
        label: 'Camera',
        tags: [
            ['Make', 'Make'],
            ['Model', 'Model'],
            ['LensModel', 'Lens'],
            ['LensMake', 'Lens Make'],
            ['Software', 'Software'],
        ],
    },
    {
        id: 'settings',
        label: 'Capture Settings',
        tags: [
            ['ExposureTime', 'Shutter Speed', numeric(formatExposure)],
            ['FNumber', 'Aperture', numeric((n) => `f/${trim(n, 1)}`)],
            ['ISO', 'ISO'],
            ['FocalLength', 'Focal Length', numeric((n) => `${trim(n, 1)} mm`)],
            ['FocalLengthIn35mmFormat', '35mm Equivalent', numeric((n) => `${n} mm`)],
            ['ExposureMode', 'Exposure Mode'],
            ['ExposureProgram', 'Exposure Program'],
            ['MeteringMode', 'Metering Mode'],
            ['Flash', 'Flash'],
            ['WhiteBalance', 'White Balance'],
            ['BrightnessValue', 'Brightness', numeric((n) => trim(n, 2))],
            ['ExposureCompensation', 'Exposure Compensation', numeric((n) => `${trim(n, 2)} EV`)],
        ],
    },
    {
        id: 'datetime',
        label: 'Date & Time',
        tags: [
            ['DateTimeOriginal', 'Date Taken'],
            ['CreateDate', 'Create Date'],
            ['ModifyDate', 'Last Modified'],
            ['OffsetTimeOriginal', 'Time Zone Offset'],
        ],
    },
    {
        id: 'gps',
        label: 'GPS Location',
        tags: [
            ['latitude', 'Latitude', numeric((n) => formatCoordinate(n, 'lat'))],
            ['longitude', 'Longitude', numeric((n) => formatCoordinate(n, 'lng'))],
            [
                'GPSAltitude',
                'Altitude',
                (value, exif) =>
                    typeof value === 'number' && Number.isFinite(value)
                        ? `${trim(isBelowSeaLevel(exif.GPSAltitudeRef) ? -value : value, 1)} m`
                        : null,
            ],
            [
                'GPSSpeed',
                'Speed',
                (value, exif) =>
                    typeof value === 'number' && Number.isFinite(value)
                        ? `${trim(value, 1)} ${SPEED_UNITS[String(exif.GPSSpeedRef)] ?? 'km/h'}`
                        : null,
            ],
        ],
    },
];

export function buildSections(exif: ExifData): ExifSection[] {
    const shown = new Set<string>();
    const sections = SECTIONS.map(({ id, label, tags }): ExifSection => ({
        id,
        label,
        fields: tags.flatMap(([key, fieldLabel, format]) => {
            shown.add(key);
            const raw = exif[key];
            if (raw === undefined || raw === null) return [];
            const value = format ? format(raw, exif) : formatValue(raw);
            return value === null ? [] : [{ label: fieldLabel, value }];
        }),
    }));
    const other: ExifSection = {
        id: 'other',
        label: 'All Other Tags',
        fields: Object.entries(exif).flatMap(([key, raw]) => {
            const value = shown.has(key) ? null : formatValue(raw);
            return value === null ? [] : [{ label: key, value }];
        }),
    };
    return [...sections, other].filter((section) => section.fields.length > 0);
}

export function toJson(
    file: { name: string; size: number; type: string; lastModified: number },
    exif: ExifData,
): string {
    const { name, size, type, lastModified } = file;
    return JSON.stringify(
        { file: { name, size, type, lastModified }, exif },
        function (this: Record<string, unknown>, key: string, value: unknown) {
            // Read the original value: Date has already been turned into a UTC string by this point.
            const raw = this[key];
            if (raw instanceof Date) return formatDate(raw);
            return ArrayBuffer.isView(raw) ? `${raw.byteLength} bytes` : value;
        },
        2,
    );
}

export function formatFileSize(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${trim(bytes / 1024 ** i, 2)} ${units[i]}`;
}
