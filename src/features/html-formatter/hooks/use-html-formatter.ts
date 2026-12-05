import { useState, useCallback } from 'react';
import { HtmlFormatterOptions, HtmlFormatterResult, FormatStats } from '../types';
import { formatHtml, minifyHtml, calculateStats, isValidHtml } from '../lib/html-utils';
import { DEFAULT_OPTIONS } from '../constants';

export function useHtmlFormatter() {
    const [options, setOptions] = useState<HtmlFormatterOptions>(DEFAULT_OPTIONS);
    const [result, setResult] = useState<HtmlFormatterResult | null>(null);
    const [stats, setStats] = useState<FormatStats | null>(null);
    const [validationError, setValidationError] = useState<string | null>(null);

    const run = useCallback(
        (transform: (options: HtmlFormatterOptions) => HtmlFormatterResult) => {
            if (!options.html.trim()) {
                setResult(null);
                setStats(null);
                setValidationError(null);
                return;
            }

            try {
                setValidationError(isValidHtml(options.html).error ?? null);
                const next = transform(options);
                setResult(next);
                setStats(calculateStats(options.html, next.formatted));
            } catch (error) {
                setResult({
                    formatted: options.html,
                    originalSize: options.html.length,
                    formattedSize: options.html.length,
                    executionTime: 0,
                    error: error instanceof Error ? error.message : 'Formatting failed',
                });
                setStats(null);
            }
        },
        [options],
    );

    const format = useCallback(() => run(formatHtml), [run]);

    const minify = useCallback(() => {
        run(({ html }) => {
            const startTime = performance.now();
            const minified = minifyHtml(html);
            return {
                formatted: minified,
                originalSize: html.length,
                formattedSize: minified.length,
                executionTime: performance.now() - startTime,
            };
        });
    }, [run]);

    const updateOption = <K extends keyof HtmlFormatterOptions>(key: K, value: HtmlFormatterOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
    };

    const reset = useCallback(() => {
        setOptions(DEFAULT_OPTIONS);
        setResult(null);
        setStats(null);
        setValidationError(null);
    }, []);

    const loadSample = useCallback((sample: string) => {
        setOptions((prev) => ({ ...prev, html: sample }));
    }, []);

    return {
        options,
        result,
        stats,
        validationError,
        updateOption,
        format,
        minify,
        reset,
        loadSample,
    };
}
