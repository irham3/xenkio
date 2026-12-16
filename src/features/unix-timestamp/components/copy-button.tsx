import { Copy, Check } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

interface CopyButtonProps {
    text: string;
    field: string;
    copiedField: string | null;
    onCopy: (text: string, field: string) => void;
}

export function CopyButton({ text, field, copiedField, onCopy }: CopyButtonProps) {
    return (
        <button
            onClick={() => onCopy(text, field)}
            className={cn(
                'flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-washi-deep',
                copiedField === field ? 'text-success-600 bg-success-50' : 'text-gray-400 hover:text-gray-600',
            )}
            title="Copy"
            aria-label="Copy"
        >
            {copiedField === field ? (
                <Check className="w-3.5 h-3.5" weight="bold" />
            ) : (
                <Copy className="w-3.5 h-3.5" weight="bold" />
            )}
        </button>
    );
}
