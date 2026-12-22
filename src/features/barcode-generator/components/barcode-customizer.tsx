'use client';

import { BarcodeConfig } from '../types';
import { Choices } from '@/components/tools/spread';
import { ColorText, Group, SliderRow } from '@/features/box-shadow/components/css-sheet';
import { useId } from 'react';

const ALIGNS = [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' },
] as const;

const FONT_STYLES = [
    { value: 'normal', label: 'Normal' },
    { value: 'bold', label: 'Bold' },
    { value: 'italic', label: 'Italic' },
    { value: 'bold italic', label: 'Bold italic' },
] as const;

interface BarcodeCustomizerProps {
    config: BarcodeConfig;
    onChange: (updates: Partial<BarcodeConfig>) => void;
}

export function BarcodeCustomizer({ config, onChange }: BarcodeCustomizerProps) {
    const groupName = useId();
    const slider = (
        label: string,
        key: 'width' | 'height' | 'margin' | 'fontSize',
        min: number,
        max: number,
        step: number,
    ) => (
        <SliderRow
            label={label}
            shown={config[key]}
            value={config[key]}
            min={min}
            max={max}
            step={step}
            onChange={(value) => onChange({ [key]: value })}
        />
    );

    return (
        <div className="space-y-8">
            <Group title="Size">
                {slider('Width (scale)', 'width', 1, 4, 0.5)}
                {slider('Height', 'height', 10, 150, 10)}
                {slider('Margin', 'margin', 0, 50, 1)}
            </Group>

            <Group title="Colors">
                <div className="grid gap-4 sm:grid-cols-2">
                    <ColorText
                        id="line-color"
                        label="Line color"
                        value={config.lineColor}
                        onChange={(lineColor) => onChange({ lineColor })}
                    />
                    <ColorText
                        id="bg-color"
                        label="Background color"
                        value={config.background}
                        onChange={(background) => onChange({ background })}
                    />
                </div>
            </Group>

            {config.displayValue && (
                <Group title="Text options">
                    {slider('Font size', 'fontSize', 8, 36, 1)}
                    <Choices
                        legend="Text align"
                        showLegend
                        name={`${groupName}align`}
                        value={config.textAlign}
                        options={ALIGNS}
                        onChange={(textAlign) => onChange({ textAlign })}
                    />
                    <Choices
                        legend="Font style"
                        showLegend
                        name={`${groupName}style`}
                        value={config.fontOptions || 'normal'}
                        options={FONT_STYLES}
                        onChange={(val) => onChange({ fontOptions: val === 'normal' ? '' : val })}
                    />
                </Group>
            )}
        </div>
    );
}
