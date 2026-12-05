import { useState, useCallback, useMemo, useDeferredValue } from 'react';
import { MorseOptions, MorseResult } from '../types';
import { processMorse } from '../lib/morse-utils';
import { DEFAULT_OPTIONS } from '../constants';

export function useMorse() {
    const [options, setOptions] = useState<MorseOptions>(DEFAULT_OPTIONS);
    const deferredOptions = useDeferredValue(options);

    const result = useMemo<MorseResult | null>(
        () => (deferredOptions.input.trim() ? processMorse(deferredOptions) : null),
        [deferredOptions],
    );

    const updateOption = useCallback(<K extends keyof MorseOptions>(key: K, value: MorseOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
    }, []);

    const swapInputOutput = useCallback(() => {
        if (result?.output && !result.error) {
            setOptions((prev) => ({
                mode: prev.mode === 'encode' ? 'decode' : 'encode',
                input: result.output,
            }));
        }
    }, [result]);

    const clear = useCallback(() => {
        setOptions((prev) => ({ ...prev, input: '' }));
    }, []);

    return {
        options,
        result,
        updateOption,
        swapInputOutput,
        clear,
    };
}
