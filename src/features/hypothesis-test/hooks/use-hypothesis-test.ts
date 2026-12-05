'use client';

import { useState, useCallback } from 'react';
import { TestType, HypothesisTestResult, HypothesisTestConfig } from '../types';
import {
    runOneSampleT,
    runTwoSampleT,
    runPairedT,
    runOneSampleZ,
    runTwoSampleZ,
    runChiSquareGoodness,
    runChiSquareIndependence,
    runOneWayAnova,
    runPearsonCorrelation,
} from '../lib/stats-utils';
import {
    parseNumbers,
    parseList,
    parseGroups,
    parsePairs,
    parseTwoGroups,
    parseTable,
    parseSetting,
} from '../lib/parse';

export interface HypothesisTestState {
    config: HypothesisTestConfig;
    // Data inputs (raw text for each slot)
    data1: string;
    data2: string;
    paired1: string;
    paired2: string;
    observedInput: string;
    expectedInput: string;
    contingencyInput: string;
    anovaInput: string;
    // Result
    result: HypothesisTestResult | null;
    error: string | null;
}

const DEFAULT_CONFIG: HypothesisTestConfig = {
    testType: 'one-sample-t',
    alpha: 0.05,
    alternative: 'two-tailed',
    mu0: '0',
    sigma: '1',
    sigma2: '1',
    pooled: false,
};

const INITIAL_STATE: HypothesisTestState = {
    config: DEFAULT_CONFIG,
    data1: '',
    data2: '',
    paired1: '',
    paired2: '',
    observedInput: '',
    expectedInput: '',
    contingencyInput: '',
    anovaInput: '',
    result: null,
    error: null,
};

export function useHypothesisTest() {
    const [state, setState] = useState<HypothesisTestState>(INITIAL_STATE);

    const updateConfig = useCallback(
        (patch: Partial<HypothesisTestConfig>) =>
            setState((s) => ({ ...s, config: { ...s.config, ...patch }, result: null, error: null })),
        [],
    );

    const setField = useCallback(
        (field: Exclude<keyof HypothesisTestState, 'config' | 'result' | 'error'>, value: string) =>
            setState((s) => ({ ...s, [field]: value, result: null, error: null })),
        [],
    );

    const calculate = useCallback(() => {
        try {
            const { config, data1, data2, paired1, paired2 } = state;
            const { testType, alpha, alternative, pooled } = config;
            const mu0 = () => parseSetting(config.mu0, 'μ₀');
            const sigma = (text: string) => parseSetting(text, 'Population σ', true);
            const requireTwo = (...groups: number[][]) => {
                if (groups.some((g) => g.length < 2)) {
                    throw new Error('At least 2 data points per group are required.');
                }
            };

            let result: HypothesisTestResult;

            switch (testType) {
                case 'one-sample-t': {
                    const d = parseNumbers(data1);
                    requireTwo(d);
                    result = runOneSampleT(d, mu0(), alpha, alternative);
                    break;
                }
                case 'two-sample-t': {
                    const [g1, g2] = parseTwoGroups(data1, data2);
                    requireTwo(g1, g2);
                    result = runTwoSampleT(g1, g2, alpha, alternative, pooled);
                    break;
                }
                case 'paired-t': {
                    const [before, after] = parsePairs(paired1, paired2);
                    requireTwo(before, after);
                    result = runPairedT(before, after, alpha, alternative);
                    break;
                }
                case 'one-sample-z': {
                    const d = parseNumbers(data1);
                    requireTwo(d);
                    result = runOneSampleZ(d, mu0(), sigma(config.sigma), alpha, alternative);
                    break;
                }
                case 'two-sample-z': {
                    const [g1, g2] = parseTwoGroups(data1, data2);
                    requireTwo(g1, g2);
                    result = runTwoSampleZ(g1, g2, sigma(config.sigma), sigma(config.sigma2), alpha, alternative);
                    break;
                }
                case 'chi-square-goodness': {
                    result = runChiSquareGoodness(
                        parseList(state.observedInput),
                        parseList(state.expectedInput),
                        alpha,
                    );
                    break;
                }
                case 'chi-square-independence': {
                    result = runChiSquareIndependence(parseTable(state.contingencyInput), alpha);
                    break;
                }
                case 'one-way-anova': {
                    const groups = parseGroups(state.anovaInput);
                    if (groups.length < 2) throw new Error('At least 2 groups are required (one column per group).');
                    requireTwo(...groups);
                    result = runOneWayAnova(groups, alpha);
                    break;
                }
                case 'pearson-correlation': {
                    const [x, y] = parsePairs(paired1, paired2);
                    if (x.length < 3) throw new Error('At least 3 pairs of X and Y values are required.');
                    result = runPearsonCorrelation(x, y, alpha, alternative);
                    break;
                }
                default:
                    throw new Error('Unknown test type.');
            }

            setState((s) => ({ ...s, result, error: null }));
        } catch (e) {
            const message = e instanceof Error ? e.message : 'The test could not be calculated.';
            setState((s) => ({ ...s, result: null, error: message }));
        }
    }, [state]);

    const reset = useCallback(() => setState(INITIAL_STATE), []);

    return { state, updateConfig, setField, calculate, reset };
}

export type TestCategory = {
    label: string;
    tests: { id: TestType; label: string; description: string }[];
};

export const TEST_CATEGORIES: TestCategory[] = [
    {
        label: 't-Test',
        tests: [
            {
                id: 'one-sample-t',
                label: 'One-Sample t-Test',
                description: 'Compare sample mean with a hypothesized value',
            },
            { id: 'two-sample-t', label: 'Two-Sample t-Test', description: 'Compare means of two independent groups' },
            {
                id: 'paired-t',
                label: 'Paired t-Test',
                description: 'Compare two measurements on the same subject (before–after)',
            },
        ],
    },
    {
        label: 'Z-Test',
        tests: [
            { id: 'one-sample-z', label: 'One-Sample Z-Test', description: 'Test mean with known population variance' },
            {
                id: 'two-sample-z',
                label: 'Two-Sample Z-Test',
                description: 'Compare two means with known population variances',
            },
        ],
    },
    {
        label: 'Chi-Square',
        tests: [
            {
                id: 'chi-square-goodness',
                label: 'Chi-Square Goodness-of-Fit',
                description: 'Test if data distribution matches expectations',
            },
            {
                id: 'chi-square-independence',
                label: 'Chi-Square Test of Independence',
                description: 'Test relationship between two categorical variables',
            },
        ],
    },
    {
        label: 'ANOVA & Correlation',
        tests: [
            { id: 'one-way-anova', label: 'One-Way ANOVA', description: 'Compare means of three or more groups' },
            {
                id: 'pearson-correlation',
                label: 'Pearson Correlation',
                description: 'Test strength of linear relationship between two variables',
            },
        ],
    },
];
