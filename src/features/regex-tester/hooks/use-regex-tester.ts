import { useState, useCallback, useEffect } from 'react';
import type { RegexOptions, RegexFlags, RegexResult } from '../types';
import { buildFlagsString, failedResult } from '../lib/regex-utils';
import { DEFAULT_FLAGS } from '../constants';

const DEBOUNCE_MS = 200;
const TIMEOUT_MS = 3000;

const INITIAL_OPTIONS: RegexOptions = {
    pattern: '',
    testText: '',
    flags: DEFAULT_FLAGS,
    replacement: null,
};

/**
 * Hook for managing regex tester state. Matching runs live in a Web Worker that is
 * terminated after a timeout, so catastrophic backtracking cannot freeze the page.
 *
 * `result` belongs to `evaluatedText`, which lags behind the input while `isProcessing`.
 */
export function useRegexTester() {
    const [options, setOptions] = useState<RegexOptions>(INITIAL_OPTIONS);
    const [outcome, setOutcome] = useState<{ options: RegexOptions; result: RegexResult } | null>(null);

    const flagsString = buildFlagsString(options.flags);

    useEffect(() => {
        if (!options.pattern) return;

        let worker: Worker | undefined;
        let timeout: ReturnType<typeof setTimeout> | undefined;

        const stop = () => {
            clearTimeout(timeout);
            worker?.terminate();
        };
        const finish = (result: RegexResult) => {
            stop();
            setOutcome({ options, result });
        };

        const debounce = setTimeout(() => {
            worker = new Worker(new URL('../workers/regex.worker.ts', import.meta.url));
            worker.onmessage = (e: MessageEvent<RegexResult>) => finish(e.data);
            worker.onerror = () => finish(failedResult('The regex could not be run'));
            timeout = setTimeout(
                () =>
                    finish(
                        failedResult(
                            `Stopped after ${TIMEOUT_MS / 1000} seconds. The pattern may cause catastrophic backtracking.`,
                        ),
                    ),
                TIMEOUT_MS,
            );
            worker.postMessage(options);
        }, DEBOUNCE_MS);

        return () => {
            clearTimeout(debounce);
            stop();
        };
    }, [options]);

    const updatePattern = useCallback((pattern: string) => {
        setOptions((prev) => ({ ...prev, pattern }));
    }, []);

    const updateTestText = useCallback((testText: string) => {
        setOptions((prev) => ({ ...prev, testText }));
    }, []);

    const updateReplacement = useCallback((replacement: string | null) => {
        setOptions((prev) => ({ ...prev, replacement }));
    }, []);

    const updateFlag = useCallback((flag: keyof RegexFlags, value: boolean) => {
        setOptions((prev) => ({
            ...prev,
            flags: { ...prev.flags, [flag]: value },
        }));
    }, []);

    const clearAll = useCallback(() => {
        setOptions(INITIAL_OPTIONS);
        setOutcome(null);
    }, []);

    const active = options.pattern ? outcome : null;

    return {
        options,
        result: active?.result ?? null,
        evaluatedText: active?.options.testText ?? '',
        flagsString,
        isProcessing: options.pattern !== '' && outcome?.options !== options,
        updatePattern,
        updateTestText,
        updateReplacement,
        updateFlag,
        clearAll,
    };
}
