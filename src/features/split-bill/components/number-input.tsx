import { useState } from 'react';

interface NumberInputProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'min' | 'max'
> {
    value: number;
    onValueChange: (value: number) => void;
    max: number;
    min?: number;
    integer?: boolean;
}

// Keeps the typed text while focused (so "0.5" can be typed) and reports a clamped number.
export function NumberInput({ value, onValueChange, max, min = 0, integer = false, ...props }: NumberInputProps) {
    const [draft, setDraft] = useState<string | null>(null);

    return (
        <input
            {...props}
            type="number"
            inputMode={integer ? 'numeric' : 'decimal'}
            min={min}
            max={max}
            step={integer ? 1 : 'any'}
            value={draft ?? (value === 0 ? '' : String(value))}
            onChange={(e) => {
                setDraft(e.target.value);
                const parsed = Number(e.target.value) || 0;
                const whole = integer ? Math.trunc(parsed) : parsed;
                onValueChange(Math.min(Math.max(whole, min), max));
            }}
            onBlur={() => setDraft(null)}
        />
    );
}
