'use client';

/** A row of pill-shaped radio buttons. */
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
        <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-ink">{legend}</legend>
            <div className="flex flex-wrap gap-2">
                {options.map(([option, label]) => (
                    <label
                        key={option}
                        className="flex min-h-11 cursor-pointer items-center rounded-full bg-washi-deep px-5 text-sm font-medium text-ink has-checked:bg-solid has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                    >
                        <input
                            type="radio"
                            name={name}
                            className="sr-only"
                            checked={value === option}
                            onChange={() => onChange(option)}
                        />
                        {label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
