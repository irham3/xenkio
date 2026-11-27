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
        <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="max-w-sm bg-white rounded-2xl">
                <DialogTitle className="text-base font-bold text-gray-900">{title}</DialogTitle>
                <DialogDescription className="text-sm text-gray-500 break-words">{children}</DialogDescription>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 text-sm font-semibold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => { onConfirm(); onClose(); }}
                        className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer bg-error-500 text-white hover:bg-error-600"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
