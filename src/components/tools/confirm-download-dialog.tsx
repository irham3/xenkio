'use client';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { DOWNLOAD_SOURCES_NOTE, formatDownloadSize } from '@/lib/downloads/format';

interface ConfirmDownloadDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    name: string;
    bytes: number;
    onConfirm: () => void;
    /** Replaces the default explanation, for downloads that are not a model. */
    description?: string;
    sources?: string[];
    confirmLabel?: string;
}

/** Asks once before anything comes down from the internet; after that the work stays on this device. */
export function ConfirmDownloadDialog({
    open,
    onOpenChange,
    name,
    bytes,
    onConfirm,
    description,
    sources,
    confirmLabel = 'Download',
}: ConfirmDownloadDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Download {name}?</DialogTitle>
                    <DialogDescription>
                        {description ??
                            (typeof caches === 'undefined'
                                ? 'This browser can only keep the download until you reload the page.'
                                : 'This browser saves the download for offline use. Your files stay on your device.')}
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-gray-600">
                    {sources?.length
                        ? `Download sources include ${sources.join(', ')}. Hosts can see your IP address.`
                        : DOWNLOAD_SOURCES_NOTE}
                </p>
                <DialogFooter className="gap-2 sm:gap-0">
                    <DialogClose asChild>
                        <Button type="button" variant="outline">
                            Not now
                        </Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button type="button" onClick={onConfirm}>
                            {confirmLabel} ({formatDownloadSize(bytes)})
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
