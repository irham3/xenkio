'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Choice } from '@/components/shared/choice';
import { ClearButton } from '@/components/shared';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { parseGpx, parseSrt } from '../lib/parse';
import { buildTrack, isValidPosition, sampleAt, type Sample, type Track } from '../lib/telemetry';
import type { MapLayer, MapView, RouteColor } from './flight-map';
import { ProfileChart } from './profile-chart';
import { LiveReadout, RouteSummary } from './readout';

// Leaflet touches `window` when it is imported.
const FlightMap = dynamic(() => import('./flight-map'), {
    ssr: false,
    loading: () => <div className="h-[26rem] w-full rounded-2xl bg-washi-deep sm:h-[32rem]" />,
});

const VIDEO = /\.(mp4|mov|m4v)$/i;
const SIDECAR = /\.(srt|gpx)$/i;
const ACCEPT = '.mp4,.mov,.m4v,.srt,.gpx,video/mp4,video/quicktime';

const INITIAL_VIEW: MapView = {
    layer: 'streets',
    color: 'speed',
    follow: true,
    showHeading: false,
    fov: 'auto',
    tiltDeg: -35,
};

const LAYERS: [MapLayer, string][] = [
    ['streets', 'Streets'],
    ['satellite', 'Satellite'],
    ['topo', 'Terrain'],
];
const COLORS: [RouteColor, string][] = [
    ['speed', 'Speed'],
    ['time', 'Time'],
    ['solid', 'One colour'],
];
const FOVS: [string, string][] = [
    ['auto', 'Auto'],
    ['110', 'Ultra-wide'],
    ['82', 'Wide'],
    ['65', 'Linear'],
    ['30', 'Tele'],
    ['off', 'Off'],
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
    const [isDragOver, setIsDragOver] = useState(false);
    const [time, setTime] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [view, setView] = useState(INITIAL_VIEW);
    const video = useRef<HTMLVideoElement>(null);
    const input = useRef<HTMLInputElement>(null);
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

    const clear = () => {
        job.current?.abort();
        setVideoUrl(null);
        setTrack(null);
        setMessage(null);
        setProgress(null);
        setTime(0);
        setPlaying(false);
    };

    const now = useMemo(() => (track ? sampleAt(track.samples, time) : undefined), [track, time]);
    const hasRoute = Boolean(track && track.route.length > 0);
    const hasHeading = Boolean(track && (track.hasSensorHeading || view.showHeading));
    const update = (patch: Partial<MapView>) => setView((current) => ({ ...current, ...patch }));

    return (
        <div
            onDragOver={(event) => {
                event.preventDefault();
                setIsDragOver(true);
            }}
            onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragOver(false);
            }}
            onDrop={(event) => {
                event.preventDefault();
                setIsDragOver(false);
                void open(Array.from(event.dataTransfer.files));
            }}
            className="space-y-4"
        >
            <input
                ref={input}
                type="file"
                multiple
                accept={ACCEPT}
                className="hidden"
                onChange={(event) => {
                    void open(Array.from(event.target.files ?? []));
                    event.target.value = '';
                }}
            />

            {!videoUrl && !track ? (
                <div className="mx-auto w-full max-w-3xl space-y-3">
                    <button
                        type="button"
                        onClick={() => input.current?.click()}
                        className={cn(
                            'dropzone flex w-full cursor-pointer flex-col items-center gap-4 p-8 text-center sm:p-16',
                            isDragOver && 'border-primary bg-primary-50',
                        )}
                    >
                        <UploadSimple weight="bold" className="h-8 w-8 text-brand" aria-hidden />
                        <span className="space-y-1.5">
                            <span className="block text-xl font-semibold text-ink">
                                {isDragOver ? 'Drop the files here' : 'Click to choose or drag and drop'}
                            </span>
                            <span className="block text-sm text-gray-600">
                                A drone or action camera video (MP4, MOV), or its .SRT or .GPX file
                            </span>
                        </span>
                    </button>
                    <p className="text-center text-sm text-gray-600">
                        Your files stay on this device. The map downloads tiles for the area of your route from
                        OpenStreetMap, Esri or OpenTopoMap.
                    </p>
                </div>
            ) : (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-sm text-gray-700">
                            {progress === null ? source : `Reading telemetry, ${progress}%`}
                        </p>
                        {/* Announced once, not at every percent. */}
                        <p className="sr-only" role="status">
                            {progress === null ? '' : 'Reading telemetry'}
                        </p>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
                                Open another file
                            </Button>
                            <ClearButton onClick={clear} />
                        </div>
                    </div>
                    {progress !== null && <Progress value={progress} aria-label="Reading telemetry" />}
                </>
            )}

            {message && (
                <Alert>
                    <AlertDescription>{message}</AlertDescription>
                </Alert>
            )}

            {(videoUrl || track) && (
                <div className="grid items-start gap-4 lg:grid-cols-2">
                    <div className="min-w-0 space-y-4">
                        {videoUrl && (
                            <video
                                ref={video}
                                src={videoUrl}
                                controls
                                playsInline
                                className="max-h-[28rem] w-full rounded-2xl bg-gray-950"
                                onPlay={() => setPlaying(true)}
                                onPause={() => setPlaying(false)}
                                onEnded={() => setPlaying(false)}
                                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                            />
                        )}
                        {track && now && (
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-4"
                            >
                                <ProfileChart samples={track.samples} time={time} onSeek={seek} />
                                <LiveReadout track={track} now={now} showHeading={view.showHeading} />
                            </motion.div>
                        )}
                    </div>

                    {track && hasRoute && (
                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.08 }}
                            className="min-w-0 space-y-4"
                        >
                            <FlightMap track={track} time={time} playing={playing} view={view} onSeek={seek} />

                            <div className="space-y-4 rounded-2xl border border-gray-200 bg-surface p-4">
                                <Choice
                                    legend="Map"
                                    name="map-layer"
                                    options={LAYERS}
                                    value={view.layer}
                                    onChange={(layer) => update({ layer })}
                                />
                                <Choice
                                    legend="Colour the route by"
                                    name="route-color"
                                    options={track.maxSpeedKmh ? COLORS : COLORS.slice(1)}
                                    value={!track.maxSpeedKmh && view.color === 'speed' ? 'solid' : view.color}
                                    onChange={(color) => update({ color })}
                                />
                                <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-ink">
                                    Keep the marker in view while playing
                                    <Switch checked={view.follow} onCheckedChange={(follow) => update({ follow })} />
                                </label>
                                {!track.hasSensorHeading && (
                                    <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-ink">
                                        Estimate heading from movement (the file has no compass)
                                        <Switch
                                            checked={view.showHeading}
                                            onCheckedChange={(showHeading) => update({ showHeading })}
                                        />
                                    </label>
                                )}
                                {hasHeading && (
                                    <>
                                        <Choice
                                            legend="Camera view on the ground"
                                            name="fov"
                                            options={FOVS}
                                            value={String(view.fov)}
                                            onChange={(fov) =>
                                                update({ fov: fov === 'auto' || fov === 'off' ? fov : Number(fov) })
                                            }
                                        />
                                        {view.fov !== 'off' && (
                                            <div className="space-y-2">
                                                <p className="text-sm font-medium text-ink">
                                                    Camera tilt <span className="font-mono">{view.tiltDeg}°</span>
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
                            <RouteSummary track={track} />
                        </motion.div>
                    )}
                </div>
            )}
        </div>
    );
}
