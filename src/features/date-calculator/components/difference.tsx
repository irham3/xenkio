'use client';

import type { ReactNode } from 'react';
import { ErrorSlip } from '@/components/tools/spread';
import { Blank, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import type { UseDateCalculatorReturn } from '../hooks/use-date-calculator';
import { addDays, formatNumber, parseDateString, toDateString } from '../lib/date-utils';

const plural = (count: number, word: string) => `${formatNumber(count)} ${word}${count === 1 ? '' : 's'}`;

export function Difference({ modes, ...calc }: UseDateCalculatorReturn & { modes: ReactNode }) {
    const { today, startDateStr, endDateStr, dateDifference: difference, differenceError } = calc;
    const todayDate = parseDateString(today);
    const daysAgo = (days: number) => (todayDate ? toDateString(addDays(todayDate, -days)) : '');
    const presets = [
        { label: 'This year', start: today && `${today.slice(0, 4)}-01-01` },
        { label: 'Last 90 days', start: daysAgo(90) },
        { label: 'Last 30 days', start: daysAgo(30) },
    ];
    const counted = difference ? difference.weekdaysOnly + difference.weekendsOnly : 0;
    const parts = difference
        ? [
              difference.years > 0 && plural(difference.years, 'year'),
              (difference.years > 0 || difference.months > 0) && plural(difference.months, 'month'),
              plural(difference.days, 'day'),
          ].filter(Boolean)
        : [];

    return (
        <Worksheet
            aside={
                difference ? (
                    <Receipt
                        label="Between them"
                        value={<span className="text-[1.75rem] leading-snug">{parts.join(', ')}</span>}
                        rows={[
                            { label: 'Total days', value: formatNumber(difference.totalDays) },
                            {
                                label: 'Weeks',
                                value: `${formatNumber(difference.totalWeeks)} and ${plural(difference.totalDays % 7, 'day')}`,
                            },
                            { label: 'Total months', value: formatNumber(difference.totalMonths) },
                            { label: 'Weekdays', value: formatNumber(difference.weekdaysOnly) },
                            { label: 'Weekend days', value: formatNumber(difference.weekendsOnly) },
                            { label: 'Hours', value: formatNumber(difference.totalHours) },
                            { label: 'Minutes', value: formatNumber(difference.totalMinutes) },
                            { label: 'Seconds', value: formatNumber(difference.totalSeconds) },
                        ]}
                    />
                ) : (
                    <Receipt label="Between them" value="?">
                        <p>Pick a start and an end date</p>
                    </Receipt>
                )
            }
        >
            {modes}
            <Sentence>
                From{' '}
                <Blank
                    type="date"
                    aria-label="Start date"
                    value={startDateStr}
                    onChange={calc.setStartDateStr}
                    className="w-[9.2em]!"
                />{' '}
                to{' '}
                <Blank
                    type="date"
                    aria-label="End date"
                    value={endDateStr}
                    onChange={calc.setEndDateStr}
                    className="w-[9.2em]!"
                />
            </Sentence>
            <div className="mt-2 flex flex-wrap items-center gap-x-5">
                {presets.map((preset) => (
                    <button
                        key={preset.label}
                        type="button"
                        className="link-action"
                        onClick={() => {
                            calc.setStartDateStr(preset.start);
                            calc.setEndDateStr(today);
                        }}
                    >
                        {preset.label}
                    </button>
                ))}
                <button type="button" className="link-action" onClick={() => calc.setToday('start')}>
                    Start today
                </button>
                <button type="button" className="link-action" onClick={() => calc.setToday('end')}>
                    End today
                </button>
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                <input
                    type="checkbox"
                    checked={calc.includeEnd}
                    onChange={(event) => calc.setIncludeEnd(event.target.checked)}
                    className="size-[1.125rem] accent-primary"
                />
                Include the end date (adds 1 day)
            </label>
            {differenceError && <ErrorSlip>{differenceError}</ErrorSlip>}
            {calc.isReversed && (
                <p className="text-gray-600">
                    The end date is before the start date, so this counts from the end date to the start date
                </p>
            )}
            {difference && counted > 0 && (
                <figure className="mt-8">
                    <div aria-hidden="true" className="theme-fixed flex h-14 border-2 border-[#0a1a2a]">
                        <span
                            className="bg-[#9ed3f2]"
                            style={{ width: `${(difference.weekdaysOnly / counted) * 100}%` }}
                        />
                        <span className="flex-1 bg-[#ffd84d]" />
                    </div>
                    <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-ink">
                        <span className="inline-flex items-center gap-2">
                            <i className="size-3.5 bg-[#9ed3f2]" />
                            {plural(difference.weekdaysOnly, 'weekday')}, holidays not removed
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <i className="size-3.5 bg-[#ffd84d]" />
                            {plural(difference.weekendsOnly, 'weekend day')}
                        </span>
                    </figcaption>
                </figure>
            )}
        </Worksheet>
    );
}
