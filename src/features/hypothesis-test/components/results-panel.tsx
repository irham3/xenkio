'use client';

import { Badge } from '@/components/ui/badge';
import { WarningCircle, CheckCircle, XCircle, CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { fmt } from '../lib/input';
import type { HypothesisTestResult } from '../types';
import { DescStats } from './desc-stats';

interface ResultsPanelProps {
    result: HypothesisTestResult;
    showDesc: boolean;
    onToggleDesc: () => void;
}

export function ResultsPanel({ result, showDesc, onToggleDesc }: ResultsPanelProps) {
    return (
        <div className="panel p-5 space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-lg font-semibold text-ink">{result.testName}</h2>
                    <div className="mt-1 flex flex-wrap gap-2 text-sm text-gray-600">
                        <span>
                            <strong>H₀:</strong> {result.h0}
                        </span>
                        <span className="text-gray-300">|</span>
                        <span>
                            <strong>H₁:</strong> {result.h1}
                        </span>
                    </div>
                </div>
                <Badge
                    className={`text-sm px-3 py-1 flex items-center gap-1.5 ${
                        result.reject
                            ? 'bg-primary-100 text-primary-800 border-primary-200'
                            : 'bg-gray-100 text-ink border-gray-300'
                    }`}
                    variant="outline"
                >
                    {result.reject ? (
                        <XCircle className="w-3.5 h-3.5" weight="duotone" />
                    ) : (
                        <CheckCircle className="w-3.5 h-3.5" weight="duotone" />
                    )}
                    {result.reject ? 'Reject H₀' : 'Fail to reject H₀'}
                </Badge>
            </div>

            {/* Key stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {[
                    { label: `Test statistic (${result.statisticLabel})`, value: fmt(result.statistic) },
                    ...(result.df !== undefined
                        ? [
                              {
                                  label: 'Degrees of freedom (df)',
                                  value:
                                      result.dfw !== undefined
                                          ? `${result.df}, ${result.dfw}`
                                          : Number.isInteger(result.df)
                                            ? String(result.df)
                                            : fmt(result.df, 2),
                              },
                          ]
                        : []),
                    { label: 'p-value', value: fmt(result.pValue) },
                    { label: `α`, value: String(result.alpha) },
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
                ].map((item) => (
                    <div key={item.label} className="bg-gray-50 rounded-xl p-3">
                        <div className="text-xs text-gray-600 mb-0.5">{item.label}</div>
                        <div className="font-semibold text-ink text-base break-words">{item.value}</div>
                    </div>
                ))}
            </div>

            {result.warnings?.map((warning) => (
                <div
                    key={warning}
                    className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800"
                >
                    <WarningCircle className="w-4 h-4 mt-0.5 shrink-0" weight="duotone" />
                    <span>{warning}</span>
                </div>
            ))}

            {/* Expected counts */}
            {result.expected && (
                <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Expected counts</h3>
                    <div className="overflow-x-auto">
                        <table className="text-sm border-collapse">
                            <tbody>
                                {result.expected.map((row, i) => (
                                    <tr key={i}>
                                        {row.map((value, j) => (
                                            <td
                                                key={j}
                                                className="text-right px-3 py-2 text-gray-600 border border-gray-200"
                                            >
                                                {fmt(value, 2)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ANOVA table */}
            {result.ssb !== undefined && (
                <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">ANOVA table</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr className="bg-gray-50">
                                    {['Source', 'SS', 'df', 'MS', 'F'].map((h) => (
                                        <th
                                            key={h}
                                            className="text-left px-3 py-2 font-semibold text-gray-600 border border-gray-200"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="px-3 py-2 font-medium border border-gray-200">Between groups</td>
                                    <td className="px-3 py-2 border border-gray-200">{fmt(result.ssb!)}</td>
                                    <td className="px-3 py-2 border border-gray-200">{result.dfb}</td>
                                    <td className="px-3 py-2 border border-gray-200">{fmt(result.msb!)}</td>
                                    <td className="px-3 py-2 font-semibold border border-gray-200">
                                        {fmt(result.statistic)}
                                    </td>
                                </tr>
                                <tr className="bg-gray-50/50">
                                    <td className="px-3 py-2 font-medium border border-gray-200">Within groups</td>
                                    <td className="px-3 py-2 border border-gray-200">{fmt(result.ssw!)}</td>
                                    <td className="px-3 py-2 border border-gray-200">{result.dfw}</td>
                                    <td className="px-3 py-2 border border-gray-200">{fmt(result.msw!)}</td>
                                    <td className="px-3 py-2 border border-gray-200">—</td>
                                </tr>
                                <tr>
                                    <td className="px-3 py-2 font-semibold border border-gray-200">Total</td>
                                    <td className="px-3 py-2 border border-gray-200">{fmt(result.sst!)}</td>
                                    <td className="px-3 py-2 border border-gray-200">{result.dfb! + result.dfw!}</td>
                                    <td className="px-3 py-2 border border-gray-200">—</td>
                                    <td className="px-3 py-2 border border-gray-200">—</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Descriptive stats */}
            {result.descriptive && result.descriptive.length > 0 && (
                <div>
                    <button
                        onClick={onToggleDesc}
                        className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-ink"
                    >
                        {showDesc ? (
                            <CaretUp className="w-4 h-4" weight="duotone" />
                        ) : (
                            <CaretDown className="w-4 h-4" weight="duotone" />
                        )}
                        Descriptive statistics
                    </button>
                    {showDesc && (
                        <div className="mt-2">
                            <DescStats
                                stats={result.descriptive}
                                labels={result.groupLabels ?? result.descriptive.map((_, i) => `Group ${i + 1}`)}
                            />
                        </div>
                    )}
                </div>
            )}

            {/* Conclusion */}
            <div
                className={`flex items-start gap-3 rounded-xl p-4 ${result.reject ? 'bg-primary-50 border border-primary-200' : 'bg-gray-50 border border-gray-200'}`}
            >
                {result.reject ? (
                    <XCircle className="w-5 h-5 text-primary-700 shrink-0 mt-0.5" weight="duotone" />
                ) : (
                    <CheckCircle className="w-5 h-5 text-gray-600 shrink-0 mt-0.5" weight="duotone" />
                )}
                <p className={`text-sm ${result.reject ? 'text-primary-800' : 'text-ink'}`}>{result.conclusion}</p>
            </div>
        </div>
    );
}
