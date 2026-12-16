'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { AnimationConfig } from '../types';
import { EASING_OPTIONS, ITERATION_OPTIONS, DIRECTION_OPTIONS, FILL_MODE_OPTIONS } from '../constants';
import type { UpdateConfig } from '../hooks/use-animation-config';

interface AnimationSettingsProps {
    config: AnimationConfig;
    outputName: string;
    updateConfig: UpdateConfig;
}

export function AnimationSettings({ config, outputName, updateConfig }: AnimationSettingsProps): React.ReactElement {
    return (
        <div className="panel p-4 space-y-4">
            <h2 className="text-sm font-semibold text-gray-700">Animation settings</h2>

            {/* Name */}
            <div className="space-y-1">
                <Label className="text-xs text-gray-600">Animation name</Label>
                <Input
                    value={config.name}
                    onChange={(e) =>
                        updateConfig(
                            'name',
                            e.target.value
                                .toLowerCase()
                                .replace(/\s+/g, '-')
                                .replace(/[^a-z0-9_-]/g, ''),
                        )
                    }
                    placeholder="my-animation"
                    className="h-8 text-sm"
                    aria-label="Animation name"
                />
                {outputName !== config.name && (
                    <p className="text-xs text-gray-600" role="status">
                        Exported as <code className="font-mono text-gray-700">{outputName}</code> to keep the CSS valid
                    </p>
                )}
            </div>

            {/* Duration & Delay */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <Label className="text-xs text-gray-600">
                        Duration: <span className="font-semibold text-ink">{config.duration}s</span>
                    </Label>
                    <Slider
                        min={0.1}
                        max={10}
                        step={0.1}
                        aria-label="Duration in seconds"
                        value={[config.duration]}
                        onValueChange={([v]) => updateConfig('duration', v)}
                    />
                </div>
                <div className="space-y-1">
                    <Label className="text-xs text-gray-600">
                        Delay: <span className="font-semibold text-ink">{config.delay}s</span>
                    </Label>
                    <Slider
                        min={0}
                        max={5}
                        step={0.1}
                        aria-label="Delay in seconds"
                        value={[config.delay]}
                        onValueChange={([v]) => updateConfig('delay', v)}
                    />
                </div>
            </div>

            {/* Easing & Iterations */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <Label className="text-xs text-gray-600">Easing</Label>
                    <select
                        aria-label="Easing"
                        value={config.easing}
                        onChange={(e) => updateConfig('easing', e.target.value)}
                        className="field w-full text-xs text-gray-700"
                    >
                        {EASING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-1">
                    <Label className="text-xs text-gray-600">Iterations</Label>
                    <select
                        aria-label="Iterations"
                        value={config.iterations}
                        onChange={(e) => updateConfig('iterations', e.target.value)}
                        className="field w-full text-xs text-gray-700"
                    >
                        {ITERATION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Direction & Fill Mode */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <Label className="text-xs text-gray-600">Direction</Label>
                    <select
                        aria-label="Direction"
                        value={config.direction}
                        onChange={(e) => {
                            const option = DIRECTION_OPTIONS.find((o) => o.value === e.target.value);
                            if (option) updateConfig('direction', option.value);
                        }}
                        className="field w-full text-xs text-gray-700"
                    >
                        {DIRECTION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-1">
                    <Label className="text-xs text-gray-600">Fill mode</Label>
                    <select
                        aria-label="Fill mode"
                        value={config.fillMode}
                        onChange={(e) => {
                            const option = FILL_MODE_OPTIONS.find((o) => o.value === e.target.value);
                            if (option) updateConfig('fillMode', option.value);
                        }}
                        className="field w-full text-xs text-gray-700"
                    >
                        {FILL_MODE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    );
}
