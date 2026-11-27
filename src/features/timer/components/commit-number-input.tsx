import { Input } from '@/components/ui/input';

interface CommitNumberInputProps {
    id?: string;
    value: number;
    min: number;
    max: number;
    className?: string;
    onCommit: (value: number) => void;
}

/** Number field that applies on blur or Enter, so it can be cleared and retyped. */
export function CommitNumberInput({ id, value, min, max, className, onCommit }: CommitNumberInputProps) {
    return (
        <Input
            key={value}
            id={id}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            defaultValue={value}
            className={className}
            onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
            }}
            onBlur={(e) => {
                const typed = Math.round(Number(e.target.value));
                const next = e.target.value === '' ? value : Math.min(max, Math.max(min, typed));
                e.target.value = String(next);
                if (next !== value) onCommit(next);
            }}
        />
    );
}
