import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { JsonFormatterOptions, JsonFormatterResult, JsonFormatterStats, JsonView } from '../types';
import { formatJson, minifyJson } from '../lib/json-utils';

const INITIAL: JsonFormatterOptions = { json: '', indentType: 'SPACE', indentSize: 2, sortKeys: false };

export function useJsonFormatter(view: JsonView) {
    const [options, setOptions] = useState(INITIAL);
    // Typing stays smooth on large input: the output catches up when the browser has time.
    const settled = useDeferredValue(options);

    const updateOption = useCallback(<K extends keyof JsonFormatterOptions>(key: K, value: JsonFormatterOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
    }, []);

    const result = useMemo((): JsonFormatterResult | null => {
        const { json, indentType, indentSize, sortKeys } = settled;
        if (!json.trim()) return null;
        try {
            const formatted =
                view === 'minify' ? minifyJson(json, sortKeys) : formatJson(json, indentType, indentSize, sortKeys);
            return { formatted, isValid: true };
        } catch (error) {
            return { formatted: '', isValid: false, error: error instanceof Error ? error.message : String(error) };
        }
    }, [settled, view]);

    const stats = useMemo(
        (): JsonFormatterStats | null =>
            result?.isValid
                ? {
                      originalSize: new Blob([settled.json]).size,
                      formattedSize: new Blob([result.formatted]).size,
                  }
                : null,
        [settled.json, result],
    );

    return { options, result, stats, updateOption };
}
