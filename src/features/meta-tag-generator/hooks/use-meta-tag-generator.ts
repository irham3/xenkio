'use client';

import { useState, useCallback, useMemo } from 'react';
import { MetaTagConfig } from '../types';
import {
    getDefaultConfig,
    configToMetaTags,
} from '../lib/meta-tag-utils';

export function useMetaTagGenerator() {
    const [config, setConfig] = useState<MetaTagConfig>(getDefaultConfig());

    const output = useMemo(() => configToMetaTags(config), [config]);

    const updateField = useCallback(<K extends keyof MetaTagConfig>(field: K, value: MetaTagConfig[K]) => {
        setConfig(prev => ({ ...prev, [field]: value }));
    }, []);

    const applyPreset = useCallback((presetConfig: Partial<MetaTagConfig>) => {
        setConfig(prev => ({ ...prev, ...presetConfig }));
    }, []);

    const resetConfig = useCallback(() => {
        setConfig(getDefaultConfig());
    }, []);

    const downloadFile = useCallback(() => {
        const blob = new Blob([output], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'meta-tags.html';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, [output]);

    return {
        config,
        output,
        updateField,
        applyPreset,
        resetConfig,
        downloadFile,
    };
}
