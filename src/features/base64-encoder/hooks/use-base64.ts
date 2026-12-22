import { useState, useCallback, useDeferredValue, useMemo } from 'react';
import { Base64Options, Base64Result, Base64Mode } from '../types';
import { encodeBlob, processBase64 } from '../lib/base64-utils';
import { DEFAULT_OPTIONS, PREVIEW_CHARS } from '../constants';

export function useBase64() {
    const [options, setOptions] = useState<Base64Options>(DEFAULT_OPTIONS);
    // An encoded file stands in for the text until the text or a setting changes.
    const [fileResult, setFileResult] = useState<Base64Result | null>(null);
    const [isEncoding, setIsEncoding] = useState(false);
    const settled = useDeferredValue(options);
    const textResult = useMemo(() => (settled.input ? processBase64(settled) : null), [settled]);
    const result = fileResult ?? (options.input ? textResult : null);

    const updateOption = useCallback(<K extends keyof Base64Options>(key: K, value: Base64Options[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
        setFileResult(null);
    }, []);

    const encodeFile = useCallback(
        async (file: File) => {
            const failed = { output: '', mode: 'encode' as const, inputLength: file.size, outputLength: 0 };
            setIsEncoding(true);
            try {
                const encoded = await encodeBlob(file, options.urlSafe);
                const preview = await encoded.slice(0, PREVIEW_CHARS).text();
                setFileResult({
                    ...failed,
                    output: preview,
                    outputLength: encoded.size,
                    fullOutput: encoded.size > PREVIEW_CHARS ? encoded : undefined,
                });
            } catch {
                setFileResult({ ...failed, error: 'The file could not be read.' });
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
            setFileResult(null);
        }
    }, [result]);

    const clear = useCallback(() => {
        setOptions((prev) => ({ ...prev, input: '' }));
        setFileResult(null);
    }, []);

    return {
        options,
        result,
        isEncoding,
        updateOption,
        encodeFile,
        swapInputOutput,
        clear,
    };
}
