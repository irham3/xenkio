'use client';

import { useCallback, useMemo } from 'react';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';
import { cleanSlugs, FAVORITES_KEY, pushRecent, RECENT_KEY, toggleFavorite } from '@/lib/saved-tools';
import { useLocalStorage } from './use-local-storage';

const VALID_SLUGS: ReadonlySet<string> = new Set(TOOLS.map(toolSlug));

/** Favorite and recently used tools, kept only in this browser. Empty on the server and on first paint. */
export function useSavedTools() {
    const [storedFavorites, setFavorites] = useLocalStorage<string[]>(FAVORITES_KEY, []);
    const [storedRecent, setRecent] = useLocalStorage<string[]>(RECENT_KEY, []);
    const favorites = useMemo(() => cleanSlugs(storedFavorites, VALID_SLUGS), [storedFavorites]);
    const recent = useMemo(() => cleanSlugs(storedRecent, VALID_SLUGS), [storedRecent]);

    const toggle = useCallback(
        (slug: string) => setFavorites((current) => toggleFavorite(cleanSlugs(current, VALID_SLUGS), slug)),
        [setFavorites],
    );
    const recordVisit = useCallback(
        (slug: string) => setRecent((current) => pushRecent(cleanSlugs(current, VALID_SLUGS), slug)),
        [setRecent],
    );

    return { favorites, recent, toggleFavorite: toggle, recordVisit };
}
