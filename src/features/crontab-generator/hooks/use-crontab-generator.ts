'use client';

import { useState, useCallback, useMemo, useSyncExternalStore } from 'react';
import { CronConfig, CronFieldType, CronField } from '../types';
import { getDefaultConfig, configToExpression, expressionToConfig } from '../lib/cron-utils';
import { describeCron, nextExecutions as findNextExecutions, parseCron } from '../lib/cron-parser';

export type CrontabMode = 'generator' | 'parser';

const subscribeNever = () => () => {};

export function useCrontabGenerator() {
    const [mode, setMode] = useState<CrontabMode>('generator');
    const [config, setConfig] = useState<CronConfig>(getDefaultConfig());
    const [parserInput, setParserInput] = useState('');

    const [isUtc, setIsUtc] = useState(false);
    // Run times depend on the visitor's clock, so they are left out of the static render.
    const isClient = useSyncExternalStore(
        subscribeNever,
        () => true,
        () => false,
    );

    const generatedExpression = useMemo(() => configToExpression(config), [config]);
    const currentExpression = mode === 'generator' ? generatedExpression : parserInput;

    const humanReadable = useMemo(() => describeCron(currentExpression), [currentExpression]);

    const nextExecutions = useMemo(
        () => (isClient ? findNextExecutions(currentExpression, 5, new Date(), isUtc) : []),
        [isClient, currentExpression, isUtc],
    );

    const isValid = useMemo(() => {
        const trimmed = currentExpression.trim();
        return trimmed === '' || trimmed.toLowerCase() === '@reboot' || parseCron(trimmed) !== null;
    }, [currentExpression]);

    const updateField = useCallback((fieldType: CronFieldType, field: CronField) => {
        setConfig((prev) => ({ ...prev, [fieldType]: field }));
    }, []);

    const applyPreset = useCallback((expression: string) => {
        const parsed = expressionToConfig(expression);
        if (parsed) {
            setConfig(parsed);
        }
    }, []);

    const resetConfig = useCallback(() => {
        setConfig(getDefaultConfig());
    }, []);

    const handleSetMode = useCallback((newMode: CrontabMode) => {
        setMode(newMode);
        if (newMode === 'generator') {
            setParserInput('');
        }
    }, []);

    return {
        mode,
        setMode: handleSetMode,
        config,
        parserInput,
        setParserInput,
        generatedExpression,
        humanReadable,
        nextExecutions,
        isUtc,
        setIsUtc,
        isValid,
        currentExpression,
        updateField,
        applyPreset,
        resetConfig,
    };
}
