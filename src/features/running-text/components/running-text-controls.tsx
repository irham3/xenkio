'use client';

import { useState, useEffect, useId, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { SliderRow } from '@/features/box-shadow/components/css-sheet';
import type { RunningTextConfig } from '../types';
import { FONT_FAMILY_IDS, STROBE_INTERVAL, SWAP_INTERVAL } from '../lib/config';
import { hasFlashing } from '../lib/motion';

const BACKGROUND_MODES = [
    { value: 'solid', label: 'Solid' },
    { value: 'split', label: 'Split (2 halves)' },
] as const;

const STROBE_MODES = [
    { value: 'off', label: 'Off' },
    { value: 'custom', label: 'On' },
] as const;

const BLINK_MODES = [
    { value: 'off', label: 'Off' },
    { value: 'slow', label: 'Slow' },
    { value: 'medium', label: 'Medium' },
    { value: 'fast', label: 'Fast' },
] as const;

const DIRECTIONS = [
    { value: 'left', label: 'Leftwards' },
    { value: 'right', label: 'Rightwards' },
] as const;

const ALIGNMENTS = [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' },
] as const;

const FONT_LABELS = {
    sans: 'Sans-serif (Arial)',
    mono: 'Monospace (Courier)',
    serif: 'Serif (Georgia)',
    impact: 'Display (Impact)',
} as const;

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
            <input
                type="color"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="size-11 shrink-0 cursor-pointer border border-gray-300 bg-surface p-1"
            />
            {label}
            <span className="font-mono text-[0.9375rem] text-gray-600">{value}</span>
        </label>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
            <Switch checked={checked} onCheckedChange={onChange} />
            {label}
        </label>
    );
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="space-y-2">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {children}
        </div>
    );
}

const STROBE_PRESETS = [
    { label: 'Ambulance', strobeColor1: '#ff0000', strobeColor2: '#ffffff', strobeSpeed: 200 },
    { label: 'Police', strobeColor1: '#ff0000', strobeColor2: '#0055ff', strobeSpeed: 200 },
    { label: 'Warning', strobeColor1: '#ff9900', strobeColor2: '#ffff00', strobeSpeed: 350 },
];

interface RunningTextControlsProps {
    config: RunningTextConfig;
    updateConfig: (updates: Partial<RunningTextConfig>) => void;
    onReset: () => void;
    getShareUrl: () => string;
}

