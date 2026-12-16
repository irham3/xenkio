'use client';

import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloads } from '@/lib/downloads/use-downloads';
import type { ModelOption } from '../lib/models';

interface ModelPickerProps {
    legend: string;
    hint: string;
    name: string;
    options: Omit<ModelOption, 'spec'>[];
    value: string;
    onChange: (id: string) => void;
    /** Choices that are not downloaded models, such as "off". */
    extras?: { value: string; label: string; detail?: string }[];
    disabled?: boolean;
}

export function ModelPicker({ legend, hint, name, options, value, onChange, extras, disabled }: ModelPickerProps) {
    const { items } = useDownloads(options.map((option) => option.downloadId));
    const size = (option: Omit<ModelOption, 'spec'>) => {
        const bytes = items[option.downloadId]?.size;
        return bytes ? formatDownloadSize(bytes) : '';
    };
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
                        <span className="block font-medium text-ink">
                            {option.label} <span className="font-normal text-gray-600">{size(option)}</span>
                        </span>
                        {items[option.downloadId]?.status === 'saved' && (
                            <span className="block font-medium text-primary-800">Downloaded</span>
                        )}
                        <span className="block text-gray-600">
                            {option.supported
                                ? option.detail
                                : (option.unsupportedReason ?? 'Needs WebGPU, which this browser does not offer.')}
                        </span>
                    </span>
                </label>
            ))}
            {extras?.map((extra) => (
                <label key={extra.value} className={row}>
                    <input
                        type="radio"
                        name={name}
                        className="mt-0.5"
                        checked={value === extra.value}
                        onChange={() => onChange(extra.value)}
                    />
                    <span>
                        <span className="block font-medium text-ink">{extra.label}</span>
                        {extra.detail && <span className="block text-gray-600">{extra.detail}</span>}
                    </span>
                </label>
            ))}
        </fieldset>
    );
}
