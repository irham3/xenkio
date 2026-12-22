'use client';

import type { ReactNode } from 'react';
import { ErrorSlip } from '@/components/tools/spread';
import { Blank, BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { UNIT_OPTIONS } from '../constants';
import type { UseDateCalculatorReturn } from '../hooks/use-date-calculator';
import { MonthPage } from './month-page';

const QUICK_DAYS = [7, 14, 30, 60, 90, 365];

export function AddSubtract({ modes, ...calc }: UseDateCalculatorReturn & { modes: ReactNode }) {
    const { amount, unit, operation, addSubtractResult: result, addSubtractError } = calc;
    const option = UNIT_OPTIONS.find((o) => o.value === unit) ?? UNIT_OPTIONS[0];
    const unitLabel = Number(amount) === 1 ? option.singular : `${option.singular}s`;

    return (
        <Worksheet
            aside={
                result ? (
                    <Receipt
                        label={`${amount} ${unitLabel} ${operation === 'add' ? 'after' : 'before'}`}
                        value={<span className="text-[1.75rem] leading-snug">{result.formattedDate}</span>}
                        rows={[
                            { label: 'Day', value: result.dayOfWeek },
                            { label: 'ISO week number', value: result.weekNumber },
                            { label: 'Day of year', value: result.dayOfYear },
                            { label: 'Leap year', value: result.isLeapYear ? 'Yes' : 'No' },
                            { label: 'Days in month', value: result.daysInMonth },
                        ]}
                    />
                ) : (
                    <Receipt label="The date" value="?">
                        <p>Pick a date and an amount to add or subtract</p>
                    </Receipt>
                )
            }
        >
            {modes}
            <Sentence>
                Take{' '}
                <Blank
                    type="date"
                    aria-label="Start date"
                    value={calc.baseDateStr}
                    onChange={calc.setBaseDateStr}
                    className="w-[9.2em]!"
                />{' '}
                and{' '}
                <BlankSelect
                    aria-label="Operation"
                    value={operation}
                    onChange={(event) => calc.setOperation(event.target.value === 'subtract' ? 'subtract' : 'add')}
                >
                    <option value="add">add</option>
                    <option value="subtract">subtract</option>
                </BlankSelect>{' '}
                <Blank
                    id="amount"
                    aria-label="Amount"
                    aria-invalid={addSubtractError !== null}
                    inputMode="numeric"
                    value={amount}
                    onChange={(value) => calc.setAmount(value.replace(/[^0-9]/g, ''))}
                />{' '}
                <BlankSelect
                    aria-label="Unit"
                    value={unit}
                    onChange={(event) => {
                        const next = UNIT_OPTIONS.find((o) => o.value === event.target.value);
                        if (next) calc.setUnit(next.value);
                    }}
                >
                    {UNIT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                            {o.label}
                        </option>
                    ))}
                </BlankSelect>
            </Sentence>
            <div className="mt-2 flex flex-wrap items-center gap-x-5">
                {QUICK_DAYS.map((days) => (
                    <button
                        key={days}
                        type="button"
                        className="link-action"
                        onClick={() => {
                            calc.setAmount(String(days));
                            calc.setUnit('days');
                        }}
                    >
                        {days} days
                    </button>
                ))}
                <button type="button" className="link-action" onClick={() => calc.setToday('base')}>
                    Start today
                </button>
            </div>
            {addSubtractError && <ErrorSlip>{addSubtractError}</ErrorSlip>}
            {result && <MonthPage date={result.resultDate} daysInMonth={result.daysInMonth} />}
        </Worksheet>
    );
}
