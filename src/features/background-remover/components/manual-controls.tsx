'use client';

import { Eraser, PaintBrush, Cursor, MagicWand } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface ManualControlsProps {
    mode: 'erase' | 'restore';
    onModeChange: (mode: 'erase' | 'restore') => void;
    tool: 'brush' | 'smart';
    onToolChange: (tool: 'brush' | 'smart') => void;
    brushSize: number[];
    onBrushSizeChange: (value: number[]) => void;
    tolerance: number[];
    onToleranceChange: (value: number[]) => void;
    connected: boolean;
    onConnectedChange: (value: boolean) => void;
    hasSelection: boolean;
    onRefreshSelection: (range: number, touching: boolean) => void;
    onApplySelection: () => void;
    onClearSelection: () => void;
}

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
    onRefreshSelection,
    onApplySelection,
    onClearSelection,
}: ManualControlsProps) {
    return (
        <>
            <div className="flex bg-white/10 rounded-lg p-1">
                <Button
                    size="sm"
                    variant="ghost"
                    className={cn(
                        'h-9 px-4 gap-2 hover:bg-white/20 hover:text-white',
                        mode === 'erase' ? 'bg-white/20 text-white shadow-sm' : 'text-white/70',
                    )}
                    onClick={() => onModeChange('erase')}
                >
                    <Eraser weight="duotone" className="w-4 h-4" />
                    Erase
                </Button>
                <Button
                    size="sm"
                    variant="ghost"
                    className={cn(
                        'h-9 px-4 gap-2 hover:bg-white/20 hover:text-white',
                        mode === 'restore' ? 'bg-white/20 text-white shadow-sm' : 'text-white/70',
                    )}
                    onClick={() => onModeChange('restore')}
                >
                    <PaintBrush weight="duotone" className="w-4 h-4" />
                    Restore
                </Button>
            </div>
            <div className="flex bg-white/10 rounded-lg p-1">
                <Button
                    size="sm"
                    variant="ghost"
                    className={cn(
                        'h-9 px-4 gap-2 hover:bg-white/20 hover:text-white',
                        tool === 'brush' ? 'bg-white/20 text-white shadow-sm' : 'text-white/70',
                    )}
                    onClick={() => {
                        onToolChange('brush');
                        onClearSelection();
                    }}
                >
                    <Cursor weight="duotone" className="w-4 h-4" />
                    Brush
                </Button>
                <Button
                    size="sm"
                    variant="ghost"
                    className={cn(
                        'h-9 px-4 gap-2 hover:bg-white/20 hover:text-white',
                        tool === 'smart' ? 'bg-white/20 text-white shadow-sm' : 'text-white/70',
                    )}
                    onClick={() => onToolChange('smart')}
                    title="Click a spot to select everything of a similar colour"
                >
                    <MagicWand weight="duotone" className="w-4 h-4" />
                    Smart select
                </Button>
            </div>
            <div className="h-8 w-px bg-white/20" />
            {tool === 'brush' ? (
                <div className="flex items-center gap-4 w-64">
                    <Cursor weight="duotone" className="w-4 h-4 text-white/80" />
                    <Slider
                        value={brushSize}
                        onValueChange={onBrushSizeChange}
                        min={10}
                        max={300}
                        step={10}
                        className="flex-1"
                    />
                    <div className="w-8 text-right text-xs text-white/90 font-mono">{brushSize[0]}px</div>
                </div>
            ) : (
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3 w-64">
                        <span className="text-xs text-white/80">Range</span>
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
                        <div className="w-8 text-right text-xs text-white/90 font-mono">{tolerance[0]}</div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-white/80">
                        <Switch
                            checked={connected}
                            onCheckedChange={(value) => {
                                onConnectedChange(value);
                                onRefreshSelection(tolerance[0], value);
                            }}
                        />
                        Touching area only
                    </label>
                    <Button
                        size="sm"
                        className="h-9 gap-2 bg-primary hover:bg-solid-hover text-white border-0"
                        onClick={onApplySelection}
                        disabled={!hasSelection}
                    >
                        {mode === 'erase' ? 'Erase selection' : 'Restore selection'}
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-9 text-white/80 hover:bg-white/20 hover:text-white"
                        onClick={onClearSelection}
                        disabled={!hasSelection}
                    >
                        Clear
                    </Button>
                    {!hasSelection && <span className="text-xs text-white/60">Click the image to select an area</span>}
                </div>
            )}
        </>
    );
}
