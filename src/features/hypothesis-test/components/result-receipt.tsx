'use client';

import { Receipt } from '@/components/tools/worksheet';
import { fmt } from '../lib/input';
import type { HypothesisTestResult } from '../types';

export function ResultReceipt({ result }: { result: HypothesisTestResult | null }) {
    if (!result) {
        return (
            <Receipt label="Verdict" value="?">
                <p>Enter your data and press Calculate</p>
            </Receipt>
        );
    }

    const df =
        result.dfw !== undefined
            ? `${result.df}, ${result.dfw}`
            : Number.isInteger(result.df)
              ? String(result.df)
              : fmt(result.df ?? 0, 2);

    return (
        <Receipt
            label={result.testName}
            value={result.reject ? 'Reject H₀' : 'Fail to reject H₀'}
            rows={[
                { label: `Test statistic (${result.statisticLabel})`, value: fmt(result.statistic) },
                ...(result.df !== undefined ? [{ label: 'Degrees of freedom (df)', value: df }] : []),
                { label: 'p-value', value: fmt(result.pValue) },
                { label: 'α', value: String(result.alpha) },
                ...(result.criticalValue !== undefined
                    ? [{ label: 'Critical value', value: result.criticalValueLabel ?? fmt(result.criticalValue) }]
                    : []),
                ...(result.r !== undefined ? [{ label: 'r (Pearson)', value: fmt(result.r) }] : []),
                ...(result.r2 !== undefined ? [{ label: 'r² (coefficient)', value: fmt(result.r2) }] : []),
                ...(result.effect ? [{ label: result.effect.label, value: fmt(result.effect.value) }] : []),
                ...(result.interval
                    ? [
                          {
                              label: result.interval.label,
                              value: `${fmt(result.interval.low)} to ${fmt(result.interval.high)}`,
                          },
                      ]
                    : []),
            ]}
        >
            <p>{result.conclusion}</p>
            <p className="mt-3">H₀: {result.h0}</p>
            <p>H₁: {result.h1}</p>
            {result.warnings?.map((warning) => (
                <p key={warning} className="mt-3 bg-[#ffe08a] px-3 py-2">
                    {warning}
                </p>
            ))}
        </Receipt>
    );
}
