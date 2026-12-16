import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DownloadButtonProps {
    compact: boolean;
    saving: boolean;
    disabled: boolean;
    onDownload: () => void;
}

export function DownloadButton({ compact, saving, disabled, onDownload }: DownloadButtonProps) {
    return (
        <Button
            onClick={onDownload}
            disabled={disabled}
            className={cn('font-semibold', compact ? 'h-11 px-4' : 'h-12 w-full text-base')}
        >
            <DownloadSimple className="size-4.5" weight="bold" aria-hidden="true" />
            <span className="ml-2">{saving ? 'Saving…' : 'Download PDF'}</span>
        </Button>
    );
}
