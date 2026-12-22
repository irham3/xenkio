'use client';

import { Group, SliderRow } from '@/features/box-shadow/components/css-sheet';
import { AnimationConfig } from '../types';
import { EASING_OPTIONS, ITERATION_OPTIONS, DIRECTION_OPTIONS, FILL_MODE_OPTIONS } from '../constants';
import type { UpdateConfig } from '../hooks/use-animation-config';

interface AnimationSettingsProps {
    config: AnimationConfig;
    outputName: string;
    updateConfig: UpdateConfig;
}

export function AnimationSettings({ config, outputName, updateConfig }: AnimationSettingsProps): React.ReactElement {
    const select = <T extends string>(
        label: string,
        value: string,
        options: readonly { value: T; label: string }[],
        onPick: (value: T) => void,
    ) => (
        <label className="block space-y-1">
            <span className="text-ink">{label}</span>
            <select
                aria-label={label}
                value={value}
                onChange={(e) => {
                    const option = options.find((o) => o.value === e.target.value);
                    if (option) onPick(option.value);
                }}
                className="field"
            >
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        </label>
    );

    return (
        <Group title="Animation settings">
            <label className="block space-y-1">
                <span className="text-ink">Animation name</span>
                <input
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
                    className="field"
                    aria-label="Animation name"
                />
            </label>
            {outputName !== config.name && (
                <p className="text-gray-600" role="status">
                    Exported as <code className="font-mono text-ink">{outputName}</code> to keep the CSS valid
                </p>
            )}
            <SliderRow
                label="Duration"
                aria-label="Duration in seconds"
                shown={`${config.duration}s`}
                value={config.duration}
                min={0.1}
                max={10}
                step={0.1}
                onChange={(v) => updateConfig('duration', v)}
            />
            <SliderRow
                label="Delay"
                aria-label="Delay in seconds"
                shown={`${config.delay}s`}
                value={config.delay}
                min={0}
                max={5}
                step={0.1}
                onChange={(v) => updateConfig('delay', v)}
            />
            <div className="grid grid-cols-2 gap-3">
                {select('Easing', config.easing, EASING_OPTIONS, (v) => updateConfig('easing', v))}
                {select('Iterations', config.iterations, ITERATION_OPTIONS, (v) => updateConfig('iterations', v))}
                {select('Direction', config.direction, DIRECTION_OPTIONS, (v) => updateConfig('direction', v))}
                {select('Fill mode', config.fillMode, FILL_MODE_OPTIONS, (v) => updateConfig('fillMode', v))}
            </div>
        </Group>
    );
}
