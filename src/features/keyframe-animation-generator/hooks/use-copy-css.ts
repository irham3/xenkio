'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';

export function useCopyCss(generatedCSS: string) {
    const [copied, setCopied] = useState(false);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(generatedCSS);
            setCopied(true);
            toast.success('CSS copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [generatedCSS]);

    return { copied, handleCopy };
}
