import React from 'react';
import { Lock, LockOpen, Copy, Hash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Color } from '../types';
import {
    contrastRatio,
    formatRatio,
    getContrastColor,
    hexToRgb,
    normalizeHex,
} from '@/features/color-picker/lib/color-utils';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface PaletteStripProps {
    color: Color;
    onToggleLock: (id: string) => void;
    onChange: (id: string, newHex: string) => void;
}

export const PaletteStrip: React.FC<PaletteStripProps> = ({ color, onToggleLock, onChange }) => {
    // Non-null only while the HEX field is being edited.
    const [draft, setDraft] = React.useState<string | null>(null);

    // Determine text colors based on contrast
    const isWhite = getContrastColor(color.hex) === 'white';

    // Calculate contrast ratios
    const contrasts = [
        { name: 'white', ratio: contrastRatio(color.hex, '#FFFFFF'), dot: 'bg-surface border-black/10' },
        { name: 'black', ratio: contrastRatio(color.hex, '#000000'), dot: 'bg-black border-white/10' },
    ];

    // Explicitly define text/hover colors for better visibility
    const textColor = isWhite ? 'text-white' : 'text-ink';
    const bgHover = isWhite ? 'hover:bg-white/10' : 'hover:bg-black/5';

    const copy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(`${text} copied`);
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    };

    const handleCopyRGB = () => {
        const { r, g, b } = hexToRgb(color.hex);
        void copy(`rgb(${r}, ${g}, ${b})`);
    };

    const handleHexChange = (value: string) => {
        const next = value.replace('#', '').toUpperCase();
        if (!/^[0-9A-F]{0,6}$/.test(next)) return;
        setDraft(next);
        if (next.length === 6) onChange(color.id, `#${next}`);
    };

    // Short (3 digit) codes apply on blur or Enter, otherwise they would cut off a 6 digit entry.
    const commitDraft = () => {
        const hex = draft === null ? null : normalizeHex(draft);
        if (hex && hex !== color.hex) onChange(color.id, hex);
        setDraft(null);
    };

    return (
        <div
            className="theme-fixed group relative min-w-0 flex-1 flex flex-col items-center justify-center min-h-30 md:min-h-0 transition duration-500 ease-in-out hover:flex-2"
            style={{ backgroundColor: color.hex }}
        >
            {/* Overlay for visual depth */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity bg-surface pointer-events-none" />

            {/* Main Controls */}
            <div
                className={cn(
                    'flex flex-col items-center gap-6 transition-colors duration-300 transform',
                    'opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100',
                    textColor,
                )}
            >
                {/* Top Action Bar */}
                <div className="flex items-center gap-2">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn('rounded-full h-11 w-11 transition', bgHover, textColor)}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleLock(color.id);
                                    }}
                                    aria-label={`Lock ${color.hex}`}
                                    aria-pressed={color.locked}
                                >
                                    {color.locked ? (
                                        <Lock className="w-5 h-5" weight="bold" />
                                    ) : (
                                        <LockOpen
                                            className="w-5 h-5 opacity-40 group-hover:opacity-100"
                                            weight="bold"
                                        />
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{color.locked ? 'Unlock' : 'Lock color'}</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn('rounded-full h-11 w-11', bgHover, textColor)}
                                    onClick={handleCopyRGB}
                                    title="Copy RGB"
                                    aria-label={`Copy RGB of ${color.hex}`}
                                >
                                    <Hash weight="bold" className="w-5 h-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Copy RGB</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn('rounded-full h-11 w-11', bgHover, textColor)}
                                    onClick={() => void copy(color.hex)}
                                    title="Copy HEX"
                                    aria-label={`Copy ${color.hex}`}
                                >
                                    <Copy className="w-5 h-5" weight="bold" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Copy HEX</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>

                {/* Hex Code Area & Input */}
                <div className="flex flex-col items-center gap-1 group/hex relative">
                    <div className="flex items-center gap-1.5 relative px-2 py-1 rounded-lg bg-black/5 border border-black/5">
                        <span className="text-xl md:text-2xl font-semibold opacity-30 pointer-events-none pr-1">#</span>
                        <input
                            type="text"
                            value={draft ?? color.hex.replace('#', '')}
                            maxLength={7}
                            onChange={(e) => handleHexChange(e.target.value)}
                            onBlur={commitDraft}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') commitDraft();
                            }}
                            aria-label={`HEX value of ${color.hex}`}
                            spellCheck={false}
                            className="text-2xl font-semibold uppercase tracking-tighter font-mono bg-transparent border-none focus:outline-none focus-visible:ring-2 focus-visible:ring-current rounded w-[6ch] text-center"
                        />
                        <label className="cursor-pointer ml-1 p-1 hover:bg-black/10 rounded-full transition-colors relative flex items-center justify-center w-6 h-6 border border-black/10 focus-within:ring-2 focus-within:ring-current">
                            <input
                                type="color"
                                value={color.hex}
                                onChange={(e) => onChange(color.id, e.target.value.toUpperCase())}
                                aria-label={`Pick a replacement for ${color.hex}`}
                                className="absolute inset-0 opacity-0 cursor-pointer w-0 h-0"
                            />
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: color.hex }} />
                        </label>
                    </div>
                    <div
                        className={cn(
                            'h-1 w-0 group-hover/hex:w-full transition duration-300 rounded-full',
                            isWhite ? 'bg-surface' : 'bg-black',
                        )}
                    />
                </div>

                {/* Accessibility Indicators (WCAG Contrast) */}
                <div className="flex flex-col items-center gap-2 px-4 py-2 rounded-2xl bg-black/5 group/acc">
                    <span className={cn('text-xs font-semibold mb-1 opacity-80', textColor)}>Text readability</span>
                    <div className={cn('flex items-center gap-4 text-xs font-semibold', textColor)}>
                        {contrasts.map(({ name, ratio, dot }) => (
                            <div
                                key={name}
                                className="flex flex-col items-center gap-0.5"
                                title={`Contrast ratio with ${name} text`}
                            >
                                <div className="flex items-center gap-1">
                                    <div className={cn('w-2 h-2 rounded-full border', dot)} />
                                    <span className="sr-only">{name} text</span>
                                    <span>{formatRatio(ratio)}:1</span>
                                </div>
                                <span
                                    className={cn(
                                        'text-xs px-1 rounded bg-surface',
                                        ratio >= 4.5 ? 'text-success-700' : 'text-red-700',
                                    )}
                                >
                                    {ratio >= 4.5 ? 'Pass' : 'Fail'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Secondary Labels (Visible when not hovering) */}
            <div
                className={cn(
                    'absolute bottom-8 left-0 right-0 hidden md:flex flex-col items-center pointer-events-none transition-opacity duration-300 md:group-hover:opacity-0 md:group-focus-within:opacity-0',
                    textColor,
                )}
            >
                {color.locked && <Lock className="w-4 h-4 mb-2 opacity-60" weight="bold" />}
                <span className="text-sm font-semibold">{color.hex}</span>
            </div>
        </div>
    );
};
