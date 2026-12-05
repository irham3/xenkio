import { useState, useCallback, useRef } from 'react';
import type { SvgOptimizerResult } from '../types';
import { DEFAULT_PLUGINS } from '../constants';
import { containsSvgElement } from '../lib/svg-optimizer-utils';

const byteLength = (text: string) => new Blob([text]).size;

export function useSvgOptimizer() {
    const [svg, setSvg] = useState('');
    const [multipass, setMultipass] = useState(true);
    const [plugins, setPlugins] = useState(DEFAULT_PLUGINS);
    const [result, setResult] = useState<SvgOptimizerResult | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    // Bumped on every edit so a run started before it cannot publish a stale result.
    const runRef = useRef(0);

    const invalidate = useCallback(() => {
        runRef.current++;
        setResult(null);
        setIsProcessing(false);
    }, []);

    const optimize = async () => {
        if (!svg.trim()) return;
        const run = ++runRef.current;
        setIsProcessing(true);

        let next: SvgOptimizerResult;
        try {
            const svgo = await import('svgo/browser');
            // SVGO is synchronous; let the busy state paint first.
            await new Promise((resolve) => setTimeout(resolve, 30));
            const startTime = performance.now();
            const { data } = svgo.optimize(svg, {
                multipass,
                plugins: plugins.filter((p) => p.enabled).map((p) => p.name),
            });
            if (!containsSvgElement(data)) throw new Error('The input is not a complete SVG document.');
            next = {
                output: data,
                originalSize: byteLength(svg),
                resultSize: byteLength(data),
                executionTime: performance.now() - startTime,
            };
        } catch (error) {
            next = { error: error instanceof Error ? error.message : 'Optimization failed' };
        }

        if (run !== runRef.current) return;
        setResult(next);
        setIsProcessing(false);
    };

    const updateSvg = (value: string) => {
        setSvg(value);
        invalidate();
    };

    const togglePlugin = (name: string) => {
        setPlugins((prev) => prev.map((p) => (p.name === name ? { ...p, enabled: !p.enabled } : p)));
        invalidate();
    };

    const setAllPlugins = (enabled: boolean) => {
        setPlugins((prev) => prev.map((p) => ({ ...p, enabled })));
        invalidate();
    };

    const toggleMultipass = () => {
        setMultipass((value) => !value);
        invalidate();
    };

    const reset = () => {
        setSvg('');
        setMultipass(true);
        setPlugins(DEFAULT_PLUGINS);
        invalidate();
    };

    return {
        svg,
        multipass,
        plugins,
        result,
        isProcessing,
        optimize,
        updateSvg,
        togglePlugin,
        setAllPlugins,
        toggleMultipass,
        reset,
    };
}
