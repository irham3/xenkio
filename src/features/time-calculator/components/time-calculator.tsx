'use client';

import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Blank, BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { useTimeCalculator } from '../hooks/use-time-calculator';
import { formatNumber, parseTimeInput, timeToSeconds } from '../lib/time-utils';
import type { TimeUnit } from '../types';
import { DayBar } from './day-bar';

const MODES = [
    { value: 'difference', label: 'Time between two times' },
    { value: 'add-subtract', label: 'Add or subtract' },
] as const;

const UNITS: TimeUnit[] = ['hours', 'minutes', 'seconds'];

function formatDayOffset(days: number): string {
    const count = Math.abs(days);
    return `${formatNumber(count)} day${count > 1 ? 's' : ''} ${days > 0 ? 'later' : 'earlier'}`;
}

export function TimeCalculator() {
    const time = useTimeCalculator();
    const { mode, timeDifference: difference, addSubtractResult: sum } = time;
    const error = mode === 'difference' ? time.differenceError : time.addSubtractError;

    const clock = (label: string, value: string, onChange: (value: string) => void, placeholder: string) => (
        <Blank
            aria-label={label}
            inputMode="numeric"
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            className="font-mono"
        />
    );
    const now = (target: 'start' | 'end' | 'base', label: string) => (
        <button type="button" className="link-action" onClick={() => time.setNow(target)}>
            {label}
        </button>
    );

    const start = parseTimeInput(mode === 'difference' ? time.startTimeStr : time.baseTimeStr);
    let span: { from: number; length: number } | null = null;
    if (start && mode === 'difference' && difference) {
        const signed = difference.isNegative ? -difference.totalSeconds : difference.totalSeconds;
        span = { from: timeToSeconds(start), length: ((signed % 86_400) + 86_400) % 86_400 };
    } else if (start && mode === 'add-subtract' && sum) {
        const length = Math.round(Number(time.amount) * { hours: 3600, minutes: 60, seconds: 1 }[time.unit]);
        span = { from: timeToSeconds(start) - (time.operation === 'subtract' ? length : 0), length };
    }

    return (
        <Worksheet
            aside={
                mode === 'difference' ? (
                    difference ? (
                        <Receipt
                            label="Between them"
                            value={<span className="font-mono">{difference.formatted}</span>}
                            rows={[
                                { label: 'Hours', value: formatNumber(difference.hours) },
                                { label: 'Minutes', value: formatNumber(difference.minutes) },
                                { label: 'Seconds', value: formatNumber(difference.seconds) },
                                { label: 'Total hours', value: difference.totalHours },
                                { label: 'Total minutes', value: formatNumber(difference.totalMinutes) },
                                { label: 'Total seconds', value: formatNumber(difference.totalSeconds) },
                            ]}
                        >
                            {difference.overnight && (
                                <p>
                                    End is earlier than start; if it is the next day, the difference is{' '}
                                    <strong className="font-semibold">{difference.overnight}</strong>
                                </p>
                            )}
                        </Receipt>
                    ) : (
                        <Receipt label="Between them" value="?">
                            <p>Enter both times as HH:MM or HH:MM:SS</p>
                        </Receipt>
                    )
                ) : sum ? (
                    <Receipt
                        label="The time is"
                        value={<span className="font-mono">{sum.formatted}</span>}
                        rows={[
                            { label: 'Hours', value: sum.result.hours },
                            { label: 'Minutes', value: sum.result.minutes },
                            { label: 'Seconds', value: sum.result.seconds },
                        ]}
                    >
                        {sum.dayOffset !== 0 && <p>{formatDayOffset(sum.dayOffset)}</p>}
                    </Receipt>
                ) : (
                    <Receipt label="The time is" value="?">
                        <p>Enter a time and an amount</p>
                    </Receipt>
                )
            }
        >
            <Choices legend="What to work out" name="time-mode" value={mode} options={MODES} onChange={time.setMode} />
            {mode === 'difference' ? (
                <>
                    <Sentence>
                        From {clock('Start time', time.startTimeStr, time.setStartTimeStr, 'HH:MM')} to{' '}
                        {clock('End time', time.endTimeStr, time.setEndTimeStr, 'HH:MM')}
                    </Sentence>
                    <div className="mt-2 flex flex-wrap gap-x-5">
                        {now('start', 'Start now')}
                        {now('end', 'End now')}
                    </div>
                </>
            ) : (
                <>
                    <Sentence>
                        Take {clock('Base time', time.baseTimeStr, time.setBaseTimeStr, 'HH:MM')} and{' '}
                        <BlankSelect
                            aria-label="Operation"
                            value={time.operation}
                            onChange={(event) =>
                                time.setOperation(event.target.value === 'subtract' ? 'subtract' : 'add')
                            }
                        >
                            <option value="add">add</option>
                            <option value="subtract">subtract</option>
                        </BlankSelect>{' '}
                        <Blank aria-label="Amount" value={time.amount} onChange={time.setAmount} />{' '}
                        <BlankSelect
                            aria-label="Unit"
                            value={time.unit}
                            onChange={(event) => {
                                const next = UNITS.find((unit) => unit === event.target.value);
                                if (next) time.setUnit(next);
                            }}
                        >
                            {UNITS.map((unit) => (
                                <option key={unit} value={unit}>
                                    {unit}
                                </option>
                            ))}
                        </BlankSelect>
                    </Sentence>
                    <div className="mt-2 flex flex-wrap gap-x-5">{now('base', 'Use the time now')}</div>
                </>
            )}
            {error && <ErrorSlip>{error}</ErrorSlip>}
            {span && <DayBar {...span} />}
            <p className="mt-4 text-gray-600">Clock arithmetic on 24-hour days, ignoring dates and daylight saving</p>
        </Worksheet>
    );
}
