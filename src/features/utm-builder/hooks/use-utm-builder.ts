'use client';

import { useCallback, useMemo, useState } from 'react';
import { UTMParams, UTMState } from '../types';
import { buildUtmUrl, getDefaultParams, toQueryOnly } from '../lib/utm-utils';

export function useUtmBuilder() {
    const [state, setState] = useState<UTMState>({
        baseUrl: '',
        params: getDefaultParams(),
    });

    const fullUrl = useMemo(() => buildUtmUrl(state.baseUrl, state.params), [state.baseUrl, state.params]);

    const queryString = useMemo(() => toQueryOnly(state.params), [state.params]);

    const updateBaseUrl = useCallback((value: string) => {
        setState((prev) => ({
            ...prev,
            baseUrl: value,
        }));
    }, []);

    const updateParam = useCallback((field: keyof UTMParams, value: string) => {
        setState((prev) => ({
            ...prev,
            params: {
                ...prev.params,
                [field]: value,
            },
        }));
    }, []);

    const applyPreset = useCallback((preset: Partial<UTMParams>) => {
        setState((prev) => ({
            ...prev,
            params: {
                ...prev.params,
                ...preset,
            },
        }));
    }, []);

    const reset = useCallback(() => {
        setState({
            baseUrl: '',
            params: getDefaultParams(),
        });
    }, []);

    const download = useCallback(() => {
        if (!fullUrl) return;

        const lines = [
            `Base URL: ${state.baseUrl.trim()}`,
            `Generated URL: ${fullUrl}`,
            '',
            'UTM Parameters (URL encoded):',
            ...queryString.split('&'),
        ];

        const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');

        anchor.href = url;
        anchor.download = 'utm-url.txt';
        anchor.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, [fullUrl, queryString, state.baseUrl]);

    return {
        state,
        fullUrl,
        queryString,
        updateBaseUrl,
        updateParam,
        applyPreset,
        reset,
        download,
    };
}
