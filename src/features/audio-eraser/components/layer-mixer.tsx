'use client';

import { useId } from 'react';
import { SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { MAX_PERCENT } from '../constants';
import type { Layer, LayerGroup, LayerId } from '../types';

export interface Level {
    percent: number;
    muted: boolean;
}

export type Levels = Record<LayerId, Level>;

export const FULL: Level = { percent: 100, muted: false };

export const initialLevels = (): Levels => ({
    voice: FULL,
    noise: FULL,
    music: FULL,
    drums: FULL,
    bass: FULL,
    other: FULL,
});

function LayerRow({ layer, level, onChange }: { layer: Layer; level: Level; onChange: (level: Level) => void }) {
    const labelId = useId();
    const shown = level.muted ? 0 : level.percent;
    return (
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[11rem_1fr_auto_auto]">
            <div className="min-w-0">
                <p id={labelId} className="text-sm font-medium text-ink">
                    {layer.label}
                </p>
                <p className="text-xs text-gray-600">{layer.hint}</p>
            </div>
            <Slider
                aria-labelledby={labelId}
                className={cn('order-last col-span-2 py-3 sm:order-none sm:col-span-1', level.muted && 'opacity-50')}
                min={0}
                max={MAX_PERCENT}
                step={5}
                value={[shown]}
                onValueChange={([percent]) => onChange({ percent, muted: false })}
            />
            <span className="w-12 text-right font-mono text-sm tabular-nums text-ink">{shown}%</span>
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                aria-pressed={level.muted}
                aria-label={`Mute ${layer.label}`}
                onClick={() => onChange({ ...level, muted: !level.muted })}
            >
                {level.muted ? <SpeakerSlash weight="bold" aria-hidden /> : <SpeakerHigh weight="bold" aria-hidden />}
            </Button>
        </div>
    );
}

interface LayerMixerProps {
    layers: Layer[];
    levels: Levels;
    onChange: (id: LayerId, level: Level) => void;
    onPreset: (levels: Levels) => void;
}

const PRESETS: { label: string; keep: LayerGroup[] }[] = [
    { label: 'Original mix', keep: ['voice', 'noise', 'music'] },
    { label: 'Voice only', keep: ['voice'] },
    { label: 'No music', keep: ['voice', 'noise'] },
    { label: 'No background noise', keep: ['voice', 'music'] },
];

export function LayerMixer({ layers, levels, onChange, onPreset }: LayerMixerProps) {
    const preset = (keep: LayerGroup[]): Levels => {
        const next = initialLevels();
        for (const item of layers) next[item.id] = keep.includes(item.group) ? FULL : { percent: 100, muted: true };
        return next;
    };
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick settings">
                {PRESETS.map(({ label, keep }) => (
                    <Button
                        key={label}
                        type="button"
                        variant="outline"
                        className="h-11"
                        onClick={() => onPreset(preset(keep))}
                    >
                        {label}
                    </Button>
                ))}
            </div>
            <div className="space-y-5">
                {layers.map((layer) => (
                    <LayerRow
                        key={layer.id}
                        layer={layer}
                        level={levels[layer.id]}
                        onChange={(next) => onChange(layer.id, next)}
                    />
                ))}
            </div>
        </div>
    );
}
