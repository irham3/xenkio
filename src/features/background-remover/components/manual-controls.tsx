'use client';

import type { Icon } from '@phosphor-icons/react';
import { ArrowUUpLeft, CursorClick, Eraser, Eyedropper, PaintBrush } from '@phosphor-icons/react/dist/ssr';
import { DownloadRowList } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { EditTool } from '../hooks/use-background-editor';
import { OBJECT_MODEL_DOWNLOAD, type useObjectSelect } from '../hooks/use-object-select';

interface ManualControlsProps {
    mode: 'erase' | 'restore';
    onModeChange: (mode: 'erase' | 'restore') => void;
    tool: EditTool;
    onToolChange: (tool: EditTool) => void;
    brushSize: number[];
    onBrushSizeChange: (value: number[]) => void;
    tolerance: number[];
    onToleranceChange: (value: number[]) => void;
    connected: boolean;
    onConnectedChange: (value: boolean) => void;
    hasSelection: boolean;
    objectSelect: Pick<ReturnType<typeof useObjectSelect>, 'saved' | 'status' | 'error'>;
    leaveOut: boolean;
    onLeaveOutChange: (value: boolean) => void;
    onRefreshSelection: (range: number, touching: boolean) => void;
    onApplySelection: () => void;
    onClearSelection: () => void;
}

interface SegmentsProps<T extends string> {
    label: string;
    value: T;
    options: { value: T; label: string; icon: Icon }[];
    onChange: (value: T) => void;
}

function Segments<T extends string>({ label, value, options, onChange }: SegmentsProps<T>) {
    return (
        <div role="group" aria-label={label} className="flex rounded-lg bg-white/10 p-1">
            {options.map(({ value: option, label: name, icon: OptionIcon }) => (
                <Button
                    key={option}
                    size="sm"
                    variant="ghost"
                    aria-pressed={option === value}
                    className={cn(
                        'h-9 gap-2 px-3 hover:bg-white/20 hover:text-white sm:px-4',
                        option === value ? 'bg-white/20 text-white shadow-soft' : 'text-white/70',
                    )}
                    onClick={() => onChange(option)}
                >
                    <OptionIcon weight="bold" className="size-4" />
                    {name}
                </Button>
            ))}
        </div>
    );
}

const OBJECT_STATUS = {
    idle: 'Starting the selection model…',
    looking: 'Looking at the photo…',
    ready: 'Click an object to select it. More clicks add to it',
    finding: 'Finding the object…',
} as const;

export function ManualControls({
    mode,
    onModeChange,
    tool,
    onToolChange,
    brushSize,
    onBrushSizeChange,
    tolerance,
    onToleranceChange,
    connected,
    onConnectedChange,
    hasSelection,
    objectSelect,
    leaveOut,
    onLeaveOutChange,
    onRefreshSelection,
    onApplySelection,
    onClearSelection,
}: ManualControlsProps) {
    return (
        <>
            <Segments
                label="What the tool does"
                value={mode}
                options={[
                    { value: 'erase', label: 'Erase', icon: Eraser },
                    { value: 'restore', label: 'Restore', icon: ArrowUUpLeft },
                ]}
                onChange={onModeChange}
            />
            <Segments
                label="How to select"
                value={tool}
                options={[
                    { value: 'brush', label: 'Brush', icon: PaintBrush },
                    { value: 'object', label: 'Object', icon: CursorClick },
                    { value: 'colour', label: 'Similar colour', icon: Eyedropper },
                ]}
                onChange={(next) => {
                    onToolChange(next);
                    onClearSelection();
                }}
            />
            <div className="h-8 w-px bg-white/20" />
            {tool === 'brush' ? (
                <div className="flex items-center gap-4 w-64">
                    <PaintBrush weight="bold" className="w-4 h-4 text-white/80" />
                    <Slider
                        value={brushSize}
                        onValueChange={onBrushSizeChange}
                        min={2}
                        max={300}
                        step={2}
                        className="flex-1"
                    />
                    <div className="w-8 text-right text-sm text-white/90 font-mono">{brushSize[0]}px</div>
                </div>
            ) : tool === 'object' && !objectSelect.saved ? (
                <div className="w-80 max-w-full rounded-lg bg-white px-4 py-3">
                    <DownloadRowList ids={[OBJECT_MODEL_DOWNLOAD]} compact />
                </div>
            ) : (
                <div className="flex flex-wrap items-center gap-4">
                    {tool === 'object' ? (
                        <label className="flex items-center gap-2 text-sm text-white/80">
                            <Switch checked={leaveOut} onCheckedChange={onLeaveOutChange} />
                            Clicks leave a part out
                        </label>
                    ) : (
                        <>
                            <div className="flex items-center gap-3 w-64">
                                <span className="text-sm text-white/80">Range</span>
                                <Slider
                                    value={tolerance}
                                    onValueChange={(value) => {
                                        onToleranceChange(value);
                                        onRefreshSelection(value[0], connected);
                                    }}
                                    min={1}
                                    max={80}
                                    step={1}
                                    className="flex-1"
                                />
                                <div className="w-8 text-right text-sm text-white/90 font-mono">{tolerance[0]}</div>
                            </div>
                            <label className="flex items-center gap-2 text-sm text-white/80">
                                <Switch
                                    checked={connected}
                                    onCheckedChange={(value) => {
                                        onConnectedChange(value);
                                        onRefreshSelection(tolerance[0], value);
                                    }}
                                />
                                Touching area only
                            </label>
                        </>
                    )}
                    <Button size="sm" className="h-9 gap-2" onClick={onApplySelection} disabled={!hasSelection}>
                        {mode === 'erase' ? 'Erase selection' : 'Restore selection'}
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-9 text-white/80 hover:bg-white/20 hover:text-white"
                        onClick={onClearSelection}
                        disabled={!hasSelection}
                    >
                        Clear selection
                    </Button>
                    {(tool === 'object'
                        ? objectSelect.error || objectSelect.status !== 'ready' || !hasSelection
                        : !hasSelection) && (
                        <span role="status" className="text-sm text-white/80">
                            {tool === 'object'
                                ? objectSelect.error || OBJECT_STATUS[objectSelect.status]
                                : 'Click a colour in the photo. More clicks add to it'}
                        </span>
                    )}
                </div>
            )}
        </>
    );
}
