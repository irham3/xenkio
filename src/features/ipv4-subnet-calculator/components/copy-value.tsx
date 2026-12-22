'use client';

import { toast } from 'sonner';

/** A figure on the receipt that copies itself when pressed. */
export function CopyValue({ value }: { value: string }) {
    const copy = () => {
        navigator.clipboard
            .writeText(value)
            .then(() => toast.success('Copied to clipboard'))
            .catch(() => toast.error('Failed to copy'));
    };

    return (
        <button
            type="button"
            onClick={copy}
            aria-label={`Copy ${value}`}
            className="min-h-11 cursor-pointer text-right break-all underline decoration-dotted underline-offset-4"
        >
            {value}
        </button>
    );
}
