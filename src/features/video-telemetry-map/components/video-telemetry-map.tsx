'use client';

import { useDropzone } from '@/lib/file-drop';
import { StartSheet } from '@/components/tools/start-sheet';
import { TelemetryScene } from './telemetry-scene';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { DriveLinkImport } from '@/components/shared';
import { Choices } from '@/components/tools/spread';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { parseGpx, parseSrt } from '../lib/parse';
import { buildTrack, isValidPosition, sampleAt, type Sample, type Track } from '../lib/telemetry';
import type { MapLayer, MapView, RouteColor } from './flight-map';
import { ProfileChart } from './profile-chart';
import { LiveReadout, RouteSummary } from './readout';

// Leaflet touches `window` when it is imported.
const FlightMap = dynamic(() => import('./flight-map'), {
    ssr: false,
    loading: () => <div className="h-[26rem] w-full bg-washi-deep sm:h-[32rem]" />,
});

const VIDEO = /\.(mp4|mov|m4v)$/i;
const SIDECAR = /\.(srt|gpx)$/i;
const ACCEPT = {
    'video/mp4': ['.mp4', '.m4v'],
    'video/quicktime': ['.mov'],
    'application/x-subrip': ['.srt'],
    'application/gpx+xml': ['.gpx'],
};

const INITIAL_VIEW: MapView = {
    layer: 'streets',
    color: 'speed',
    follow: true,
    showHeading: false,
    fov: 'auto',
    tiltDeg: -35,
};

const LAYERS: { value: MapLayer; label: string }[] = [
    { value: 'streets', label: 'Streets' },
    { value: 'satellite', label: 'Satellite' },
    { value: 'topo', label: 'Terrain' },
];
const COLORS: { value: RouteColor; label: string }[] = [
    { value: 'speed', label: 'Speed' },
    { value: 'time', label: 'Time' },
    { value: 'solid', label: 'One colour' },
];
const FOVS: { value: string; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: '110', label: 'Ultra-wide' },
    { value: '82', label: 'Wide' },
    { value: '65', label: 'Linear' },
    { value: '30', label: 'Tele' },
    { value: 'off', label: 'Off' },
];

const NO_TRACK_MESSAGE =
    'This video has no telemetry track. GPS or video captions may have been off while recording. Add the .SRT or .GPX file that came with it.';
const NO_GPS_MESSAGE =
    'No GPS position was found, so there is no route to draw. Camera and motion readings are shown if the file has them.';

