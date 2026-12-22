'use client';

import { Blank, BlankSelect, Sentence } from '@/components/tools/worksheet';
import { ALTERNATIVES } from '../constants';
import { TEST_CATEGORIES } from '../hooks/use-hypothesis-test';
import { getTestFlags } from '../lib/test-flags';
import type { HypothesisTestConfig } from '../types';

const ALTERNATIVE_LABELS = {
    'two-tailed': 'two-tailed (≠)',
    'right-tailed': 'right-tailed (>)',
    'left-tailed': 'left-tailed (<)',
};

interface SettingsPanelProps {
    config: HypothesisTestConfig;
    updateConfig: (patch: Partial<HypothesisTestConfig>) => void;
}

/** Which test, and how strict, written as one sentence. */
export function SettingsPanel({ config, updateConfig }: SettingsPanelProps) {
    const { testType } = config;
    const { needsMu0, needsSigma, needsPooled, needsAlt } = getTestFlags(testType);
    const tests = TEST_CATEGORIES.flatMap((category) => category.tests);
    const chosen = tests.find((test) => test.id === testType);

    const number = (label: string, key: 'mu0' | 'sigma' | 'sigma2') => (
        <Blank
            id={key === 'sigma' && testType === 'two-sample-z' ? 'sigma1' : key}
            aria-label={label}
            placeholder="?"
            value={config[key]}
            onChange={(value) => updateConfig({ [key]: value })}
        />
    );

    return (
        <div>
            <Sentence>
                Run{' '}
                <BlankSelect
                    aria-label="Hypothesis test type"
                    value={testType}
                    onChange={(event) => {
                        const next = tests.find((test) => test.id === event.target.value);
                        if (next) updateConfig({ testType: next.id });
                    }}
                >
                    {TEST_CATEGORIES.map((category) => (
                        <optgroup key={category.label} label={category.label}>
                            {category.tests.map((test) => (
                                <option key={test.id} value={test.id}>
                                    {test.label}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </BlankSelect>{' '}
                at a significance level of{' '}
                <BlankSelect
                    aria-label="Significance level (α)"
                    value={String(config.alpha)}
                    onChange={(event) => updateConfig({ alpha: parseFloat(event.target.value) })}
                >
                    <option value="0.01">0.01</option>
                    <option value="0.05">0.05</option>
                    <option value="0.1">0.10</option>
                </BlankSelect>
                {needsAlt && (
                    <>
                        ,{' '}
                        <BlankSelect
                            aria-label="Alternative hypothesis (H₁)"
                            value={config.alternative}
                            onChange={(event) => {
                                const alternative = ALTERNATIVES.find((a) => a === event.target.value);
                                if (alternative) updateConfig({ alternative });
                            }}
                        >
                            {ALTERNATIVES.map((alternative) => (
                                <option key={alternative} value={alternative}>
                                    {ALTERNATIVE_LABELS[alternative]}
                                </option>
                            ))}
                        </BlankSelect>
                    </>
                )}
                {needsMu0 && <>, against a mean μ₀ of {number('Hypothesized value (μ₀)', 'mu0')}</>}
                {needsSigma && testType === 'one-sample-z' && (
                    <>, with a population SD σ of {number('Population standard deviation (σ)', 'sigma')}</>
                )}
                {testType === 'two-sample-z' && (
                    <>
                        , with σ₁ of {number('σ₁, group 1 population', 'sigma')} and σ₂ of{' '}
                        {number('σ₂, group 2 population', 'sigma2')}
                    </>
                )}
            </Sentence>
            {chosen && <p className="mt-1 text-gray-600">{chosen.description}</p>}
            {needsPooled && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <input
                        id="pooled"
                        type="checkbox"
                        checked={config.pooled}
                        onChange={(event) => updateConfig({ pooled: event.target.checked })}
                        className="size-[1.125rem] accent-primary"
                    />
                    Pooled variance (assume equal variances)
                </label>
            )}
        </div>
    );
}
