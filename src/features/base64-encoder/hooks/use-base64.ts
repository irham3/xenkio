import { useState, useCallback } from 'react';
import { Base64Options, Base64Result, Base64Mode } from '../types';
import { encodeBlob, processBase64 } from '../lib/base64-utils';
import { DEFAULT_OPTIONS, PREVIEW_CHARS } from '../constants';

export function useBase64() {
    const [options, setOptions] = useState<Base64Options>(DEFAULT_OPTIONS);
    const [result, setResult] = useState<Base64Result | null>(null);
    const [isEncoding, setIsEncoding] = useState(false);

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
            setIsEncoding(true);
            try {
                const encoded = await encodeBlob(file, options.urlSafe);
                const preview = await encoded.slice(0, PREVIEW_CHARS).text();
                setResult({
                    ...failed,
                    output: preview,
                    outputLength: encoded.size,
                    fullOutput: encoded.size > PREVIEW_CHARS ? encoded : undefined,
                });
            } catch {
                setResult({ ...failed, error: 'The file could not be read.' });
            } finally {
                setIsEncoding(false);
            }
        },
        [options.urlSafe],
    );

    const swapInputOutput = useCallback(() => {
        if (result?.output && !result.error && !result.fullOutput) {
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
        isEncoding,
        updateOption,
        process,
        encodeFile,
        swapInputOutput,
        clear,
    };
}
