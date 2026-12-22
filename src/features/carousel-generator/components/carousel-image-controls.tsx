'use client';

import { CarouselImage } from '../types';
import type { LayerDirection } from '../hooks/use-carousel-generator';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
    Trash,
    ArrowClockwise,
    ArrowUp,
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    Cards,
    ArrowsClockwise,
} from '@phosphor-icons/react/dist/ssr';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Slider } from '@/components/ui/slider';

interface CarouselImageControlsProps {
    image: CarouselImage;
    onChange: (updates: Partial<CarouselImage>) => void;
    onDelete: () => void;
    onLayerChange: (direction: LayerDirection) => void;
}

export function CarouselImageControls({ image, onChange, onDelete, onLayerChange }: CarouselImageControlsProps) {
    return (
        <div className="space-y-5 p-4">
            <div className="flex items-center justify-between pb-3 border-b border-dashed border-gray-300">
                <div>
                    <h2 className="text-lg font-semibold text-ink">Image properties</h2>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete image"
                    className="h-11 w-11 text-error-600 hover:text-error-600 hover:bg-error-50"
                    onClick={onDelete}
                >
                    <Trash weight="bold" size={16} />
                </Button>
            </div>

            {/* Layer Controls */}
            <div className="space-y-3">
                <Label className="text-base font-medium text-ink">Arrangement</Label>
                <div className="flex items-center justify-between">
                    <span className="text-gray-700">Layer order</span>
                    <div className="flex items-center gap-1">
                        <TooltipProvider delayDuration={0}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-11 w-11 hover:text-brand"
                                        aria-label="Send to back"
                                        onClick={() => onLayerChange('back')}
                                    >
                                        <Cards weight="bold" size={16} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>Send to back</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-11 w-11 hover:text-brand"
                                        aria-label="Bring to front"
                                        onClick={() => onLayerChange('front')}
                                    >
                                        <Cards weight="bold" size={16} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>Bring to front</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                </div>
            </div>

            {/* Scale */}
            <div className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                <div className="flex items-center justify-between">
                    <Label id="image-scale-input-label" className="text-base font-medium text-ink">
                        Size and scale
                    </Label>
                    <div className="flex items-center gap-2">
                        <span className="text-ink tabular-nums">{Math.round(image.scale * 100)}%</span>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-11 text-gray-600"
                                        aria-label="Reset scale"
                                        onClick={() => onChange({ scale: 1 })}
                                    >
                                        <ArrowsClockwise weight="bold" size={16} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>Reset scale</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                </div>
                <Slider
                    aria-labelledby="image-scale-input-label"
                    min={0.1}
                    max={3}
                    step={0.05}
                    value={[image.scale]}
                    onValueChange={([v]) => onChange({ scale: v })}
                />
            </div>

            {/* Rotation */}
            <div className="space-y-4">
                <div className="flex justify-between">
                    <Label id="image-rotation-input-label" className="text-base font-medium text-ink">
                        Rotation
                    </Label>
                    <span className="text-ink tabular-nums">{Math.round(image.rotation)}°</span>
                </div>
                <div className="flex items-center gap-3">
                    <Slider
                        aria-labelledby="image-rotation-input-label"
                        min={-180}
                        max={180}
                        step={1}
                        value={[image.rotation]}
                        onValueChange={([v]) => onChange({ rotation: v })}
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-11 shrink-0 text-gray-600"
                        aria-label="Reset rotation"
                        onClick={() => onChange({ rotation: 0 })}
                    >
                        <ArrowClockwise weight="bold" size={14} />
                    </Button>
                </div>
            </div>

            {/* Nudge Controls */}
            <div className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                <Label className="text-base font-medium text-ink">Precision move</Label>
                <div className="mx-auto grid w-fit grid-cols-3 gap-1.5">
                    <div />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 border border-gray-200 bg-surface"
                        aria-label="Move up"
                        onClick={() => onChange({ y: image.y - 1 })}
                    >
                        <ArrowUp weight="bold" size={14} />
                    </Button>
                    <div />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 border border-gray-200 bg-surface"
                        aria-label="Move left"
                        onClick={() => onChange({ x: image.x - 1 })}
                    >
                        <ArrowLeft weight="bold" size={14} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 border border-gray-200 bg-surface"
                        aria-label="Move down"
                        onClick={() => onChange({ y: image.y + 1 })}
                    >
                        <ArrowDown weight="bold" size={14} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 border border-gray-200 bg-surface"
                        aria-label="Move right"
                        onClick={() => onChange({ x: image.x + 1 })}
                    >
                        <ArrowRight weight="bold" size={14} />
                    </Button>
                </div>
            </div>
        </div>
    );
}
