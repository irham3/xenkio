'use client';

import { ChatCircle } from '@phosphor-icons/react/dist/ssr';
import { useCallback, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FeedbackForm } from './feedback-form';

/** A "Send feedback" button that opens the form; the caller styles the button. */
export function FeedbackDialog({ className, onTrigger }: { className: string; onTrigger?: () => void }) {
    const [open, setOpen] = useState(false);
    // Stable, so the form's success effect runs once and shows one toast.
    const close = useCallback(() => setOpen(false), []);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className={className} onClick={onTrigger}>
                <ChatCircle aria-hidden="true" weight="fill" className="size-5" />
                Send feedback
            </DialogTrigger>
            <DialogContent
                aria-describedby={undefined}
                className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border-gray-200 bg-surface text-ink sm:rounded-3xl"
            >
                <DialogHeader>
                    <DialogTitle>Send feedback</DialogTitle>
                </DialogHeader>
                <FeedbackForm onSuccess={close} />
            </DialogContent>
        </Dialog>
    );
}
