'use client';

import { useEffect } from 'react';

/** Overrides the tab title while `title` is set, then restores the page's own title. */
export function useDocumentTitle(title: string | null): void {
    useEffect(() => {
        if (title === null) return;
        const previous = document.title;
        document.title = title;
        return () => {
            document.title = previous;
        };
    }, [title]);
}
