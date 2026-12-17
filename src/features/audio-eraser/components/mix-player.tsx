'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { Choice } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { formatMediaDuration } from '@/features/music-remover/lib/trim';
import { LayerPlayer } from '../lib/player';
import type { Separation } from '../types';

const ORIGINAL = 'original';
type Listen = 'mix' | 'original';

interface MixPlayerProps {
    separation: Separation;
    /** The video to show while the sound plays, when the file is one. */
    video: File | null;
    /** One volume per layer, in the order of the separation's layers. */
    gains: number[];
}

/** Plays the layers at the current volumes, or the original recording, with the picture of a video beside them. */
export function MixPlayer({ separation, video, gains }: MixPlayerProps) {
    const [listen, setListen] = useState<Listen>('mix');
    const [playing, setPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [problem, setProblem] = useState<string | null>(null);
    const player = useRef<LayerPlayer | null>(null);
    const picture = useRef<HTMLVideoElement>(null);
    const ids = useMemo(() => separation.layers.map((layer) => layer.id), [separation]);

    useEffect(() => {
        const next = new LayerPlayer(
            [
                ...separation.layers.map((layer) => ({ id: layer.id, channels: layer.channels })),
                { id: ORIGINAL, channels: separation.original },
            ],
            separation.sampleRate,
        );
        next.onEnded = () => {
            setPlaying(false);
            setPosition(0);
            picture.current?.pause();
        };
        player.current = next;
        return () => {
            next.dispose();
            player.current = null;
            setPlaying(false);
            setPosition(0);
        };
    }, [separation]);

    useEffect(() => {
        const current = player.current;
        if (!current) return;
        ids.forEach((id, index) => current.setGain(id, listen === 'mix' ? gains[index] : 0));
        current.setGain(ORIGINAL, listen === 'original' ? 1 : 0);
    }, [gains, ids, listen, separation]);

    const url = useMemo(() => (video ? URL.createObjectURL(video) : null), [video]);
    useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            const current = player.current;
            if (!current) return;
            setPosition(current.position);
            const element = picture.current;
            if (element && Math.abs(element.currentTime - current.position) > 0.25) {
                element.currentTime = current.position;
            }
        }, 100);
        return () => window.clearInterval(timer);
    }, [playing]);

    const toggle = async () => {
        const current = player.current;
        if (!current) return;
        if (current.isPlaying) {
            current.pause();
            picture.current?.pause();
            setPlaying(false);
            return;
        }
        try {
            await current.play();
            if (picture.current) {
                picture.current.currentTime = current.position;
                void picture.current.play().catch(() => undefined);
            }
            setProblem(null);
            setPlaying(true);
        } catch {
            setProblem('This browser could not start the preview.');
        }
    };

    const seek = (seconds: number) => {
        setPosition(seconds);
        if (picture.current) picture.current.currentTime = seconds;
        void player.current?.seek(seconds);
    };

    return (
        <div className="space-y-4">
            {url && (
                // The picture only shows the video; the sound comes from the layers.
                <video
                    ref={picture}
                    src={url}
                    muted
                    playsInline
                    className="max-h-80 w-full rounded-lg bg-black"
                    aria-label="Video preview, without its own sound"
                />
            )}
            <div className="flex items-center gap-3">
                <Button
                    type="button"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={playing ? 'Pause' : 'Play'}
                    onClick={() => void toggle()}
                >
                    {playing ? <Pause weight="fill" aria-hidden /> : <Play weight="fill" aria-hidden />}
                </Button>
                <Slider
                    aria-label="Position"
                    className="py-3"
                    min={0}
                    max={Math.max(1, Math.round((separation.original[0].length / separation.sampleRate) * 10))}
                    step={1}
                    value={[Math.round(position * 10)]}
                    onValueChange={([value]) => seek(value / 10)}
                />
                <span className="shrink-0 font-mono text-xs tabular-nums text-gray-600">
                    {formatMediaDuration(position)} /{' '}
                    {formatMediaDuration(separation.original[0].length / separation.sampleRate)}
                </span>
            </div>
            <Choice
                legend="Listen to"
                name="eraser-listen"
                options={[
                    ['mix', 'Your mix'],
                    ['original', 'Original'],
                ]}
                value={listen}
                onChange={setListen}
            />
            {problem && (
                <p role="alert" className="text-sm text-red-700">
                    {problem}
                </p>
            )}
        </div>
    );
}
