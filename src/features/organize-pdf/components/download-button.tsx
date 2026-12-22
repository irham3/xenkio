import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

interface DownloadButtonProps {
    /** The copy in the page toolbar on narrow screens, where the main button sits below the board. */
    compact: boolean;
    saving: boolean;
    disabled: boolean;
    onDownload: () => void;
}

export function DownloadButton({ compact, saving, disabled, onDownload }: DownloadButtonProps) {
    return (
        <button
            type="button"
            onClick={onDownload}
            disabled={disabled}
            className={cn(compact ? 'btn-secondary' : 'btn-primary min-h-12 w-full')}
        >
            <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
            {saving ? 'Saving' : 'Download PDF'}
        </button>
    );
}
