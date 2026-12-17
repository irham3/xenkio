'use client';

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';

/** The section of My desk that lists every download. */
export const DOWNLOADS_SECTION_ID = 'downloads';

export const MODELS_PANEL_ID = 'tool-models';

interface ModelsContextValue {
    /** Every download a part of this tool page asked about, each once. */
    ids: string[];
    /** The person's own choice; null follows whether anything still has to be downloaded. */
    choice: boolean | null;
    setChoice: (open: boolean) => void;
    register: (token: string, ids: string[]) => () => void;
}

const ModelsContext = createContext<ModelsContextValue | null>(null);

/** Wraps a tool page: the Models panel at its top lists what the tool's parts register. */
export function ModelsProvider({ children }: { children: React.ReactNode }) {
    const [registered, setRegistered] = useState<Record<string, string[]>>({});
    const [choice, setChoice] = useState<boolean | null>(null);

    const register = useCallback((token: string, ids: string[]) => {
        setRegistered((current) => ({ ...current, [token]: ids }));
        return () =>
            setRegistered((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== token)));
    }, []);

    const value = useMemo<ModelsContextValue>(
        () => ({ ids: [...new Set(Object.values(registered).flat())], choice, setChoice, register }),
        [registered, choice, register],
    );

    return <ModelsContext.Provider value={value}>{children}</ModelsContext.Provider>;
}

/** Null outside a tool page (My desk), where every download is listed in full. */
export const useModelsPanel = () => useContext(ModelsContext);

/** Tells the Models panel of the page that this part of the tool uses these downloads. */
export function useRegisterModels(ids: string[]) {
    const panel = useModelsPanel();
    const register = panel?.register;
    const token = useId();
    const key = ids.join(' ');

    useEffect(() => {
        return register?.(token, key.split(' '));
    }, [register, token, key]);
}

/** Opens the panel at the top of the page and brings it into view. */
export function openModelsPanel(panel: ModelsContextValue) {
    panel.setChoice(true);
    const element = document.getElementById(MODELS_PANEL_ID);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    element?.querySelector('button')?.focus({ preventScroll: true });
}
