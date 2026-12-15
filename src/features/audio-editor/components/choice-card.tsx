import { cn } from '@/lib/utils';

interface ChoiceCardProps {
    name: string;
    checked: boolean;
    onSelect: () => void;
    title: string;
    detail: string;
    /** Shows the detail in mono, for numbers. */
    numeric?: boolean;
    disabled?: boolean;
}

/** One option of a radio group, drawn as a small card. A native radio keeps arrow-key movement. */
export function ChoiceCard({ name, checked, onSelect, title, detail, numeric = true, disabled }: ChoiceCardProps) {
    return (
        <label
            className={cn(
                'flex min-h-11 cursor-pointer flex-col justify-center rounded-lg border px-3 py-1.5 transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                checked ? 'border-ink bg-washi-deep' : 'border-gray-300 bg-surface hover:bg-washi-deep',
                'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:disabled]:hover:bg-surface',
            )}
        >
            <input
                type="radio"
                name={name}
                checked={checked}
                onChange={onSelect}
                disabled={disabled}
                className="sr-only"
            />
            <span className="text-sm font-medium text-ink">{title}</span>
            <span className={cn('text-xs text-gray-600', numeric && 'font-mono tabular-nums')}>{detail}</span>
        </label>
    );
}
