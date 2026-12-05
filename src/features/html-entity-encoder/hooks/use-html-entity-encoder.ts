import { useState, useMemo, useCallback } from 'react';
import { HtmlEntityOptions } from '../types';
import { encodeHtmlEntities, decodeHtmlEntities, calculateStats } from '../lib/html-entity-utils';
import { DEFAULT_OPTIONS } from '../constants';

export function useHtmlEntityEncoder() {
    const [options, setOptions] = useState<HtmlEntityOptions>(DEFAULT_OPTIONS);

    // Input is empty on the server render, so the DOM-based decoder only runs in the browser.
    const output = useMemo(() => {
        if (!options.input) return '';
        return options.mode === 'encode'
            ? encodeHtmlEntities(options.input, options.encodeNonAscii)
            : decodeHtmlEntities(options.input);
    }, [options]);

    const stats = useMemo(
        () => (output ? calculateStats(options.input, output, options.mode) : null),
        [options.input, options.mode, output],
    );

    const updateOption = useCallback(<K extends keyof HtmlEntityOptions>(key: K, value: HtmlEntityOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
    }, []);

    const reset = useCallback(() => {
        setOptions((prev) => ({ ...DEFAULT_OPTIONS, mode: prev.mode }));
    }, []);

    return { options, output, stats, updateOption, reset };
}
