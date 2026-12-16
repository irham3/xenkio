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
import { formatDownloadSize } from '@/lib/downloads/format';

interface ConfirmDownloadDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    name: string;
    bytes: number;
    onConfirm: () => void;
    /** Replaces the default explanation, for downloads that are not a model. */
    description?: string;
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
    confirmLabel = 'Download',
}: ConfirmDownloadDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Download {name}?</DialogTitle>
                    <DialogDescription>
                        {description ??
                            `This is a one-time download of ${formatDownloadSize(bytes)}. It is saved in this browser, so next time it opens with no connection.`}
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-gray-600">
                    Only the download uses the internet. Your files are processed on this device and are never uploaded.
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
