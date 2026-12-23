'use client';

import { useId } from 'react';

interface FormatOption<T extends string> {
    id: T;
    label: string;
    hint: string;
    /** The kbps on offer, or null for a format without a quality setting. */
    bitrates: number[] | null;
}

interface FormatFieldProps<T extends string> {
    options: readonly FormatOption<T>[];
    value: T;
    onChange: (format: T) => void;
    bitrate: number;
    onBitrate: (kbps: number) => void;
    disabled?: boolean;
}

/** What to save as, on one line, so the save button fits on the same screen as the player. */
export function FormatField<T extends string>({
    options,
    value,
    onChange,
    bitrate,
    onBitrate,
    disabled,
}: FormatFieldProps<T>) {
    const id = useId();
    const chosen = options.find((option) => option.id === value);
    const choose = (next: string) => {
        const option = options.find((item) => item.id === next);
        if (option) onChange(option.id);
    };

    return (
        <div className="space-y-2">
            <div className="flex gap-3">
                <div className="min-w-0 flex-[3] space-y-1">
                    <label htmlFor={`${id}-format`} className="block text-ink">
                        Format
                    </label>
                    <select
                        id={`${id}-format`}
                        aria-describedby={`${id}-hint`}
                        className="field"
                        value={value}
                        disabled={disabled}
                        onChange={(event) => choose(event.target.value)}
                    >
                        {options.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
                {chosen?.bitrates && (
                    <div className="min-w-0 flex-[2] space-y-1">
                        <label htmlFor={`${id}-quality`} className="block text-ink">
                            Quality
                        </label>
                        <select
                            id={`${id}-quality`}
                            className="field"
                            value={bitrate}
                            disabled={disabled}
                            onChange={(event) => onBitrate(Number(event.target.value))}
                        >
                            {chosen.bitrates.map((kbps) => (
                                <option key={kbps} value={kbps}>
                                    {kbps} kbps
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
            <p id={`${id}-hint`} className="text-[0.9375rem] text-gray-600">
                {chosen?.hint}
            </p>
        </div>
    );
}
