'use client';

import { Choices } from '@/components/tools/spread';

/** A question with its answers as radio buttons in a row. */
export function Choice<T extends string>({
    legend,
    name,
    options,
    value,
    onChange,
}: {
    legend: string;
    name: string;
    options: [T, string][];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <Choices
            legend={legend}
            showLegend
            name={name}
            value={value}
            options={options.map(([option, label]) => ({ value: option, label }))}
            onChange={onChange}
        />
    );
}
