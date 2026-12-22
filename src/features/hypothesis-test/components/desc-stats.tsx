'use client';

import type { DescriptiveStats } from '../types';
import { fmt } from '../lib/input';

// ── Descriptive Stats Table ────────────────────────────────────────────────

export function DescStats({ stats, labels }: { stats: DescriptiveStats[]; labels: string[] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-ink">
                <thead>
                    <tr className="border-b-2 border-gray-300">
                        <th className="text-left px-3 py-2 font-semibold">Group</th>
                        <th className="text-right px-3 py-2 font-semibold">n</th>
                        <th className="text-right px-3 py-2 font-semibold">Mean</th>
                        <th className="text-right px-3 py-2 font-semibold">SD</th>
                        <th className="text-right px-3 py-2 font-semibold">SE</th>
                        <th className="text-right px-3 py-2 font-semibold">Min</th>
                        <th className="text-right px-3 py-2 font-semibold">Max</th>
                        <th className="text-right px-3 py-2 font-semibold">Median</th>
                    </tr>
                </thead>
                <tbody>
                    {stats.map((s, i) => (
                        <tr key={i} className="border-b border-gray-200">
                            <td className="px-3 py-2 font-medium">{labels[i]}</td>
                            <td className="text-right px-3 py-2">{s.n}</td>
                            <td className="text-right px-3 py-2">{fmt(s.mean)}</td>
                            <td className="text-right px-3 py-2">{fmt(s.std)}</td>
                            <td className="text-right px-3 py-2">{fmt(s.se)}</td>
                            <td className="text-right px-3 py-2">{fmt(s.min)}</td>
                            <td className="text-right px-3 py-2">{fmt(s.max)}</td>
                            <td className="text-right px-3 py-2">{fmt(s.median)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
