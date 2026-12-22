import { Choices } from '@/components/tools/spread';

interface NextExecutionsProps {
    dates: Date[];
    isUtc: boolean;
    onUtcChange: (isUtc: boolean) => void;
    emptyText: string;
}

/** The coming runs as a timetable: day on the left, the hour on the right. */
export function NextExecutions({ dates, isUtc, onUtcChange, emptyText }: NextExecutionsProps) {
    const timeZone = isUtc ? 'UTC' : undefined;

    return (
        <section>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
                <h3 className="text-lg font-semibold text-ink">Next executions</h3>
                <Choices
                    legend="Time zone"
                    name="cron-zone"
                    value={isUtc ? 'utc' : 'local'}
                    options={[
                        { value: 'local', label: 'Local time' },
                        { value: 'utc', label: 'UTC' },
                    ]}
                    onChange={(zone) => onUtcChange(zone === 'utc')}
                />
            </div>
            {dates.length > 0 ? (
                <ol>
                    {dates.map((date) => (
                        <li
                            key={date.getTime()}
                            className="flex flex-wrap justify-between gap-x-4 border-b border-gray-300 py-2 text-ink"
                        >
                            <span>
                                {date.toLocaleDateString('en-US', {
                                    timeZone,
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </span>
                            <span className="font-mono font-semibold">
                                {date.toLocaleTimeString('en-US', {
                                    timeZone,
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                    timeZoneName: 'short',
                                })}
                            </span>
                        </li>
                    ))}
                </ol>
            ) : (
                <p className="py-3 text-gray-600">{emptyText}</p>
            )}
        </section>
    );
}
