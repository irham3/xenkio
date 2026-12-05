'use client';

import type { DescriptiveStats } from '../types';
import { fmt } from '../lib/input';

// ── Descriptive Stats Table ────────────────────────────────────────────────

export function DescStats({ stats, labels }: { stats: DescriptiveStats[]; labels: string[] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
                <thead>
                    <tr className="bg-gray-50">
                        <th className="text-left px-3 py-2 font-semibold text-gray-600 border border-gray-200">
                            Group
                        </th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">n</th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">
                            Mean
                        </th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">SD</th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">SE</th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">Min</th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">Max</th>
                        <th className="text-right px-3 py-2 font-semibold text-gray-600 border border-gray-200">
                            Median
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {stats.map((s, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-surface' : 'bg-gray-50/50'}>
                            <td className="px-3 py-2 font-medium text-gray-700 border border-gray-200">{labels[i]}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">{s.n}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">{fmt(s.mean)}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">{fmt(s.std)}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">{fmt(s.se)}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">{fmt(s.min)}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">{fmt(s.max)}</td>
                            <td className="text-right px-3 py-2 text-gray-600 border border-gray-200">
                                {fmt(s.median)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
