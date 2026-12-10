'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { findDwells, formatClock, groundFootprint, sampleAt, type Track } from '../lib/telemetry';

export type MapLayer = 'streets' | 'satellite' | 'topo';
export type RouteColor = 'speed' | 'time' | 'solid';

export interface MapView {
    layer: MapLayer;
    color: RouteColor;
    follow: boolean;
    showHeading: boolean;
    /** Horizontal field of view in degrees; `auto` uses the file's lens data. */
    fov: 'auto' | 'off' | number;
    tiltDeg: number;
}

const BRAND = '#0272ad';
const INK = '#0a1a2a';
const ACCENT = '#c2410c';
/** Low to high: sky, brand, deep indigo, orange. */
const RAMP = ['#38bdf8', BRAND, '#0f4c74', ACCENT];
const DEFAULT_HFOV = 82;

const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const LAYERS: Record<MapLayer, [string, L.TileLayerOptions]> = {
    streets: [
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
            maxNativeZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        },
    ],
    satellite: [esri, { maxNativeZoom: 18, attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics' }],
    topo: [
        'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        { maxNativeZoom: 17, attribution: '&copy; OpenStreetMap, SRTM | OpenTopoMap (CC-BY-SA)' },
    ],
};

const rampColor = (ratio: number) => RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.floor(ratio * RAMP.length)))];

/** A dot spacing in seconds that keeps a route under about 100 dots. */
const dotSpacing = (seconds: number) =>
    [1, 2, 5, 10, 15, 30, 60, 120].find((step) => seconds / step <= 100) ?? Math.ceil(seconds / 100);

interface Live {
    marker: L.Marker;
    footprint: L.Polygon;
    sightLine: L.Polyline;
    accuracy: L.Circle;
    dwells: { start: number; end: number; marker: L.Marker }[];
}

