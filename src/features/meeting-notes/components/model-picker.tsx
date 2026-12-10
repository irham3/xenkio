'use client';

import { DownloadRows } from '@/components/tools/download-rows';
import type { ModelOption } from '../lib/models';

interface ModelPickerProps {
    legend: string;
    hint: string;
    name: string;
    options: ModelOption[];
    value: string;
    onChange: (id: string) => void;
    /** One more choice that is not a downloaded model, such as "off". */
    extra?: { value: string; label: string };
    disabled?: boolean;
}

export function ModelPicker({ legend, hint, name, options, value, onChange, extra, disabled }: ModelPickerProps) {
    const selected = options.find((option) => option.id === value);
    const row =
        'flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-gray-300 bg-surface p-3 text-sm has-[:checked]:border-ink has-[:disabled]:cursor-default has-[:disabled]:opacity-60';
    return (
        <fieldset className="space-y-2" disabled={disabled}>
            <legend className="text-sm font-semibold text-ink">{legend}</legend>
            <p className="text-sm text-gray-600">{hint}</p>
            {options.map((option) => (
                <label key={option.id} className={row}>
                    <input
                        type="radio"
                        name={name}
                        className="mt-0.5"
                        checked={value === option.id}
                        disabled={!option.supported}
                        onChange={() => onChange(option.id)}
                    />
                    <span>
                        <span className="block font-medium text-ink">{option.label}</span>
                        <span className="block text-gray-600">
                            {option.supported ? option.detail : 'Needs WebGPU, which this browser does not offer.'}
                        </span>
                    </span>
                </label>
            ))}
            {extra && (
                <label className={row}>
                    <input
                        type="radio"
                        name={name}
                        className="mt-0.5"
                        checked={value === extra.value}
                        onChange={() => onChange(extra.value)}
                    />
                    <span className="font-medium text-ink">{extra.label}</span>
                </label>
            )}
            {selected?.supported && <DownloadRows ids={[selected.spec.download]} compact />}
        </fieldset>
    );
}
