interface FieldSelectProps {
    label: string;
    value: string;
    options: readonly { value: string; label: string }[];
    onChange: (value: string) => void;
}

/** A labelled list to pick one column or method from. */
export function FieldSelect({ label, value, options, onChange }: FieldSelectProps) {
    return (
        <label className="flex min-w-0 flex-col gap-1">
            <span className="font-medium text-ink">{label}</span>
            <select value={value} onChange={(event) => onChange(event.target.value)} className="field w-full">
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

export const columnOptions = (columns: readonly string[]) => columns.map((value) => ({ value, label: value }));
