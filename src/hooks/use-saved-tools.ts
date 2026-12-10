'use client';

import { useCallback, useMemo } from 'react';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';
import {
    cleanSlugs,
    FAVORITES_KEY,
    insertSlug,
    moveSlug,
    pushRecent,
    RECENT_KEY,
    REMEMBER_KEY,
    toggleFavorite,
} from '@/lib/saved-tools';
import { useLocalStorage } from './use-local-storage';

const VALID_SLUGS: ReadonlySet<string> = new Set(TOOLS.map(toolSlug));

function isRemembering() {
    try {
        return window.localStorage.getItem(REMEMBER_KEY) !== 'false';
    } catch {
        return false;
    }
}

/** Favorite and recently used tools, kept only in this browser. Empty on the server and on first paint. */
export function useSavedTools() {
    const [storedFavorites, setFavorites] = useLocalStorage<string[]>(FAVORITES_KEY, []);
    const [storedRecent, setRecent] = useLocalStorage<string[]>(RECENT_KEY, []);
    const [remember, setRememberFlag] = useLocalStorage<boolean>(REMEMBER_KEY, true);
    const favorites = useMemo(() => cleanSlugs(storedFavorites, VALID_SLUGS), [storedFavorites]);
    const recent = useMemo(() => cleanSlugs(storedRecent, VALID_SLUGS), [storedRecent]);

    const toggle = useCallback(
        (slug: string) => setFavorites((current) => toggleFavorite(cleanSlugs(current, VALID_SLUGS), slug)),
        [setFavorites],
    );
    const move = useCallback(
        (slug: string, step: -1 | 1) =>
            setFavorites((current) => moveSlug(cleanSlugs(current, VALID_SLUGS), slug, step)),
        [setFavorites],
    );
    const restoreFavorite = useCallback(
        (slug: string, index: number) =>
            setFavorites((current) => insertSlug(cleanSlugs(current, VALID_SLUGS), slug, index)),
        [setFavorites],
    );
    const recordVisit = useCallback(
        (slug: string) => {
            // Read at call time: the first effect runs before the stored choice reaches React state.
            if (!isRemembering()) return;
            setRecent((current) => pushRecent(cleanSlugs(current, VALID_SLUGS), slug));
        },
        [setRecent],
    );
    const setRemember = useCallback(
        (value: boolean) => {
            setRememberFlag(value);
            if (!value) setRecent([]);
        },
        [setRememberFlag, setRecent],
    );

    return {
        favorites,
        recent,
        remember,
        toggleFavorite: toggle,
        moveFavorite: move,
        restoreFavorite,
        recordVisit,
        setRecent,
        setRemember,
    };
}