export function RunningTextControls({ config, updateConfig, onReset, getShareUrl }: RunningTextControlsProps) {
    // Force re-render for countdown
    const [now, setNow] = useState(() => Date.now());
    const [copied, setCopied] = useState(false);
    const choiceName = useId();

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(getShareUrl());
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Could not copy the link. Check clipboard permission.');
        }
    };

    useEffect(() => {
        if (!config.isSynced || !config.syncStartTime) return;

        const interval = setInterval(() => {
            setNow(Date.now());
        }, 100);

        return () => clearInterval(interval);
    }, [config.isSynced, config.syncStartTime]);

    return (
        <div className="grid gap-x-10 gap-y-6 min-[54rem]:grid-cols-2">
            <div className="space-y-6">
                <Heading title="Message">
                    <textarea
                        aria-label="Text"
                        value={config.text}
                        onChange={(e) => updateConfig({ text: e.target.value })}
                        placeholder="Type your message"
                        className="field min-h-24 resize-y"
                    />
                    <label className="block space-y-1">
                        <span className="text-ink">Separator between repetitions</span>
                        <input
                            value={config.separator}
                            onChange={(e) => updateConfig({ separator: e.target.value })}
                            placeholder="e.g.   •  "
                            className="field font-mono"
                        />
                    </label>
                    <Choices
                        legend="Text alignment"
                        showLegend
                        name={`${choiceName}-align`}
                        value={config.textAlign}
                        options={ALIGNMENTS}
                        onChange={(textAlign) => updateConfig({ textAlign })}
                    />
                </Heading>

                <Heading title="Movement">
                    <Choices
                        legend="Scroll direction"
                        showLegend
                        name={`${choiceName}-direction`}
                        value={config.direction}
                        options={DIRECTIONS}
                        onChange={(direction) => updateConfig({ direction })}
                    />
                    <SliderRow
                        label="Speed"
                        aria-label="Speed"
                        shown={config.speed === 0 ? 'stopped' : `${config.speed}/10`}
                        value={config.speed}
                        min={0}
                        max={10}
                        step={1}
                        onChange={(speed) => updateConfig({ speed })}
                    />
                </Heading>

                <Heading title="Lettering">
                    <SliderRow
                        label="Font size"
                        aria-label="Font size"
                        shown={`${config.fontSize}px`}
                        value={config.fontSize}
                        min={16}
                        max={200}
                        step={2}
                        onChange={(fontSize) => updateConfig({ fontSize })}
                    />
                    <label className="block space-y-1">
                        <span className="text-ink">Font family</span>
                        <select
                            value={config.fontFamily}
                            onChange={(e) => {
                                const fontFamily = FONT_FAMILY_IDS.find((id) => id === e.target.value);
                                if (fontFamily) updateConfig({ fontFamily });
                            }}
                            className="field cursor-pointer"
                        >
                            {FONT_FAMILY_IDS.map((id) => (
                                <option key={id} value={id}>
                                    {FONT_LABELS[id]}
                                </option>
                            ))}
                        </select>
                    </label>
                    <Toggle
                        label="Bold text"
                        checked={config.fontWeight === 'bold'}
                        onChange={(bold) => updateConfig({ fontWeight: bold ? 'bold' : 'normal' })}
                    />
                </Heading>
            </div>

            <div className="space-y-6">
                <Heading title="Colours">
                    <Choices
                        legend="Background mode"
                        showLegend
                        name={`${choiceName}-background`}
                        value={config.backgroundMode}
                        options={BACKGROUND_MODES}
                        onChange={(backgroundMode) => updateConfig({ backgroundMode })}
                    />
                    <div className="flex flex-wrap gap-x-6">
                        <ColorInput
                            label="Text color"
                            value={config.textColor}
                            onChange={(textColor) => updateConfig({ textColor })}
                        />
                        {config.backgroundMode === 'solid' ? (
                            <ColorInput
                                label="Background"
                                value={config.backgroundColor}
                                onChange={(backgroundColor) => updateConfig({ backgroundColor })}
                            />
                        ) : (
                            <>
                                <ColorInput
                                    label="Left color"
                                    value={config.splitColorLeft}
                                    onChange={(splitColorLeft) => updateConfig({ splitColorLeft })}
                                />
                                <ColorInput
                                    label="Right color"
                                    value={config.splitColorRight}
                                    onChange={(splitColorRight) => updateConfig({ splitColorRight })}
                                />
                            </>
                        )}
                    </div>
                    {config.backgroundMode === 'split' && (
                        <>
                            <Toggle
                                label="Swap halves in turn"
                                checked={config.splitSwap}
                                onChange={(splitSwap) => updateConfig({ splitSwap })}
                            />
                            {config.splitSwap && (
                                <SliderRow
                                    label="Swap speed"
                                    aria-label="Swap speed"
                                    shown={`${config.splitSwapSpeed} ms`}
                                    value={config.splitSwapSpeed}
                                    min={SWAP_INTERVAL.min}
                                    max={SWAP_INTERVAL.max}
                                    step={25}
                                    onChange={(splitSwapSpeed) => updateConfig({ splitSwapSpeed })}
                                />
                            )}
                        </>
                    )}
                </Heading>

                <Heading title="Flashing">
                    <Choices
                        legend="Blink effect"
                        showLegend
                        name={`${choiceName}-blink`}
                        value={config.blinkMode}
                        options={BLINK_MODES}
                        onChange={(blinkMode) => updateConfig({ blinkMode })}
                    />
                    {config.backgroundMode === 'solid' && (
                        <>
                            <Choices
                                legend="Strobe"
                                showLegend
                                name={`${choiceName}-strobe`}
                                value={config.strobeMode}
                                options={STROBE_MODES}
                                onChange={(strobeMode) => updateConfig({ strobeMode })}
                            />
                            <div className="flex flex-wrap items-center gap-x-4">
                                {STROBE_PRESETS.map(({ label, ...preset }) => (
                                    <button
                                        type="button"
                                        key={label}
                                        onClick={() => updateConfig({ strobeMode: 'custom', ...preset })}
                                        className="link-action"
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {config.strobeMode === 'custom' && (
                                <>
                                    <div className="flex flex-wrap gap-x-6">
                                        <ColorInput
                                            label="Color A"
                                            value={config.strobeColor1}
                                            onChange={(strobeColor1) => updateConfig({ strobeColor1 })}
                                        />
                                        <ColorInput
                                            label="Color B"
                                            value={config.strobeColor2}
                                            onChange={(strobeColor2) => updateConfig({ strobeColor2 })}
                                        />
                                    </div>
                                    <SliderRow
                                        label="Color change every"
                                        aria-label="Strobe interval"
                                        shown={`${config.strobeSpeed} ms`}
                                        value={config.strobeSpeed}
                                        min={STROBE_INTERVAL.min}
                                        max={STROBE_INTERVAL.max}
                                        step={25}
                                        onChange={(strobeSpeed) => updateConfig({ strobeSpeed })}
                                    />
                                </>
                            )}
                        </>
                    )}
                    {hasFlashing(config) && (
                        <ErrorSlip>
                            Flashing light can trigger seizures in people with photosensitive epilepsy. Flashes stay
                            under three per second. Use with care in public
                        </ErrorSlip>
                    )}
                </Heading>

                <Heading title="More than one screen">
                    <Toggle
                        label="Multi-device sync"
                        checked={config.isSynced}
                        onChange={(isSynced) => updateConfig({ isSynced })}
                    />
                    {config.isSynced && (
                        <>
                            <p className="text-gray-600">
                                Open the share link on each device; screen widths must match and clocks must be accurate
                            </p>
                            <div className="flex flex-wrap items-center gap-x-4">
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => {
                                        // Set start time to next 10-second mark + 2 seconds buffer
                                        const time = Date.now();
                                        setNow(time);
                                        updateConfig({ syncStartTime: Math.ceil(time / 10000) * 10000 + 10000 });
                                    }}
                                >
                                    Start at next :10s
                                </button>
                                <button
                                    type="button"
                                    className="link-action"
                                    onClick={() => updateConfig({ syncStartTime: null })}
                                >
                                    Clear start time
                                </button>
                            </div>
                            {config.syncStartTime !== null && config.syncStartTime > 0 && (
                                <p className="font-semibold text-ink tabular-nums">
                                    {config.syncStartTime > now
                                        ? `Starting in ${((config.syncStartTime - now) / 1000).toFixed(1)} s`
                                        : 'Sync active'}
                                </p>
                            )}
                            <SliderRow
                                label="Position delay"
                                aria-label="Position delay"
                                shown={`${config.syncOffset} ms`}
                                value={config.syncOffset}
                                min={0}
                                max={10000}
                                step={100}
                                onChange={(syncOffset) => updateConfig({ syncOffset })}
                            />
                            <p className="text-gray-600">Delay extra screens so the text flows from one to the next</p>
                        </>
                    )}
                </Heading>

                <div className="flex flex-wrap items-center gap-x-4">
                    <button type="button" className="btn-primary" onClick={handleCopyLink}>
                        {copied ? 'Copied' : 'Copy share link'}
                    </button>
                    <button type="button" className="link-action" onClick={onReset}>
                        Reset settings
                    </button>
                </div>
            </div>
        </div>
    );
}
