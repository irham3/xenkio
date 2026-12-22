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
        'flex min-h-11 cursor-pointer items-start gap-3 py-2.5 has-[:disabled]:cursor-default has-[:disabled]:opacity-70';
    const radio = 'mt-1 size-[1.125rem] shrink-0 accent-primary';
    return (
        <fieldset disabled={disabled} className="min-w-0">
            <legend className="font-semibold text-ink">{legend}</legend>
            <p className="text-[0.9375rem] text-pretty text-gray-600">{hint}</p>
            <div className="mt-1 divide-y divide-dashed divide-gray-300">
                {options.map((option) => (
                    <label key={option.id} className={row}>
                        <input
                            type="radio"
                            name={name}
                            className={radio}
                            checked={value === option.id}
                            disabled={!option.supported}
                            onChange={() => onChange(option.id)}
                        />
                        <span className="min-w-0">
                            <span className="block font-medium text-ink">
                                {option.label} <span className="font-normal text-gray-600">{size(option)}</span>
                            </span>
                            {items[option.downloadId]?.status === 'saved' && (
                                <span className="block text-[0.9375rem] font-semibold text-success-700">
                                    Downloaded
                                </span>
                            )}
                            <span className="block text-[0.9375rem] text-gray-600">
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
                            className={radio}
                            checked={value === extra.value}
                            onChange={() => onChange(extra.value)}
                        />
                        <span className="min-w-0">
                            <span className="block font-medium text-ink">{extra.label}</span>
                            {extra.detail && (
                                <span className="block text-[0.9375rem] text-gray-600">{extra.detail}</span>
                            )}
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
