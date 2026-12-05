import type { ReactNode } from 'react';
import { Info } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

/** Keeps long explanations out of the way: a small button that opens them when wanted. */
export function InfoDialog({ title, label, children }: { title: string; label: string; children: ReactNode }) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 shrink-0"
                    aria-label={label}
                    title={label}
                >
                    <Info className="size-5" weight="duotone" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="sr-only">{title}</DialogDescription>
                </DialogHeader>
                <div className="space-y-3 text-sm leading-relaxed text-gray-700">{children}</div>
            </DialogContent>
        </Dialog>
    );
}
