'use client';

import { useState } from 'react';
import { FilmStrip, BookOpen } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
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
    { value: 'smart', label: 'Smart mode', desc: 'Intelligent split by sentence & length' },
    { value: 'paragraph', label: 'By paragraph', desc: 'Split at empty lines' },
    { value: 'sentence', label: 'By sentence', desc: 'Split at . ! ?' },
    { value: 'line', label: 'By line', desc: 'Split at each newline' },
] as const;

const COLOR_PRESETS = [
    { name: 'Classic', textColor: '#ffffff', backgroundColor: '#000000' },
    { name: 'White', textColor: '#1a1a1a', backgroundColor: '#ffffff' },
    { name: 'Matrix Green', textColor: '#00ff41', backgroundColor: '#0d0d0d' },
    { name: 'Yellow', textColor: '#fbbf24', backgroundColor: '#1c1917' },
    { name: 'Midnight Blue', textColor: '#e0f2fe', backgroundColor: '#0c1a2e' },
    { name: 'Sepia', textColor: '#4a3728', backgroundColor: '#f5f0e8' },
];

const COLOR_FIELDS = [
    { key: 'textColor', label: 'Text color' },
    { key: 'backgroundColor', label: 'Background color' },
] as const;

const CHIP =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-ink aria-pressed:text-white';

const MODES = [
    {
        value: 'teleprompter',
        label: 'Teleprompter mode',
        desc: 'Auto-scrolling text, best for presentations and video recordings.',
        start: 'Start teleprompter',
        icon: FilmStrip,
    },
    {
        value: 'reading',
        label: 'Reading mode',
        desc: 'Segment-by-segment display, best for tablets, phones, or guided reading.',
        start: 'Start reading mode',
        icon: BookOpen,
    },
] as const;

type ActiveTab = (typeof MODES)[number]['value'];

