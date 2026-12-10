import { formatClock, formatDistance, type Sample, type Track } from '../lib/telemetry';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

type Row = [label: string, value: string | undefined];

const show = (value: number | undefined, digits: number, unit = '') =>
    value === undefined ? undefined : `${value.toFixed(digits)}${unit}`;

function Rows({ title, rows }: { title: string; rows: Row[] }) {
    return (
        <section className="rounded-2xl border border-gray-200 bg-surface p-4">
            <h2 className="mb-3 text-base font-semibold text-ink">{title}</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                {rows.map(([label, value]) => (
                    <div key={label} className="min-w-0">
                        <dt className="text-sm text-gray-600">{label}</dt>
                        <dd className="break-words font-mono text-base text-ink tabular-nums">{value ?? '-'}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

/** Readings at the current moment. Rows a file never reports are left out. */
export function LiveReadout({ track, now, showHeading }: { track: Track; now: Sample; showHeading: boolean }) {
    const has = (key: keyof Sample) => track.samples.some((sample) => sample[key] !== undefined);
    const heading = track.hasSensorHeading || showHeading ? now.headingDeg : undefined;
    const rows: Row[] = [
        ['Time', formatClock(now.time)],
        ['Latitude', show(now.lat, 6)],
        ['Longitude', show(now.lon, 6)],
        ['Altitude', show(now.alt, 1, ' m')],
        ['Speed', show(now.speedKmh, 1, ' km/h')],
        [
            'Heading',
            heading === undefined
                ? undefined
                : `${track.hasSensorHeading ? '' : '~'}${Math.round(heading)}° ${COMPASS[Math.round(heading / 45) % 8]}`,
        ],
    ];
    const optional: [keyof Sample, Row][] = [
        ['sats', ['Satellites', show(now.sats, 0)]],
        ['vSpeedMs', ['Vertical speed', show(now.vSpeedMs, 1, ' m/s')]],
        ['homeDistanceM', ['From home', show(now.homeDistanceM, 1, ' m')]],
        ['gForce', ['G-force', show(now.gForce, 2, ' g')]],
        ['gyroDegS', ['Rotation', show(now.gyroDegS, 0, '°/s')]],
    ];
    rows.push(...optional.filter(([key]) => has(key)).map(([, row]) => row));

    const camera = [
        now.aperture,
        now.shutter,
        now.iso && `ISO ${now.iso}`,
        now.ev && `EV ${now.ev}`,
        now.colorTemp,
        now.colorMode,
        now.luminance !== undefined && `Luma ${now.luminance}`,
        now.scene,
    ].filter(Boolean);

    return (
        <>
            <Rows title="At this moment" rows={rows} />
            {camera.length > 0 && <p className="font-mono text-sm text-gray-700">{camera.join('  ·  ')}</p>}
        </>
    );
}

export function RouteSummary({ track }: { track: Track }) {
    const rows: Row[] = [
        ['Distance', formatDistance(track.distanceM)],
        ['Highest altitude', show(track.maxAlt, 1, ' m')],
        ['Top speed', show(track.maxSpeedKmh, 1, ' km/h')],
        ['GPS points', track.route.length.toLocaleString('en')],
    ];
    if (track.maxHomeDistanceM !== undefined) rows.push(['Farthest from home', formatDistance(track.maxHomeDistanceM)]);
    return <Rows title="Whole route" rows={rows} />;
}
