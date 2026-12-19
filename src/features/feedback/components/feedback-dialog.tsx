'use client';

import { ChatCircle, X } from '@phosphor-icons/react/dist/ssr';
import { motion, useReducedMotion } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PaperCorners } from '@/components/ui/paper-corners';
import { FeedbackForm } from './feedback-form';

interface FeedbackDialogProps {
    className: string;
    onTrigger?: () => void;
}

export function FeedbackDialog(props: FeedbackDialogProps) {
    return <FeedbackSheet key={usePathname()} {...props} />;
}

function FeedbackSheet({ className, onTrigger }: FeedbackDialogProps) {
    const [phase, setPhase] = useState<'unused' | 'open' | 'draft'>('unused');
    const open = phase === 'open';
    const [sent, setSent] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const title = useId();
    const reduced = useReducedMotion();
    useEffect(() => {
        if (!open || !dialog.current) return;
        dialog.current.showModal();
        dialog.current.querySelector('h2')?.focus();
    }, [open]);

    function dismiss() {
        setPhase(sent ? 'unused' : 'draft');
        setSent(false);
    }

    return (
        <>
            <button
                type="button"
                aria-haspopup="dialog"
                className={className}
                onClick={() => {
                    onTrigger?.();
                    setPhase('open');
                }}
            >
                <ChatCircle aria-hidden="true" weight="fill" className="size-5" />
                Send feedback
            </button>
            {phase !== 'unused' &&
                createPortal(
                    <dialog
                        ref={dialog}
                        aria-labelledby={title}
                        onClose={dismiss}
                        onClick={(event) => {
                            if (event.target === event.currentTarget) dialog.current?.close();
                        }}
                        className="search-dialog m-auto max-h-none w-[min(32rem,calc(100%-2rem))] max-w-none overflow-visible bg-transparent p-0 text-ink max-sm:mb-0 max-sm:w-full"
                    >
                        <motion.div
                            initial={reduced ? false : { opacity: 0, y: 12 }}
                            animate={{ opacity: open ? 1 : 0, y: open ? 0 : 12 }}
                            transition={{ duration: reduced ? 0 : 0.16 }}
                            className="relative bg-surface shadow-lift max-sm:rounded-t-3xl"
                        >
                            <div className="hidden sm:block">
                                <PaperCorners />
                            </div>
                            <div
                                data-lenis-prevent=""
                                className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7"
                            >
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <h2
                                        id={title}
                                        tabIndex={-1}
                                        className="text-2xl font-semibold tracking-tight outline-none"
                                    >
                                        {sent ? (
                                            'Feedback sent'
                                        ) : (
                                            <>
                                                Share <span className="tape-rule">feedback</span>
                                            </>
                                        )}
                                    </h2>
                                    <button
                                        type="button"
                                        aria-label="Close"
                                        className="-mr-2 grid size-11 place-items-center rounded-full text-gray-600 hover:bg-washi-deep hover:text-ink"
                                        onClick={() => dialog.current?.close()}
                                    >
                                        <X aria-hidden="true" weight="bold" className="size-5" />
                                    </button>
                                </div>
                                <FeedbackForm onSent={() => setSent(true)} close={() => dialog.current?.close()} />
                            </div>
                        </motion.div>
                    </dialog>,
                    document.body,
                )}
        </>
    );
}