export default function FlightMap({
    track,
    time,
    playing,
    view,
    onSeek,
}: {
    track: Track;
    time: number;
    playing: boolean;
    view: MapView;
    onSeek: (time: number) => void;
}) {
    const container = useRef<HTMLDivElement>(null);
    const map = useRef<L.Map | null>(null);
    const group = useRef<L.LayerGroup | null>(null);
    const live = useRef<Live | null>(null);
    const seek = useRef(onSeek);

    useEffect(() => {
        seek.current = onSeek;
    }, [onSeek]);

    useEffect(() => {
        if (!container.current) return;
        const instance = L.map(container.current, { center: [0, 0], zoom: 2, maxZoom: 21 });
        const observer = new ResizeObserver(() => instance.invalidateSize());
        observer.observe(container.current);
        map.current = instance;
        group.current = L.layerGroup().addTo(instance);
        return () => {
            observer.disconnect();
            instance.remove();
            map.current = null;
        };
    }, []);

    useEffect(() => {
        if (!map.current) return;
        const [url, options] = LAYERS[view.layer];
        const tiles = L.tileLayer(url, { ...options, maxZoom: 21, crossOrigin: 'anonymous' }).addTo(map.current);
        return () => {
            tiles.remove();
        };
    }, [view.layer]);

    // Frame the route when a new file is loaded, not on every setting change.
    useEffect(() => {
        const points = track.route.map((p) => L.latLng(p.lat, p.lon));
        if (points.length > 0) map.current?.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 18 });
    }, [track]);

    useEffect(() => {
        const layers = group.current;
        const { route } = track;
        if (!layers || route.length === 0) return;
        const first = route[0];
        const last = route[route.length - 1];
        const duration = last.time - first.time;

        // At most 400 segments, so a long route stays fast.
        const stride = Math.max(1, Math.floor(route.length / 400));
        for (let i = 0; i < route.length - 1; i += stride) {
            const a = route[i];
            let color = BRAND;
            if (view.color === 'time') color = rampColor((a.time - first.time) / (duration || 1));
            else if (view.color === 'speed' && track.maxSpeedKmh) {
                color = rampColor((a.speedKmh ?? 0) / track.maxSpeedKmh);
            }
            // Every point of the stretch, so the line still follows the corners the marker takes.
            L.polyline(
                route.slice(i, i + stride + 1).map((p): [number, number] => [p.lat, p.lon]),
                { color, weight: 4, opacity: 0.9, interactive: false },
            ).addTo(layers);
        }

        const dot = (lat: number, lon: number, at: number, fill: string, radius: number) => {
            L.circleMarker([lat, lon], { radius, color: '#fff', weight: 1.5, fillColor: fill, fillOpacity: 1 })
                .bindTooltip(formatClock(at), { direction: 'top' })
                .on('click', () => seek.current(at))
                .addTo(layers);
        };
        const step = dotSpacing(duration);
        for (let at = first.time + step; at < last.time - 0.25; at += step) {
            const point = sampleAt(route, at);
            if (point?.lat !== undefined && point.lon !== undefined) dot(point.lat, point.lon, at, BRAND, 4);
        }
        dot(first.lat, first.lon, first.time, '#15803d', 6);
        dot(last.lat, last.lon, last.time, ACCENT, 6);

        const dwells = findDwells(route).map(({ lat, lon, start, end }) => {
            const size = Math.round(Math.min(44, 22 + Math.sqrt(end - start) * 4.4));
            const marker = L.marker([lat, lon], {
                icon: L.divIcon({ className: 'telemetry-dwell', iconSize: [size, size] }),
                keyboard: false,
            })
                .bindTooltip(`Stayed ${(end - start).toFixed(1)} s from ${formatClock(start)}`, { direction: 'top' })
                .on('click', () => seek.current(start))
                .addTo(layers);
            return { start, end, marker };
        });

        const outline = { color: BRAND, weight: 1.5, interactive: false };
        live.current = {
            dwells,
            footprint: L.polygon([], { ...outline, dashArray: '5 5', fillOpacity: 0.14 }).addTo(layers),
            sightLine: L.polyline([], { ...outline, dashArray: '3 5' }).addTo(layers),
            accuracy: L.circle([first.lat, first.lon], { ...outline, radius: 0, fillOpacity: 0.08 }),
            marker: L.marker([first.lat, first.lon], {
                icon: L.divIcon({
                    className: 'telemetry-marker',
                    iconSize: [48, 48],
                    html: `<svg viewBox="0 0 48 48" aria-hidden="true"><path data-heading d="M24 2 33 18H15Z" fill="${INK}"/><circle cx="24" cy="24" r="8" fill="${ACCENT}" stroke="#fff" stroke-width="3"/></svg>`,
                }),
                zIndexOffset: 1000,
                keyboard: false,
            }).addTo(layers),
        };

        return () => {
            // The accuracy ring sits on the map itself, outside the group.
            live.current?.accuracy.remove();
            layers.clearLayers();
            live.current = null;
        };
    }, [track, view.color]);

    useEffect(() => {
        const parts = live.current;
        const now = sampleAt(track.route, time);
        if (!parts || !map.current || now?.lat === undefined || now.lon === undefined) return;
        const position = L.latLng(now.lat, now.lon);
        parts.marker.setLatLng(position);

        const heading = track.hasSensorHeading || view.showHeading ? now.headingDeg : undefined;
        const arrow = parts.marker.getElement()?.querySelector<SVGPathElement>('[data-heading]');
        if (arrow) {
            arrow.style.display = heading === undefined ? 'none' : '';
            arrow.style.transformOrigin = '24px 24px';
            arrow.style.transform = `rotate(${heading ?? 0}deg)`;
        }

        if (heading !== undefined && view.fov !== 'off') {
            const { corners, center } = groundFootprint({
                lat: now.lat,
                lon: now.lon,
                alt: now.alt,
                headingDeg: heading,
                hfovDeg: view.fov === 'auto' ? (now.hfovDeg ?? DEFAULT_HFOV) : view.fov,
                tiltDeg: view.tiltDeg,
            });
            parts.footprint.setLatLngs(corners);
            parts.sightLine.setLatLngs([position, center]);
        } else {
            parts.footprint.setLatLngs([]);
            parts.sightLine.setLatLngs([]);
        }

        if (now.gpsDop === undefined) parts.accuracy.remove();
        else
            parts.accuracy
                .setLatLng(position)
                .setRadius(Math.max(1, now.gpsDop * 2.5))
                .addTo(map.current);

        for (const { start, end, marker } of parts.dwells) {
            const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
            marker.getElement()?.style.setProperty('--progress', `${progress}turn`);
        }

        if (view.follow && playing && !map.current.getBounds().pad(-0.2).contains(position)) {
            map.current.panTo(position, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches });
        }
    }, [track, time, playing, view]);

    return (
        <div
            ref={container}
            data-lenis-prevent
            role="region"
            aria-label="Route map"
            className="isolate h-[26rem] w-full overflow-hidden rounded-2xl border border-gray-200 bg-washi-deep sm:h-[32rem]"
        />
    );
}