export function VideoTelemetryMap() {
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [track, setTrack] = useState<Track | null>(null);
    const [source, setSource] = useState('');
    const [progress, setProgress] = useState<number | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [time, setTime] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [view, setView] = useState(INITIAL_VIEW);
    const video = useRef<HTMLVideoElement>(null);
    const job = useRef<AbortController | null>(null);

    useEffect(() => {
        const element = video.current;
        return () => {
            if (!videoUrl) return;
            // A removed player keeps loading its file; stop it before the URL goes away.
            if (element && !element.isConnected) {
                element.removeAttribute('src');
                element.load();
            }
            URL.revokeObjectURL(videoUrl);
        };
    }, [videoUrl]);
    useEffect(() => () => job.current?.abort(), []);

    // `timeupdate` fires only a few times a second, too coarse for a moving marker.
    useEffect(() => {
        if (!playing) return;
        let frame = requestAnimationFrame(function tick() {
            if (video.current) setTime(video.current.currentTime);
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [playing]);

    const seek = (next: number) => {
        if (video.current) video.current.currentTime = next;
        setTime(next);
    };

    const show = (samples: Sample[], name: string) => {
        const next = buildTrack(samples);
        setTrack(next);
        setSource(name);
        setMessage(next.route.length > 0 ? null : NO_GPS_MESSAGE);
    };

    const open = async (files: File[]) => {
        const movie = files.find((file) => VIDEO.test(file.name));
        const sidecar = files.find((file) => SIDECAR.test(file.name));
        if (!movie && !sidecar) {
            setMessage('Choose an MP4 or MOV video, or an .SRT or .GPX file.');
            return;
        }

        job.current?.abort();
        const controller = new AbortController();
        job.current = controller;
        const { signal } = controller;
        // A route loaded on its own stays when its video is added afterwards.
        const keepsTrack = Boolean(movie && !videoUrl && track);
        setMessage(null);
        setProgress(null);

        try {
            if (movie) {
                setVideoUrl(URL.createObjectURL(movie));
                setTime(0);
                setPlaying(false);
                if (!keepsTrack) {
                    setTrack(null);
                    setSource(movie.name);
                }
            }
            let sidecarNote: string | undefined;
            // A sidecar dropped together with its video replaces the video's own track.
            if (sidecar) {
                const text = await sidecar.text();
                if (signal.aborted) return;
                const samples = /\.gpx$/i.test(sidecar.name) ? parseGpx(text) : parseSrt(text);
                if (samples.length > 0) {
                    show(samples, sidecar.name);
                    return;
                }
                sidecarNote = `No positions or readings were found in ${sidecar.name}.`;
                setMessage(sidecarNote);
            }
            if (movie) {
                setProgress(0);
                const { readMp4Telemetry } = await import('../lib/mp4');
                const samples = await readMp4Telemetry(movie, signal, setProgress);
                if (signal.aborted) return;
                // A route already on screen is only replaced by one that also has positions.
                const replaces = samples && (!keepsTrack || samples.some((s) => isValidPosition(s.lat, s.lon)));
                if (replaces) show(samples, movie.name);
                else if (!keepsTrack) setMessage(NO_TRACK_MESSAGE);
                if (sidecarNote) setMessage(sidecarNote);
            }
        } catch {
            if (signal.aborted) return;
            setMessage('This file could not be read. It may be damaged. Try its .SRT or .GPX file instead.');
        }
        setProgress(null);
    };

    // A rejected file goes on to `open`, which says what to choose instead.
    const dropzone = useDropzone({
        onDrop: (accepted, rejected) => void open([...accepted, ...rejected.map(({ file }) => file)]),
        accept: ACCEPT,
        multiple: true,
        noClick: true,
        noKeyboard: true,
    });
    const { getRootProps, getInputProps, isDragActive, open: browse } = dropzone;
    const started = Boolean(videoUrl || track);

    const now = useMemo(() => (track ? sampleAt(track.samples, time) : undefined), [track, time]);
    const hasRoute = Boolean(track && track.route.length > 0);
    const hasHeading = Boolean(track && (track.hasSensorHeading || view.showHeading));
    const update = (patch: Partial<MapView>) => setView((current) => ({ ...current, ...patch }));

    return (
        // Before a file is open the start sheet takes the drop itself.
        <div {...(started ? getRootProps({ tabIndex: -1 }) : {})} className="space-y-4">
            {started && <input {...getInputProps()} aria-label="Choose a video or a route file" />}

            {!started ? (
                <div className="space-y-3">
                    <StartSheet
                        dropzone={dropzone}
                        title="Drop a drone or action camera video"
                        hint="MP4 or MOV, or the .SRT or .GPX file that came with it"
                        action="Choose files"
                        inputLabel="Choose a video or a route file"
                        onFiles={(files) => void open(files)}
                        scene={<TelemetryScene />}
                    />
                    <p className="text-sm text-gray-700">
                        Your files stay on this device. The map downloads tiles for the area of your route from
                        OpenStreetMap, Esri or OpenTopoMap.
                    </p>
                </div>
            ) : (
                <>
                    <p className="min-w-0 break-all text-gray-600">
                        {isDragActive
                            ? 'Let go to add it'
                            : progress === null
                              ? source
                              : `Reading telemetry, ${progress}%`}
                    </p>
                    {/* Announced once, not at every percent. */}
                    <p className="sr-only" role="status">
                        {progress === null ? '' : 'Reading telemetry'}
                    </p>
                    {progress !== null && <Progress value={progress} aria-label="Reading telemetry" />}
                </>
            )}

            {message && (
                <Alert>
                    <AlertDescription>{message}</AlertDescription>
                </Alert>
            )}

            {(videoUrl || track) && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    <div className={cn('grid items-start gap-6', videoUrl && hasRoute && 'min-[54rem]:grid-cols-2')}>
                        {videoUrl && (
                            <video
                                ref={video}
                                src={videoUrl}
                                controls
                                playsInline
                                className="theme-fixed max-h-[32rem] w-full bg-[#141414] shadow-md"
                                onPlay={() => setPlaying(true)}
                                onPause={() => setPlaying(false)}
                                onEnded={() => setPlaying(false)}
                                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                            />
                        )}
                        {track && hasRoute && (
                            <div className="min-w-0">
                                <FlightMap track={track} time={time} playing={playing} view={view} onSeek={seek} />
                            </div>
                        )}
                    </div>

                    {track && now && <ProfileChart samples={track.samples} time={time} onSeek={seek} />}

                    {track && now && (
                        <div
                            className={cn(
                                'grid gap-x-10 gap-y-8 border-t border-dashed border-gray-300 pt-6',
                                hasRoute && 'min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]',
                            )}
                        >
                            <div className="min-w-0 space-y-8">
                                <LiveReadout track={track} now={now} showHeading={view.showHeading} />
                                {hasRoute && <RouteSummary track={track} />}
                            </div>

                            {hasRoute && (
                                <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                                    <Choices
                                        legend="Map"
                                        showLegend
                                        name="map-layer"
                                        options={LAYERS}
                                        value={view.layer}
                                        onChange={(layer) => update({ layer })}
                                    />
                                    <Choices
                                        legend="Colour the route by"
                                        showLegend
                                        name="route-color"
                                        options={track.maxSpeedKmh ? COLORS : COLORS.slice(1)}
                                        value={!track.maxSpeedKmh && view.color === 'speed' ? 'solid' : view.color}
                                        onChange={(color) => update({ color })}
                                    />
                                    <label className="flex min-h-11 items-center gap-3 text-ink">
                                        <input
                                            type="checkbox"
                                            className="accent-primary size-5 shrink-0"
                                            checked={view.follow}
                                            onChange={(event) => update({ follow: event.target.checked })}
                                        />
                                        Keep the marker in view while playing
                                    </label>
                                    {!track.hasSensorHeading && (
                                        <label className="flex min-h-11 items-center gap-3 text-ink">
                                            <input
                                                type="checkbox"
                                                className="accent-primary size-5 shrink-0"
                                                checked={view.showHeading}
                                                onChange={(event) => update({ showHeading: event.target.checked })}
                                            />
                                            Estimate heading from movement (the file has no compass)
                                        </label>
                                    )}
                                    {hasHeading && (
                                        <>
                                            <Choices
                                                legend="Camera view on the ground"
                                                showLegend
                                                name="fov"
                                                options={FOVS}
                                                value={String(view.fov)}
                                                onChange={(fov) =>
                                                    update({
                                                        fov: fov === 'auto' || fov === 'off' ? fov : Number(fov),
                                                    })
                                                }
                                            />
                                            {view.fov !== 'off' && (
                                                <div className="space-y-2">
                                                    <p className="text-ink">
                                                        Camera tilt{' '}
                                                        <span className="tabular-nums">{view.tiltDeg}°</span>
                                                    </p>
                                                    <Slider
                                                        aria-label="Camera tilt in degrees"
                                                        min={-90}
                                                        max={-10}
                                                        step={5}
                                                        value={[view.tiltDeg]}
                                                        onValueChange={([tiltDeg]) => update({ tiltDeg })}
                                                    />
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </motion.div>
            )}

            {started && (
                <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                    <button type="button" className="btn-secondary" onClick={browse}>
                        Choose another file
                    </button>
                    <DriveLinkImport onFile={(file) => void open([file])} />
                </div>
            )}
        </div>
    );
}
