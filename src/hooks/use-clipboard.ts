import { useCallback } from 'react';
import { useFlash } from './use-flash';

/**
 * Hook for copying text to clipboard with feedback
 */
export function useClipboard(timeout = 2000) {
    const [copied, flashCopied, clearCopied] = useFlash<true>(timeout);

    const copy = useCallback(
        async (text: string) => {
            if (!navigator?.clipboard) {
                console.warn('Clipboard not supported');
                return false;
            }

            try {
                await navigator.clipboard.writeText(text);
                flashCopied(true);
                return true;
            } catch (error) {
                console.error('Failed to copy to clipboard:', error);
                clearCopied();
                return false;
            }
        },
        [flashCopied, clearCopied],
    );

    return { isCopied: copied ?? false, copy, reset: clearCopied };
}
