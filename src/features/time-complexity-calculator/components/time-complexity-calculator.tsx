'use client';

import { useState, useCallback } from 'react';
import { Receipt, Worksheet } from '@/components/tools/worksheet';
import { analyzeCode, type ComplexityResult } from '../lib/analyze';
import type { ComplexityClass } from '../lib/growth';
import { COMMON_PATTERNS } from '../lib/patterns';
import { GrowthGraph } from './growth-graph';

interface ComplexityEntry {
    notation: ComplexityClass;
    name: string;
    example: string;
    rating: string;
}

const COMPLEXITY_TABLE: ComplexityEntry[] = [
    { notation: 'O(1)', name: 'Constant', example: 'Array access, hash lookup', rating: 'Excellent' },
    { notation: 'O(log n)', name: 'Logarithmic', example: 'Binary search, balanced BST', rating: 'Good' },
    { notation: 'O(n)', name: 'Linear', example: 'Linear search, single loop', rating: 'Fair' },
    { notation: 'O(n log n)', name: 'Linearithmic', example: 'Merge sort, heap sort', rating: 'Acceptable' },
    { notation: 'O(n²)', name: 'Quadratic', example: 'Bubble sort, nested loops', rating: 'Poor' },
    { notation: 'O(n³)', name: 'Cubic', example: 'Triple nested loops, naive matrix mult.', rating: 'Bad' },
    { notation: 'O(2ⁿ)', name: 'Exponential', example: 'Recursive Fibonacci, power set', rating: 'Terrible' },
    { notation: 'O(n!)', name: 'Factorial', example: 'Permutations, travelling salesman (brute)', rating: 'Worst' },
];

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
    const found = result
        ? [
              result.loopDepth > 0 && `${result.loopDepth} loop level${result.loopDepth > 1 ? 's' : ''}`,
              result.hasRecursion && 'Recursion detected',
              result.hasDivideAndConquer && 'Divide and conquer',
              result.hasFactorial && 'Factorial / permutation',
          ].filter(Boolean)
        : [];

    return (
        <div className="space-y-8">
            <Worksheet
                aside={
                    <Receipt
                        label="Time complexity"
                        value={result ? result.time.label : 'O(?)'}
                        rows={
                            result
                                ? [
                                      { label: 'Space complexity', value: result.space.label },
                                      ...(timeEntry
                                          ? [
                                                { label: 'Kind', value: timeEntry.name },
                                                { label: 'Rating', value: timeEntry.rating },
                                            ]
                                          : []),
                                      ...(found.length ? [{ label: 'Seen in code', value: found.join(', ') }] : []),
                                  ]
                                : []
                        }
                    >
                        {result ? (
                            <>
                                <ul className="space-y-2">
                                    {result.explanation.map((line, i) => (
                                        <li key={i}>{line}</li>
                                    ))}
                                </ul>
                                <p className="mt-3">
                                    Estimate only: code is not run and every input is assumed to have size n
                                </p>
                            </>
                        ) : (
                            <p>Paste code or pick a pattern</p>
                        )}
                    </Receipt>
                }
            >
                <label htmlFor="complexity-code" className="block text-xl font-semibold text-ink">
                    Code or pseudocode
                </label>
                <textarea
                    id="complexity-code"
                    value={code}
                    onChange={(e) => {
                        setCode(e.target.value);
                        setResult(null);
                        setSelectedPattern('');
                    }}
                    placeholder={`for (let i = 0; i < n; i++) {\n  for (let j = 0; j < n; j++) {\n    // ...\n  }\n}`}
                    className="field mt-2 h-60 font-mono placeholder:text-gray-600"
                    spellCheck={false}
                />
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                    <button type="button" onClick={handleAnalyze} disabled={!code.trim()} className="btn-primary">
                        Analyze complexity
                    </button>
                    <span className="text-gray-600">or try</span>
                    {COMMON_PATTERNS.map((p) => (
                        <button
                            key={p.label}
                            type="button"
                            onClick={() => handlePatternSelect(p.code)}
                            aria-pressed={selectedPattern === p.code}
                            className={selectedPattern === p.code ? 'link-action font-bold' : 'link-action'}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
                <GrowthGraph time={result?.time.tier} space={result?.space.tier} />
            </Worksheet>

            <section>
                <button
                    type="button"
                    onClick={() => setShowTable((v) => !v)}
                    aria-expanded={showTable}
                    className="link-action"
                >
                    Big O complexity reference
                </button>
                {showTable && (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-ink">
                            <thead>
                                <tr className="border-b-2 border-gray-300">
                                    <th className="py-2 pr-4">Notation</th>
                                    <th className="py-2 pr-4">Name</th>
                                    <th className="hidden py-2 pr-4 sm:table-cell">Example</th>
                                    <th className="py-2">Rating</th>
                                </tr>
                            </thead>
                            <tbody>
                                {COMPLEXITY_TABLE.map((entry) => (
                                    <tr key={entry.notation} className="border-b border-gray-200">
                                        <td className="py-2 pr-4 font-mono">{entry.notation}</td>
                                        <td className="py-2 pr-4">{entry.name}</td>
                                        <td className="hidden py-2 pr-4 sm:table-cell">{entry.example}</td>
                                        <td className="py-2">{entry.rating}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
