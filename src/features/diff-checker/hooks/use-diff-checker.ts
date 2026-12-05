import { useState, useCallback } from 'react';
import { DiffOptions, DiffResult, DiffType, DiffViewMode } from '../types';
import { computeDiff } from '../lib/diff-utils';
import { DEFAULT_OPTIONS } from '../constants';

export function useDiffChecker() {
    const [options, setOptions] = useState<DiffOptions>({
        originalText: '',
        modifiedText: '',
        diffType: DEFAULT_OPTIONS.diffType,
        ignoreCase: DEFAULT_OPTIONS.ignoreCase,
        ignoreWhitespace: DEFAULT_OPTIONS.ignoreWhitespace,
    });

    const [viewMode, setViewMode] = useState<DiffViewMode>(DEFAULT_OPTIONS.viewMode);
    const [result, setResult] = useState<DiffResult | null>(null);
    const [isComparing, setIsComparing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // A result no longer matching the inputs or options is discarded.
    const discardResult = () => {
        setResult(null);
        setError(null);
    };

    const compare = useCallback(() => {
        if (!options.originalText && !options.modifiedText) {
            setResult(null);
            return;
        }

        setIsComparing(true);
        setError(null);

        // Use setTimeout to allow UI to update before computation
        setTimeout(() => {
            try {
                const diffResult = computeDiff(options);
                setResult(diffResult);
            } catch (error) {
                setResult(null);
                setError(error instanceof Error ? error.message : 'Comparison failed');
            } finally {
                setIsComparing(false);
            }
        }, 10);
    }, [options]);

    const updateOption = <K extends keyof DiffOptions>(key: K, value: DiffOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
        discardResult();
    };

    const updateDiffType = (diffType: DiffType) => {
        setOptions((prev) => ({ ...prev, diffType }));
        discardResult();
    };

    const clearAll = useCallback(() => {
        setOptions({
            originalText: '',
            modifiedText: '',
            diffType: DEFAULT_OPTIONS.diffType,
            ignoreCase: DEFAULT_OPTIONS.ignoreCase,
            ignoreWhitespace: DEFAULT_OPTIONS.ignoreWhitespace,
        });
        setResult(null);
        setError(null);
    }, []);

    const swapTexts = useCallback(() => {
        setOptions((prev) => ({
            ...prev,
            originalText: prev.modifiedText,
            modifiedText: prev.originalText,
        }));
        setResult(null);
        setError(null);
    }, []);

    return {
        options,
        viewMode,
        result,
        error,
        isComparing,
        updateOption,
        updateDiffType,
        setViewMode,
        compare,
        clearAll,
        swapTexts,
    };
}
