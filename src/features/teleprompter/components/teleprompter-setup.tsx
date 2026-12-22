'use client';

import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Choices, Leaf, Spread } from '@/components/tools/spread';
import { TeleprompterConfig } from '../types';
import { FONT_FAMILIES, estimateSpeakingTime } from '../lib/teleprompter-utils';
import { FONT_SIZE, SCROLL_SPEED } from '../lib/storage';

interface TeleprompterSetupProps {
    config: TeleprompterConfig;
    updateConfig: (partial: Partial<TeleprompterConfig>) => void;
    onStartTeleprompter: () => void;
    onStartReading: () => void;
}

const FONT_WEIGHT_OPTIONS = [
    { value: 'normal', label: 'Normal' },
    { value: 'bold', label: 'Bold' },
] as const;

const FONT_FAMILY_OPTIONS = [
    { value: 'sans', label: 'Sans-serif' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Monospace' },
] as const;

const SEGMENT_OPTIONS = [
    { value: 'smart', label: 'Smart mode', desc: 'Split by sentence and length' },
    { value: 'paragraph', label: 'By paragraph', desc: 'Split at empty lines' },
    { value: 'sentence', label: 'By sentence', desc: 'Split at . ! ?' },
    { value: 'line', label: 'By line', desc: 'Split at each newline' },
] as const;

const COLOR_PRESETS = [
    { name: 'Classic', textColor: '#ffffff', backgroundColor: '#000000' },
    { name: 'White', textColor: '#1a1a1a', backgroundColor: '#ffffff' },
    { name: 'Matrix green', textColor: '#00ff41', backgroundColor: '#0d0d0d' },
    { name: 'Yellow', textColor: '#fbbf24', backgroundColor: '#1c1917' },
    { name: 'Midnight blue', textColor: '#e0f2fe', backgroundColor: '#0c1a2e' },
    { name: 'Sepia', textColor: '#4a3728', backgroundColor: '#f5f0e8' },
];

const COLOR_FIELDS = [
    { key: 'textColor', label: 'Text color' },
    { key: 'backgroundColor', label: 'Background color' },
] as const;

const MODES = [
    {
        value: 'teleprompter',
        label: 'Teleprompter mode',
        desc: 'Auto-scrolling text for presentations and recordings',
        start: 'Start teleprompter',
    },
    {
        value: 'reading',
        label: 'Reading mode',
        desc: 'One segment at a time, with manual page turns',
        start: 'Start reading mode',
    },
] as const;

type Mode = (typeof MODES)[number]['value'];

export function TeleprompterSetup({
    config,
    updateConfig,
    onStartTeleprompter,
    onStartReading,
}: TeleprompterSetupProps) {
    const [mode, setMode] = useState<Mode>('teleprompter');
    const canStart = config.script.trim().length > 0;
    const wordCount = config.script.trim() ? config.script.trim().split(/\s+/).length : 0;
    const activeMode = MODES.find((m) => m.value === mode) ?? MODES[0];

    return (
        <Spread
            toolbar={
                <>
                    <Choices legend="Mode" name="teleprompter-mode" value={mode} options={MODES} onChange={setMode} />
                    <p className="text-gray-600">{activeMode.desc}</p>
                </>
            }
        >
            <Leaf
                title="Script"
                htmlFor="teleprompter-script"
                foot={
                    <p className="flex justify-between gap-3">
                        <span>
                            {wordCount > 0
                                ? `Speaking time: ${estimateSpeakingTime(config.script)}`
                                : 'Empty lines separate paragraphs'}
                        </span>
                        <span>{wordCount} words</span>
                    </p>
                }
            >
                <textarea
                    id="teleprompter-script"
                    value={config.script}
                    onChange={(e) => updateConfig({ script: e.target.value })}
                    placeholder="Write your script here. It shows in the colours and font you pick"
                    className="theme-fixed h-96 w-full resize-y p-5 placeholder:text-current placeholder:opacity-70"
                    style={{
                        color: config.textColor,
                        backgroundColor: config.backgroundColor,
                        fontFamily: FONT_FAMILIES[config.fontFamily],
                        fontWeight: config.fontWeight,
                        fontSize: Math.min(40, Math.max(18, config.fontSize * 0.45)),
                        lineHeight: config.lineSpacing,
                    }}
                />
                <button
                    type="button"
                    onClick={mode === 'teleprompter' ? onStartTeleprompter : onStartReading}
                    disabled={!canStart}
                    className="btn-primary self-start"
                >
                    {activeMode.start}
                </button>
            </Leaf>

            <Leaf title="How it looks">
                <DisplaySettings config={config} updateConfig={updateConfig} />
                {mode === 'teleprompter' ? (
                    <div className="space-y-4">
                        <SliderRow
                            label="Scroll speed"
                            readout={config.scrollSpeed}
                            value={config.scrollSpeed}
                            min={SCROLL_SPEED.min}
                            max={SCROLL_SPEED.max}
                            step={1}
                            onChange={(scrollSpeed) => updateConfig({ scrollSpeed })}
                        />
                        <label className="flex min-h-11 items-center gap-3 text-ink">
                            <Switch
                                aria-label="Mirror mode"
                                checked={config.mirror}
                                onCheckedChange={(checked) => updateConfig({ mirror: checked })}
                            />
                            Mirror mode
                        </label>
                        {config.mirror && (
                            <p className="text-gray-600">Use a mirror or beam splitter in front of the screen</p>
                        )}
                    </div>
                ) : (
                    <fieldset>
                        <legend className="font-medium text-ink">Display by</legend>
                        {SEGMENT_OPTIONS.map((option) => (
                            <label
                                key={option.value}
                                className="flex min-h-11 cursor-pointer items-start gap-3 border-b border-dashed border-gray-300 py-2"
                            >
                                <input
                                    type="radio"
                                    name="segment-type"
                                    checked={config.segmentType === option.value}
                                    onChange={() => updateConfig({ segmentType: option.value })}
                                    className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                />
                                <span>
                                    <span className="block font-medium text-ink">{option.label}</span>
                                    <span className="block text-[0.9375rem] text-gray-600">{option.desc}</span>
                                </span>
                            </label>
                        ))}
                    </fieldset>
                )}
            </Leaf>
        </Spread>
    );
}

interface SliderRowProps {
    label: string;
    readout: string | number;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
}

function SliderRow({ label, readout, value, min, max, step, onChange }: SliderRowProps) {
    return (
        <div>
            <p className="flex justify-between gap-3 text-ink">
                <span>{label}</span>
                <span className="font-mono">{readout}</span>
            </p>
            <Slider
                aria-label={label}
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
                className="h-11 w-full"
            />
        </div>
    );
}

function DisplaySettings({
    config,
    updateConfig,
}: {
    config: TeleprompterConfig;
    updateConfig: (partial: Partial<TeleprompterConfig>) => void;
}) {
    return (
        <div className="space-y-4">
            <SliderRow
                label="Font size"
                readout={`${config.fontSize}px`}
                value={config.fontSize}
                min={FONT_SIZE.min}
                max={FONT_SIZE.max}
                step={2}
                onChange={(fontSize) => updateConfig({ fontSize })}
            />
            <SliderRow
                label="Line spacing"
                readout={`${config.lineSpacing.toFixed(1)}x`}
                value={config.lineSpacing}
                min={1}
                max={3}
                step={0.1}
                onChange={(lineSpacing) => updateConfig({ lineSpacing })}
            />
            <Choices
                legend="Font"
                showLegend
                name="teleprompter-font"
                value={config.fontFamily}
                options={FONT_FAMILY_OPTIONS}
                onChange={(fontFamily) => updateConfig({ fontFamily })}
            />
            <Choices
                legend="Font weight"
                showLegend
                name="teleprompter-weight"
                value={config.fontWeight}
                options={FONT_WEIGHT_OPTIONS}
                onChange={(fontWeight) => updateConfig({ fontWeight })}
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
                {COLOR_FIELDS.map((field) => (
                    <label key={field.key} className="flex min-h-11 items-center gap-3 text-ink">
                        <input
                            type="color"
                            value={config[field.key]}
                            onChange={(e) => updateConfig({ [field.key]: e.target.value })}
                            className="size-11 cursor-pointer"
                        />
                        {field.label}
                    </label>
                ))}
            </div>
            <div>
                <p className="font-medium text-ink">Color presets</p>
                <div className="flex flex-wrap gap-x-5">
                    {COLOR_PRESETS.map((preset) => (
                        <button
                            key={preset.name}
                            type="button"
                            aria-pressed={
                                config.textColor === preset.textColor &&
                                config.backgroundColor === preset.backgroundColor
                            }
                            onClick={() =>
                                updateConfig({
                                    textColor: preset.textColor,
                                    backgroundColor: preset.backgroundColor,
                                })
                            }
                            className="flex min-h-11 cursor-pointer items-center gap-2 text-ink underline-offset-4 hover:underline aria-pressed:font-semibold aria-pressed:underline"
                        >
                            <span
                                aria-hidden="true"
                                className="theme-fixed flex size-6 items-center justify-center border border-gray-400 text-sm font-semibold"
                                style={{ backgroundColor: preset.backgroundColor, color: preset.textColor }}
                            >
                                A
                            </span>
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
