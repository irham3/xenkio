import { Calendar } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

interface NextExecutionsProps {
    dates: Date[];
    isUtc: boolean;
    onUtcChange: (isUtc: boolean) => void;
    emptyText: string;
}

export function NextExecutions({ dates, isUtc, onUtcChange, emptyText }: NextExecutionsProps) {
    const timeZone = isUtc ? 'UTC' : undefined;

    return (
        <div className="panel p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary-500" weight="duotone"/>
                    Next Executions
                </h3>
                <div className="flex gap-1 p-1 bg-washi-deep rounded-full">
                    {[false, true].map((utc) => (
                        <button
                            key={String(utc)}
                            type="button"
                            aria-pressed={isUtc === utc}
                            onClick={() => onUtcChange(utc)}
                            className={cn(
                                "px-3 min-h-11 py-1.5 text-xs font-semibold rounded-full cursor-pointer",
                                isUtc === utc ? "bg-ink text-white" : "text-gray-700 hover:text-ink"
                            )}
                        >
                            {utc ? 'UTC' : 'Local time'}
                        </button>
                    ))}
                </div>
            </div>
            {dates.length > 0 ? (
                <ol className="space-y-3">
                    {dates.map((date, idx) => (
                        <li
                            key={date.getTime()}
                            className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100"
                        >
                            <span className="text-xs font-semibold text-primary-500 bg-primary-50 px-2.5 py-1 rounded-lg">
                                #{idx + 1}
                            </span>
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-ink">
                                    {date.toLocaleDateString('en-US', {
                                        timeZone,
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric',
                                    })}
                                </p>
                                <p className="text-xs text-gray-500 font-mono">
                                    {date.toLocaleTimeString('en-US', {
                                        timeZone,
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: true,
                                        timeZoneName: 'short',
                                    })}
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="text-center py-12 text-gray-400">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-30" weight="duotone"/>
                    <p className="text-sm font-medium">{emptyText}</p>
                </div>
            )}
        </div>
    );
}
