'use client';

import { useState, useCallback } from 'react';
import { Info, CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { analyzeCode, type ComplexityResult } from '../lib/analyze';
import type { Complexity, ComplexityClass } from '../lib/growth';
import { COMMON_PATTERNS } from '../lib/patterns';

// ─── Types ───────────────────────────────────────────────────────────────────

interface ComplexityEntry {
    notation: ComplexityClass;
    name: string;
    example: string;
    color: string;
    rating: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const COMPLEXITY_TABLE: ComplexityEntry[] = [
    {
        notation: 'O(1)',
        name: 'Constant',
        example: 'Array access, hash lookup',
        color: 'bg-success-100 text-success-700',
        rating: 'Excellent',
    },
    {
        notation: 'O(log n)',
        name: 'Logarithmic',
        example: 'Binary search, balanced BST',
        color: 'bg-success-50 text-success-700',
        rating: 'Good',
    },
    {
        notation: 'O(n)',
        name: 'Linear',
        example: 'Linear search, single loop',
        color: 'bg-primary-100 text-primary-800',
        rating: 'Fair',
    },
    {
        notation: 'O(n log n)',
        name: 'Linearithmic',
        example: 'Merge sort, heap sort',
        color: 'bg-yellow-100 text-yellow-800',
        rating: 'Acceptable',
    },
    {
        notation: 'O(n²)',
        name: 'Quadratic',
        example: 'Bubble sort, nested loops',
        color: 'bg-orange-100 text-orange-800',
        rating: 'Poor',
    },
    {
        notation: 'O(n³)',
        name: 'Cubic',
        example: 'Triple nested loops, naive matrix mult.',
        color: 'bg-red-100 text-red-800',
        rating: 'Bad',
    },
    {
        notation: 'O(2ⁿ)',
        name: 'Exponential',
        example: 'Recursive Fibonacci, power set',
        color: 'bg-red-200 text-red-900',
        rating: 'Terrible',
    },
    {
        notation: 'O(n!)',
        name: 'Factorial',
        example: 'Permutations, travelling salesman (brute)',
        color: 'bg-red-300 text-red-950',
        rating: 'Worst',
    },
];

// ─── Badge ────────────────────────────────────────────────────────────────────

function ComplexityBadge({ complexity }: { complexity: Complexity }) {
    const entry = COMPLEXITY_TABLE.find((e) => e.notation === complexity.tier);
    const color = entry?.color ?? 'bg-gray-100 text-ink';
    return (
        <span className={cn('inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold font-mono', color)}>
            {complexity.label}
        </span>
    );
}

// ─── Bar Chart ───────────────────────────────────────────────────────────────

const BAR_WIDTHS: Record<Complexity['tier'], string> = {
    'O(1)': 'w-[4%]',
    'O(log n)': 'w-[10%]',
    'O(n)': 'w-[20%]',
    'O(n log n)': 'w-[32%]',
    'O(n²)': 'w-[50%]',
    'O(n³)': 'w-[70%]',
    'O(2ⁿ)': 'w-[88%]',
    'O(n!)': 'w-full',
    Unknown: 'w-0',
};

const BAR_COLORS: Record<Complexity['tier'], string> = {
    'O(1)': 'bg-success-500',
    'O(log n)': 'bg-success-600',
    'O(n)': 'bg-primary-500',
    'O(n log n)': 'bg-yellow-400',
    'O(n²)': 'bg-orange-500',
    'O(n³)': 'bg-red-500',
    'O(2ⁿ)': 'bg-red-700',
    'O(n!)': 'bg-red-900',
    Unknown: 'bg-gray-300',
};

function ComplexityBar({ complexity, label }: { complexity: Complexity; label: string }) {
    return (
        <div className="flex items-center gap-3 text-sm">
            <span className="w-16 text-gray-500 shrink-0">{label}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                <div
                    className={cn(
                        'h-full rounded-full transition duration-500',
                        BAR_WIDTHS[complexity.tier],
                        BAR_COLORS[complexity.tier],
                    )}
                />
            </div>
            <span className="font-mono text-xs text-gray-700 w-20 shrink-0">{complexity.label}</span>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function TimeComplexityCalculator() {
    const [code, setCode] = useState('');
    const [result, setResult] = useState<ComplexityResult | null>(null);
    const [showTable, setShowTable] = useState(false);
    const [selectedPattern, setSelectedPattern] = useState('');

    const handleAnalyze = useCallback(() => {
        if (!code.trim()) return;
        setResult(analyzeCode(code));
    }, [code]);

    const handlePatternSelect = useCallback((patternCode: string) => {
        setCode(patternCode);
        setResult(analyzeCode(patternCode));
        setSelectedPattern(patternCode);
    }, []);

    const timeEntry = result ? COMPLEXITY_TABLE.find((e) => e.notation === result.time.tier) : null;

    return (
        <div className="space-y-6">
            {/* Quick Patterns */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-3">Quick patterns</h2>
                <div className="flex flex-wrap gap-2">
                    {COMMON_PATTERNS.map((p) => (
                        <button
                            key={p.label}
                            onClick={() => handlePatternSelect(p.code)}
                            className={cn(
                                'px-3 min-h-11 py-1.5 rounded-full text-xs font-medium border transition-colors',
                                selectedPattern === p.code
                                    ? 'bg-primary-600 text-white border-primary-600'
                                    : 'bg-white text-gray-700 border-gray-200 hover:border-primary-400 hover:text-primary-600',
                            )}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Code Input */}
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
                <label className="block text-sm font-semibold text-gray-700">Paste your code or pseudocode</label>
                <textarea
                    value={code}
                    onChange={(e) => {
                        setCode(e.target.value);
                        setResult(null);
                        setSelectedPattern('');
                    }}
                    aria-label="Code or pseudocode"
                    placeholder={`// Example:\nfor (let i = 0; i < n; i++) {\n  for (let j = 0; j < n; j++) {\n    // O(n²)\n  }\n}`}
                    className="w-full h-48 font-mono text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-ink placeholder-gray-400"
                    spellCheck={false}
                />
                <button
                    onClick={handleAnalyze}
                    disabled={!code.trim()}
                    className="w-full py-2.5 rounded-full bg-ink text-white text-sm font-semibold hover:bg-primary-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                    Analyze complexity
                </button>
            </div>

            {/* Result */}
            {result && (
                <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
                    <div className="space-y-1">
                        <h2 className="text-sm font-semibold text-gray-700">Analysis result</h2>
                        <p className="text-xs text-gray-500">
                            Estimate only: code is not run and every input is assumed to have size n
                        </p>
                    </div>

                    {/* Big O Cards */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 rounded-lg p-4 space-y-1.5">
                            <p className="text-xs text-gray-500 font-medium">Time complexity</p>
                            <ComplexityBadge complexity={result.time} />
                            {timeEntry && (
                                <p className="text-xs text-gray-500 mt-1">
                                    {timeEntry.name} · <span className="font-medium">{timeEntry.rating}</span>
                                </p>
                            )}
                        </div>
                        <div className="bg-gray-50 rounded-lg p-4 space-y-1.5">
                            <p className="text-xs text-gray-500 font-medium">Space complexity</p>
                            <ComplexityBadge complexity={result.space} />
                        </div>
                    </div>

                    {/* Visual bar */}
                    <div className="space-y-2.5">
                        <p className="text-xs font-semibold text-gray-500 ">Growth rate</p>
                        <ComplexityBar complexity={result.time} label="Time" />
                        <ComplexityBar complexity={result.space} label="Space" />
                    </div>

                    {/* Explanation */}
                    <div className="bg-primary-50 border border-primary-100 rounded-lg p-4 space-y-1.5">
                        <p className="text-xs font-semibold text-primary-700 flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5" weight="duotone" /> Explanation
                        </p>
                        <ul className="space-y-1">
                            {result.explanation.map((line, i) => (
                                <li key={i} className="text-sm text-primary-800">
                                    • {line}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Detected features */}
                    <div className="flex flex-wrap gap-2">
                        {result.loopDepth > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700">
                                {result.loopDepth} loop level{result.loopDepth > 1 ? 's' : ''}
                            </span>
                        )}
                        {result.hasRecursion && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700">
                                Recursion detected
                            </span>
                        )}
                        {result.hasDivideAndConquer && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700">
                                Divide &amp; conquer
                            </span>
                        )}
                        {result.hasFactorial && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                Factorial / permutation
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Complexity Reference Table */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <button
                    onClick={() => setShowTable((v) => !v)}
                    className="w-full flex items-center justify-between px-5 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                    <span>Big O complexity reference</span>
                    {showTable ? (
                        <CaretUp className="w-4 h-4 text-gray-400" weight="duotone" />
                    ) : (
                        <CaretDown className="w-4 h-4 text-gray-400" weight="duotone" />
                    )}
                </button>

                {showTable && (
                    <div className="border-t border-gray-100">
                        {/* Chart */}
                        <div className="px-5 py-4 space-y-2.5 bg-gray-50 border-b border-gray-100">
                            <p className="text-xs font-semibold text-gray-500 mb-3">Growth rate comparison</p>
                            {COMPLEXITY_TABLE.map((entry) => {
                                const n = entry.notation;
                                return (
                                    <div key={n} className="flex items-center gap-3 text-xs">
                                        <span className="w-20 text-gray-600 font-mono shrink-0">{n}</span>
                                        <div className="flex-1 bg-gray-200 rounded-full h-2.5 overflow-hidden">
                                            <div className={cn('h-full rounded-full', BAR_WIDTHS[n], BAR_COLORS[n])} />
                                        </div>
                                        <span
                                            className={cn(
                                                'text-xs px-2 py-0.5 rounded-full font-medium shrink-0',
                                                entry.color,
                                            )}
                                        >
                                            {entry.rating}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-100">
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 ">
                                            Notation
                                        </th>
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 ">
                                            Name
                                        </th>
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 hidden sm:table-cell">
                                            Example
                                        </th>
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 ">
                                            Rating
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {COMPLEXITY_TABLE.map((entry) => (
                                        <tr key={entry.notation} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-5 py-3">
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono',
                                                        entry.color,
                                                    )}
                                                >
                                                    {entry.notation}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3 text-gray-700 font-medium">{entry.name}</td>
                                            <td className="px-5 py-3 text-gray-500 hidden sm:table-cell">
                                                {entry.example}
                                            </td>
                                            <td className="px-5 py-3 text-gray-600 text-xs">{entry.rating}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
