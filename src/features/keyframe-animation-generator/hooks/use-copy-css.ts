'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import { useFlash } from '@/hooks/use-flash';

export function useCopyCss(generatedCSS: string) {
    const [copied, flashCopied] = useFlash<true>();

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(generatedCSS);
            flashCopied(true);
            toast.success('CSS copied to clipboard');
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [generatedCSS, flashCopied]);

    return { copied: copied ?? false, handleCopy };
}
