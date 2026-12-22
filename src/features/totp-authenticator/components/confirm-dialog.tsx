'use client';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

interface ConfirmDialogProps {
    title: string;
    confirmLabel: string;
    onConfirm: () => void;
    onClose: () => void;
    children: React.ReactNode;
}

export function ConfirmDialog({ title, confirmLabel, onConfirm, onClose, children }: ConfirmDialogProps) {
    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent className="max-w-sm bg-surface">
                <DialogTitle className="text-lg font-semibold text-ink">{title}</DialogTitle>
                <DialogDescription className="break-words text-gray-600">{children}</DialogDescription>
                <div className="flex items-center gap-3">
                    <button type="button" onClick={onClose} className="btn-secondary flex-1 cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className="btn-primary flex-1 cursor-pointer bg-danger hover:bg-danger/90"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
