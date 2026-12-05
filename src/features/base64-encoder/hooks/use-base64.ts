import { useState, useCallback } from 'react';
import { Base64Options, Base64Result, Base64Mode } from '../types';
import { encodeBytes, processBase64 } from '../lib/base64-utils';
import { DEFAULT_OPTIONS, MAX_FILE_BYTES } from '../constants';

export function useBase64() {
    const [options, setOptions] = useState<Base64Options>(DEFAULT_OPTIONS);
    const [result, setResult] = useState<Base64Result | null>(null);

    const process = useCallback(() => {
        setResult(options.input ? processBase64(options) : null);
    }, [options]);

    const updateOption = useCallback(<K extends keyof Base64Options>(key: K, value: Base64Options[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
        // A shown result must never belong to different input or settings.
        setResult(null);
    }, []);

    const encodeFile = useCallback(
        async (file: File) => {
            const failed = { output: '', mode: 'encode' as const, inputLength: file.size, outputLength: 0 };
            if (file.size > MAX_FILE_BYTES) {
                setResult({ ...failed, error: 'The file is larger than 5 MB.' });
                return;
            }
            try {
                const output = encodeBytes(new Uint8Array(await file.arrayBuffer()), options.urlSafe);
                setResult({ ...failed, output, outputLength: output.length });
            } catch {
                setResult({ ...failed, error: 'The file could not be read.' });
            }
        },
        [options.urlSafe],
    );

    const swapInputOutput = useCallback(() => {
        if (result?.output && !result.error) {
            const newMode: Base64Mode = result.mode === 'encode' ? 'decode' : 'encode';
            setOptions((prev) => ({ ...prev, mode: newMode, input: result.output }));
            setResult(null);
        }
    }, [result]);

    const clear = useCallback(() => {
        setOptions((prev) => ({ ...prev, input: '' }));
        setResult(null);
    }, []);

    return {
        options,
        result,
        updateOption,
        process,
        encodeFile,
        swapInputOutput,
        clear,
    };
}