export function TeleprompterSetup({
    config,
    updateConfig,
    onStartTeleprompter,
    onStartReading,
}: TeleprompterSetupProps) {
    const [activeTab, setActiveTab] = useState<ActiveTab>('teleprompter');
    const canStart = config.script.trim().length > 0;
    const wordCount = config.script.trim() ? config.script.trim().split(/\s+/).length : 0;
    const activeMode = MODES.find((m) => m.value === activeTab) ?? MODES[0];
    const StartIcon = activeMode.icon;

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="panel flex flex-col gap-3 p-4 sm:p-5 lg:sticky lg:top-24">
                <div>
                    <label htmlFor="teleprompter-script" className="text-sm font-semibold text-ink">
                        Script / text
                    </label>
                    <p className="mt-1 text-sm text-gray-600">
                        Write or paste the text to be read. Use empty lines to separate paragraphs.
                    </p>
                </div>
                <textarea
                    id="teleprompter-script"
                    aria-label="Script"
                    value={config.script}
                    onChange={(e) => updateConfig({ script: e.target.value })}
                    placeholder="Write your script here..."
                    className="field min-h-64 resize-y font-mono text-base"
                />
                <div className="flex items-center justify-between gap-3 text-xs text-gray-600">
                    <span>
                        {wordCount > 0 ? `Speaking time: ${estimateSpeakingTime(config.script)}` : ''}
                    </span>
                    <span>{wordCount} words</span>
                </div>
                <button type="button" onClick={activeTab === 'teleprompter' ? onStartTeleprompter : onStartReading} disabled={!canStart} className="btn-primary w-full">
                    <StartIcon className="h-4 w-4" weight="duotone" />
                    {activeMode.start}
                </button>
                {!canStart && (
                    <p className="text-center text-xs text-gray-600">Enter a script to get started.</p>
                )}
            </div>

            <div className="panel space-y-6 p-4 sm:p-5">
                <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        {MODES.map((m) => (
                            <button
                                key={m.value}
                                type="button"
                                aria-pressed={activeTab === m.value}
                                onClick={() => setActiveTab(m.value)}
                                className={CHIP}
                            >
                                <m.icon className="h-4 w-4" weight="duotone" />
                                {m.label}
                            </button>
                        ))}
                    </div>
                    <p className="text-sm text-gray-600">{activeMode.desc}</p>
                </div>

                <SharedDisplaySettings config={config} updateConfig={updateConfig} />

                <div className="border-t border-gray-200 pt-6">
                    {activeTab === 'teleprompter' ? (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            <div className="space-y-3">
                                <p className="text-sm font-semibold text-ink">
                                    Scroll speed <span className="font-mono text-primary">{config.scrollSpeed}</span>
                                </p>
                                <Slider
                                    aria-label="Scroll speed"
                                    min={SCROLL_SPEED.min}
                                    max={SCROLL_SPEED.max}
                                    step={1}
                                    value={[config.scrollSpeed]}
                                    onValueChange={([v]) => updateConfig({ scrollSpeed: v })}
                                    className="h-6 w-full"
                                />
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>Slow</span>
                                    <span>Fast</span>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <p className="text-sm font-semibold text-ink">Mirror mode</p>
                                <label className="flex min-h-11 items-center gap-3">
                                    <Switch
                                        aria-label="Mirror mode"
                                        checked={config.mirror}
                                        onCheckedChange={(checked) => updateConfig({ mirror: checked })}
                                    />
                                    <span className="text-sm text-gray-600">
                                        {config.mirror ? 'Active, text is mirrored' : 'Inactive'}
                                    </span>
                                </label>
                                {config.mirror && (
                                    <p className="text-sm text-gray-600">
                                        Use a physical mirror or beam splitter in front of your screen.
                                    </p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-sm font-semibold text-ink">Display by</p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {SEGMENT_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        aria-pressed={config.segmentType === opt.value}
                                        onClick={() => updateConfig({ segmentType: opt.value })}
                                        className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-left transition-colors hover:bg-washi-deep aria-pressed:border-primary aria-pressed:bg-primary-50"
                                    >
                                        <span className="block text-sm font-semibold text-ink">{opt.label}</span>
                                        <span className="mt-0.5 block text-xs text-gray-600">{opt.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* Shared display settings, used by both modes */
function SharedDisplaySettings({
    config,
    updateConfig,
}: {
    config: TeleprompterConfig;
    updateConfig: (partial: Partial<TeleprompterConfig>) => void;
}) {
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="space-y-3">
                    <p className="text-sm font-semibold text-ink">
                        Font size <span className="font-mono text-primary">{config.fontSize}px</span>
                    </p>
                    <Slider
                        aria-label="Font size"
                        min={FONT_SIZE.min}
                        max={FONT_SIZE.max}
                        step={2}
                        value={[config.fontSize]}
                        onValueChange={([v]) => updateConfig({ fontSize: v })}
                        className="h-6 w-full"
                    />
                    <div className="flex justify-between text-xs text-gray-600">
                        <span>20px</span>
                        <span>120px</span>
                    </div>
                </div>

                <div className="space-y-3">
                    <p className="text-sm font-semibold text-ink">
                        Line spacing <span className="font-mono text-primary">{config.lineSpacing.toFixed(1)}x</span>
                    </p>
                    <Slider
                        aria-label="Line spacing"
                        min={1}
                        max={3}
                        step={0.1}
                        value={[config.lineSpacing]}
                        onValueChange={([v]) => updateConfig({ lineSpacing: v })}
                        className="h-6 w-full"
                    />
                    <div className="flex justify-between text-xs text-gray-600">
                        <span>1.0x</span>
                        <span>3.0x</span>
                    </div>
                </div>

                <div className="space-y-3">
                    <p className="text-sm font-semibold text-ink">Font</p>
                    <div className="flex flex-wrap gap-2">
                        {FONT_FAMILY_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                aria-pressed={config.fontFamily === opt.value}
                                onClick={() => updateConfig({ fontFamily: opt.value })}
                                style={
                                    config.fontFamily === opt.value
                                        ? undefined
                                        : { fontFamily: FONT_FAMILIES[opt.value] }
                                }
                                className={CHIP}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-3">
                    <p className="text-sm font-semibold text-ink">Font weight</p>
                    <div className="flex flex-wrap gap-2">
                        {FONT_WEIGHT_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                aria-pressed={config.fontWeight === opt.value}
                                onClick={() => updateConfig({ fontWeight: opt.value })}
                                className={CHIP}
                            >
                                <span style={{ fontWeight: opt.value }}>{opt.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {COLOR_FIELDS.map((field) => (
                    <div key={field.key} className="space-y-3">
                        <p className="text-sm font-semibold text-ink">{field.label}</p>
                        <label className="flex min-h-11 items-center gap-3">
                            <input
                                type="color"
                                aria-label={field.label}
                                value={config[field.key]}
                                onChange={(e) => updateConfig({ [field.key]: e.target.value })}
                                className="h-11 w-11 cursor-pointer rounded-xl border border-gray-300 bg-white p-1"
                            />
                            <span className="font-mono text-sm text-gray-600">{config[field.key]}</span>
                        </label>
                    </div>
                ))}
            </div>

            <div className="space-y-3">
                <p className="text-sm font-semibold text-ink">Color presets</p>
                <div className="flex flex-wrap gap-2">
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
                            title={preset.name}
                            className={CHIP}
                        >
                            <span
                                className="h-4 w-4 shrink-0 rounded-full border border-gray-300"
                                style={{ backgroundColor: preset.backgroundColor }}
                            />
                            <span
                                className="-ml-1 h-2.5 w-2.5 shrink-0 rounded-full border border-gray-300"
                                style={{ backgroundColor: preset.textColor }}
                            />
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
