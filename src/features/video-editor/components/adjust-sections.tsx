'use client';

import {
    ArrowClockwise,
    ArrowCounterClockwise,
    DownloadSimple,
    FlipHorizontal,
    FlipVertical,
    Image as ImageIcon,
    SpeakerSimpleSlash,
} from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';
import type { useEditActions } from '../hooks/use-edit-actions';
import type { useFrameExport } from '../hooks/use-frame-export';
import type { useHistory } from '../hooks/use-history';
import { ASPECTS } from '../lib/crop';
import { hasChanges, initialEdit } from '../lib/plan';
import { formatTime } from '../lib/time';
import { SPEEDS, type Edit, type SourceInfo } from '../types';
import { Chip, IconButton } from './controls';

const SHEET_SIZES = [6, 9, 12, 16];

interface AdjustSectionProps {
    info: SourceInfo;
    edit: Edit;
    update: ReturnType<typeof useHistory<Edit>>['update'];
    chooseAspect: ReturnType<typeof useEditActions>['chooseAspect'];
    rotate: ReturnType<typeof useEditActions>['rotate'];
    exporting: boolean;
    volumeId: string;
}

export function AdjustSection({ info, edit, update, chooseAspect, rotate, exporting, volumeId }: AdjustSectionProps) {
    return (
        <section className="space-y-5" aria-labelledby="step-adjust">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="step-adjust" className="text-xl font-semibold text-ink">
                    Adjust
                </h2>
                <button
                    type="button"
                    onClick={() => update(() => initialEdit(info))}
                    disabled={exporting || !hasChanges(info, edit)}
                    className="link-action disabled:pointer-events-none disabled:opacity-45"
                >
                    Reset all edits
                </button>
            </div>
            <fieldset className="space-y-2">
                <legend className="mb-2 font-medium text-ink">Crop</legend>
                <div className="flex flex-wrap gap-2">
                    <Chip active={edit.crop === null} onClick={() => chooseAspect('none')}>
                        None
                    </Chip>
                    {ASPECTS.map((aspect) => (
                        <Chip
                            key={aspect.id}
                            active={edit.crop !== null && edit.aspect === aspect.id}
                            onClick={() => chooseAspect(aspect.id)}
                        >
                            {aspect.label}
                        </Chip>
                    ))}
                </div>
                {edit.crop && (
                    <p className="text-[0.9375rem] text-gray-600">
                        Drag the box on the video. With it focused, the arrow keys move it and Alt with the arrow keys
                        resizes it.{' '}
                        <span className="font-mono tabular-nums">
                            {edit.crop.width}×{edit.crop.height}
                        </span>
                    </p>
                )}
            </fieldset>

            <div className="border-t border-dashed border-gray-300 pt-5">
                <fieldset className="space-y-2">
                    <legend className="mb-2 font-medium text-ink">Rotate and flip</legend>
                    <div className="flex flex-wrap items-center gap-2">
                        <IconButton label="Rotate left" onClick={() => rotate(-90)}>
                            <ArrowCounterClockwise weight="bold" className="size-4" />
                        </IconButton>
                        <IconButton label="Rotate right" onClick={() => rotate(90)}>
                            <ArrowClockwise weight="bold" className="size-4" />
                        </IconButton>
                        <IconButton
                            label="Flip horizontally"
                            pressed={edit.flipH}
                            onClick={() => update((e) => ({ ...e, flipH: !e.flipH }))}
                        >
                            <FlipHorizontal weight="bold" className="size-4" />
                        </IconButton>
                        <IconButton
                            label="Flip vertically"
                            pressed={edit.flipV}
                            onClick={() => update((e) => ({ ...e, flipV: !e.flipV }))}
                        >
                            <FlipVertical weight="bold" className="size-4" />
                        </IconButton>
                        {edit.rotation !== 0 && (
                            <span className="font-mono text-[0.9375rem] tabular-nums text-gray-600">
                                {edit.rotation}°
                            </span>
                        )}
                    </div>
                </fieldset>
            </div>

            <div className="border-t border-dashed border-gray-300 pt-5">
                <fieldset className="space-y-2">
                    <legend className="mb-2 font-medium text-ink">Speed</legend>
                    <div className="flex flex-wrap gap-2">
                        {SPEEDS.map((speed) => (
                            <Chip
                                key={speed}
                                active={edit.speed === speed}
                                onClick={() => update((e) => ({ ...e, speed }))}
                            >
                                <span className="font-mono tabular-nums">{speed}×</span>
                            </Chip>
                        ))}
                    </div>
                    {edit.speed !== 1 && <p className="text-[0.9375rem] text-gray-600">Sound keeps its pitch.</p>}
                </fieldset>
            </div>

            <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                <div className="flex items-center justify-between gap-3">
                    <span id={volumeId} className="font-medium text-ink">
                        Volume
                    </span>
                    <span className="font-mono text-[0.9375rem] tabular-nums text-gray-600">
                        {edit.muted ? 'Muted' : `${Math.round(edit.volume * 100)}%`}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    <IconButton
                        label="Mute"
                        pressed={edit.muted}
                        disabled={!info.hasAudio}
                        onClick={() => update((e) => ({ ...e, muted: !e.muted }))}
                    >
                        <SpeakerSimpleSlash weight="bold" className="size-4" />
                    </IconButton>
                    <Slider
                        aria-labelledby={volumeId}
                        min={0}
                        max={200}
                        step={5}
                        disabled={edit.muted || !info.hasAudio}
                        value={[Math.round(edit.volume * 100)]}
                        onValueChange={([value]) => update((e) => ({ ...e, volume: value / 100 }), 'volume')}
                    />
                </div>
                {!info.hasAudio && <p className="text-[0.9375rem] text-gray-600">This video has no sound.</p>}
            </div>
        </section>
    );
}

type FramesSectionProps = ReturnType<typeof useFrameExport> & { current: number; volumeId: string };

export function FramesSection({
    current,
    volumeId,
    sheetSize,
    setSheetSize,
    frameBusy,
    saveFrame,
    saveSheet,
}: FramesSectionProps) {
    return (
        <section className="space-y-4 border-t border-dashed border-gray-300 pt-5" aria-labelledby="step-frames">
            <h2 id="step-frames" className="text-xl font-semibold text-ink">
                Frames
            </h2>
            <button
                type="button"
                className="btn-secondary w-full"
                onClick={() => void saveFrame()}
                disabled={frameBusy !== null}
            >
                <ImageIcon weight="bold" className="size-4" />
                {frameBusy === 'frame' ? 'Saving frame' : `Save frame at ${formatTime(current, 2)}`}
            </button>
            <div className="space-y-2">
                <p id={`${volumeId}-sheet`} className="font-medium text-ink">
                    Contact sheet of the cut
                </p>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby={`${volumeId}-sheet`}>
                    {SHEET_SIZES.map((size) => (
                        <Chip
                            key={size}
                            active={sheetSize === size}
                            onClick={() => setSheetSize(size)}
                            label={`${size} frames`}
                        >
                            <span className="font-mono tabular-nums">{size}</span>
                        </Chip>
                    ))}
                </div>
                <button
                    type="button"
                    className="btn-secondary w-full"
                    onClick={() => void saveSheet()}
                    disabled={frameBusy !== null}
                >
                    <DownloadSimple weight="bold" className="size-4" />
                    {frameBusy === 'sheet' ? 'Drawing sheet' : `Save sheet of ${sheetSize} frames`}
                </button>
            </div>
            <p className="text-[0.9375rem] text-gray-600">PNG files, with your crop, rotation and flips applied.</p>
        </section>
    );
}
