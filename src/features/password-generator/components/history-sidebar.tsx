import { CopyButton } from '@/components/shared';
import type { PasswordHistoryItem } from '../types';
import { StrengthStamps } from './strength-stamps';

export function HistorySidebar({ history }: { history: PasswordHistoryItem[] }) {
    return (
        <section>
            <h2 className="text-xl font-semibold text-ink">
                Recent <span className="font-normal text-gray-600">{history.length} of 10</span>
            </h2>
            {history.length === 0 ? (
                <p className="text-gray-600">No history yet</p>
            ) : (
                <ol>
                    {history.map((item) => (
                        <li key={item.id} className="flex items-center gap-3 border-b border-gray-300 py-1 text-ink">
                            <span className="min-w-0 flex-1 font-mono break-all">{item.password}</span>
                            <StrengthStamps strength={item.strength} />
                            <span className="sr-only">{item.strength.level}</span>
                            <CopyButton value={item.password} variant="ghost" className="min-h-11" />
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}
