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

/** One option of a radio group: the radio, its name and a line about it. */
export function ChoiceCard({ name, checked, onSelect, title, detail, numeric = true, disabled }: ChoiceCardProps) {
    return (
        <label
            className={cn(
                'flex min-h-11 cursor-pointer items-start gap-2.5 py-1.5',
                'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
            )}
        >
            <input
                type="radio"
                name={name}
                checked={checked}
                onChange={onSelect}
                disabled={disabled}
                className="mt-1 size-[1.125rem] shrink-0 accent-primary"
            />
            <span className="min-w-0">
                <span className={cn('block text-ink', checked && 'font-semibold')}>{title}</span>
                <span className={cn('block text-[0.9375rem] text-gray-600', numeric && 'tabular-nums')}>{detail}</span>
            </span>
        </label>
    );
}
