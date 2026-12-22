'use client';

import { useEffect, useRef } from 'react';
import { nearest } from '@/lib/video-frames';
import type { Crop, Size } from '../lib/camera-path';
import { drawCrop } from '../lib/video';

interface FramedPreviewProps {
    url: string;
    frame: Size;
    timestamps: number[];
    crops: Crop[];
    size: Size;
}

/** The original with the camera's crop marked, and the framed picture beside it, both following playback. */
export function FramedPreview({ url, frame, timestamps, crops, size }: FramedPreviewProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const markRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const mark = markRef.current;
        if (!video || !canvas || !mark) return;
        let handle = 0;
        let stopped = false;

        const draw = () => {
            if (video.readyState < 2) return;
            const crop = crops[nearest(timestamps, timestamps[0] + video.currentTime)];
            drawCrop(canvas, video, crop);
            mark.style.left = `${(crop.x / frame.width) * 100}%`;
            mark.style.top = `${(crop.y / frame.height) * 100}%`;
            mark.style.width = `${(crop.width / frame.width) * 100}%`;
            mark.style.height = `${(crop.height / frame.height) * 100}%`;
        };
        // Every decoded frame where the browser can say so, every display frame where it cannot.
        const loop = () => {
            if (stopped) return;
            draw();
            handle =
                'requestVideoFrameCallback' in video
                    ? video.requestVideoFrameCallback(loop)
                    : requestAnimationFrame(loop);
        };
        const stop = () => {
            if ('cancelVideoFrameCallback' in video) video.cancelVideoFrameCallback(handle);
            cancelAnimationFrame(handle);
        };
        const play = () => {
            stop();
            loop();
        };

        draw();
        video.addEventListener('loadeddata', draw);
        video.addEventListener('seeked', draw);
        video.addEventListener('play', play);
        if (!video.paused) play();
        return () => {
            stopped = true;
            stop();
            video.removeEventListener('loadeddata', draw);
            video.removeEventListener('seeked', draw);
            video.removeEventListener('play', play);
        };
    }, [crops, timestamps, frame]);

    return (
        <div className="grid items-start gap-4 sm:grid-cols-[3fr_2fr]">
            <figure className="space-y-1.5">
                <div className="theme-fixed relative overflow-hidden bg-black shadow-md">
                    <video
                        ref={videoRef}
                        src={url}
                        controls
                        muted
                        playsInline
                        preload="auto"
                        className="block w-full"
                    />
                    <div
                        ref={markRef}
                        aria-hidden
                        className="pointer-events-none absolute rounded-sm border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.45)]"
                    />
                </div>
                <figcaption className="text-[0.9375rem] text-gray-600">
                    Original, with the part the camera keeps
                </figcaption>
            </figure>
            <figure className="space-y-1.5">
                <canvas
                    ref={canvasRef}
                    width={size.width}
                    height={size.height}
                    aria-label="Framed preview"
                    className="mx-auto block max-h-[60vh] w-auto max-w-full bg-black shadow-md"
                />
                <figcaption className="text-center text-[0.9375rem] text-gray-600">
                    Framed, {size.width} × {size.height}
                </figcaption>
            </figure>
        </div>
    );
}
