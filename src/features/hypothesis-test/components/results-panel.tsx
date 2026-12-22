'use client';

import { fmt } from '../lib/input';
import type { HypothesisTestResult } from '../types';
import { DescStats } from './desc-stats';

/** Where the p-value falls between 0 and 1, against the rejection strip below alpha. */
export function PValueLine({ pValue, alpha }: { pValue: number; alpha: number }) {
    return (
        <figure className="mt-6">
            <div aria-hidden="true" className="theme-fixed relative h-12 border-2 border-[#0a1a2a] bg-[#fffdf6]">
                <span className="absolute inset-y-0 left-0 bg-[#f7a35c]" style={{ width: `${alpha * 100}%` }} />
                <span
                    className="absolute -inset-y-2 w-1 -translate-x-1/2 bg-[#0a1a2a]"
                    style={{ left: `${Math.min(Math.max(pValue, 0), 1) * 100}%` }}
                />
            </div>
            <div aria-hidden="true" className="mt-2 flex justify-between text-ink">
                <span>0</span>
                <span>1</span>
            </div>
            <figcaption className="text-gray-600">
                The mark is p = {fmt(pValue)}; a mark inside the orange strip (below α = {alpha}) rejects H₀
            </figcaption>
        </figure>
    );
}

const cell = 'px-3 py-2 text-right tabular-nums';

export function ResultTables({
    result,
    showDesc,
    onToggleDesc,
}: {
    result: HypothesisTestResult;
    showDesc: boolean;
    onToggleDesc: () => void;
}) {
    return (
        <>
            {result.expected && (
                <section>
                    <h3 className="text-lg font-semibold text-ink">Expected counts</h3>
                    <div className="overflow-x-auto">
                        <table className="border-collapse text-ink">
                            <tbody>
                                {result.expected.map((row, i) => (
                                    <tr key={i} className="border-b border-gray-200">
                                        {row.map((value, j) => (
                                            <td key={j} className={cell}>
                                                {fmt(value, 2)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {result.ssb !== undefined && (
                <section>
                    <h3 className="text-lg font-semibold text-ink">ANOVA table</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-ink">
                            <thead>
                                <tr className="border-b-2 border-gray-300">
                                    {['Source', 'SS', 'df', 'MS', 'F'].map((heading, i) => (
                                        <th key={heading} scope="col" className={i ? cell : 'px-3 py-2 text-left'}>
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {[
                                    [
                                        'Between groups',
                                        fmt(result.ssb),
                                        result.dfb,
                                        fmt(result.msb!),
                                        fmt(result.statistic),
                                    ],
                                    ['Within groups', fmt(result.ssw!), result.dfw, fmt(result.msw!), ''],
                                    ['Total', fmt(result.sst!), result.dfb! + result.dfw!, '', ''],
                                ].map(([source, ...values]) => (
                                    <tr key={source} className="border-b border-gray-200">
                                        <th scope="row" className="px-3 py-2 text-left font-medium">
                                            {source}
                                        </th>
                                        {values.map((value, i) => (
                                            <td key={i} className={cell}>
                                                {value}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {result.descriptive && result.descriptive.length > 0 && (
                <section>
                    <button type="button" onClick={onToggleDesc} aria-expanded={showDesc} className="link-action">
                        {showDesc ? 'Hide' : 'Show'} descriptive statistics
                    </button>
                    {showDesc && (
                        <DescStats
                            stats={result.descriptive}
                            labels={result.groupLabels ?? result.descriptive.map((_, i) => `Group ${i + 1}`)}
                        />
                    )}
                </section>
            )}
        </>
    );
}
