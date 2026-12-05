import { useCallback, useRef, useState } from 'react';
import type { LoadedPdf } from '@/features/sign-pdf/placement';
import type { PageRef } from '../types';
import { extractRuns } from '../lib/runs';
import { findInRuns, type FindMatch } from '../lib/search';

const MAX_MATCHES = 500;

interface FindInput {
    sources: LoadedPdf[];
    refs: PageRef[];
    rotations: Record<number, number>;
    /** Brings the page with this key into view. */
    goTo: (pageKey: number) => void;
}

/** Search across every page of the open file. Text inside pictures is not searched. */
export function useFind({ sources, refs, rotations, goTo }: FindInput) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [matches, setMatches] = useState<FindMatch[]>([]);
    const [active, setActive] = useState(0);
    const [searching, setSearching] = useState(false);
    const latest = useRef(0);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const cache = useRef(new Map<string, ReturnType<typeof extractRuns>>());

    const search = useCallback(
        async (text: string) => {
            const id = ++latest.current;
            if (!text.trim()) {
                setMatches([]);
                setSearching(false);
                return;
            }
            setSearching(true);
            const found: FindMatch[] = [];
            for (const ref of refs) {
                if (ref.blank || found.length >= MAX_MATCHES) continue;
                const turn = rotations[ref.key] ?? 0;
                const id2 = `${ref.source}:${ref.index}:${turn}`;
                let runs = cache.current.get(id2);
                if (!runs) {
                    runs = sources[ref.source].doc
                        .getPage(ref.index + 1)
                        .then((page) => extractRuns(page, ref.key, turn));
                    cache.current.set(id2, runs);
                }
                found.push(...findInRuns(await runs.catch(() => []), text, ref.key));
                if (id !== latest.current) return;
            }
            setMatches(found);
            setActive(0);
            setSearching(false);
            if (found[0]) goTo(found[0].pageKey);
        },
        [refs, rotations, sources, goTo],
    );

    const step = useCallback(
        (delta: number) => {
            if (matches.length === 0) return;
            const next = (active + delta + matches.length) % matches.length;
            setActive(next);
            goTo(matches[next].pageKey);
        },
        [matches, active, goTo],
    );

    /** Typing starts a search once the user pauses. */
    const change = useCallback(
        (text: string) => {
            setQuery(text);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => void search(text), 300);
        },
        [search],
    );

    const show = useCallback(() => setOpen(true), []);
    const hide = useCallback(() => {
        latest.current++;
        clearTimeout(timer.current);
        setOpen(false);
        setMatches([]);
        setSearching(false);
    }, []);
    const reset = useCallback(() => {
        cache.current.clear();
        hide();
        setQuery('');
    }, [hide]);

    return {
        open,
        query,
        matches,
        active,
        searching,
        show,
        hide,
        reset,
        step,
        change,
        search,
    };
}
