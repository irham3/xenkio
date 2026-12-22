'use client';

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Blank, BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { formatNumber, formatPercent, parseNumber } from '../lib/percentage-utils';
import { ShareBars } from './share-bars';

type CalculationMode = 'percentOf' | 'percentIs' | 'findWhole' | 'percentChange' | 'adjustByPercent';
type AdjustmentDirection = 'increase' | 'decrease';

const MODES = [
    { value: 'percentOf', label: 'Percent of' },
    { value: 'percentIs', label: 'Percent share' },
    { value: 'findWhole', label: 'Find the total' },
    { value: 'percentChange', label: 'Percent change' },
    { value: 'adjustByPercent', label: 'Add or subtract' },
] as const;

type NumberKey = Exclude<keyof CalculatorState, 'adjustmentDirection'>;

const EXAMPLES: Array<{
    label: string;
    mode: CalculationMode;
    values: Partial<CalculatorState>;
}> = [
    {
        label: '15% of 240',
        mode: 'percentOf',
        values: { percentOfPercent: '15', percentOfValue: '240' },
    },
    {
        label: '45 of 180',
        mode: 'percentIs',
        values: { percentIsPart: '45', percentIsWhole: '180' },
    },
    {
        label: '30 is 20% of?',
        mode: 'findWhole',
        values: { wholePart: '30', wholePercent: '20' },
    },
    {
        label: '120 to 150',
        mode: 'percentChange',
        values: { changeFrom: '120', changeTo: '150' },
    },
    {
        label: '250 + 12%',
        mode: 'adjustByPercent',
        values: { adjustValue: '250', adjustPercent: '12', adjustmentDirection: 'increase' },
    },
];

interface CalculatorState {
    percentOfPercent: string;
    percentOfValue: string;
    percentIsPart: string;
    percentIsWhole: string;
    wholePart: string;
    wholePercent: string;
    changeFrom: string;
    changeTo: string;
    adjustValue: string;
    adjustPercent: string;
    adjustmentDirection: AdjustmentDirection;
}

interface CalculationResult {
    isValid: boolean;
    label: string;
    value: string;
    detail: string;
    formula: string;
    secondaryLabel: string;
    secondaryValue: string;
    secondaryDetail: string;
    copyText: string;
}

const DEFAULT_STATE: CalculatorState = {
    percentOfPercent: '20',
    percentOfValue: '150',
    percentIsPart: '45',
    percentIsWhole: '180',
    wholePart: '30',
    wholePercent: '20',
    changeFrom: '120',
    changeTo: '150',
    adjustValue: '250',
    adjustPercent: '15',
    adjustmentDirection: 'increase',
};

const INCOMPLETE_RESULT: CalculationResult = {
    isValid: false,
    label: 'Result',
    value: 'Enter numbers',
    detail: 'Fill in both fields',
    formula: 'Waiting for input',
    secondaryLabel: 'Also',
    secondaryValue: 'Not available',
    secondaryDetail: 'Needs both fields',
    copyText: '',
};

export function PercentageCalculator() {
    const [activeMode, setActiveMode] = useState<CalculationMode>('percentOf');
    const [state, setState] = useState<CalculatorState>(DEFAULT_STATE);

    const updateState = useCallback((key: keyof CalculatorState, value: string) => {
        setState((current) => ({
            ...current,
            [key]: value,
        }));
    }, []);

    const result = useMemo<CalculationResult>(() => {
        if (activeMode === 'percentOf') {
            const percent = parseNumber(state.percentOfPercent);
            const value = parseNumber(state.percentOfValue);
            if (Number.isNaN(percent + value)) return INCOMPLETE_RESULT;
            const answer = (percent * value) / 100;

            return {
                isValid: Number.isFinite(answer),
                label: 'Result',
                value: formatNumber(answer),
                detail: `${formatPercent(percent)} of ${formatNumber(value)} equals ${formatNumber(answer)}.`,
                formula: `${formatNumber(value)} x ${formatNumber(percent)} / 100 = ${formatNumber(answer)}`,
                secondaryLabel: 'Remaining value',
                secondaryValue: formatNumber(value - answer),
                secondaryDetail: `Value after subtracting ${formatPercent(percent)}.`,
                copyText: `${formatPercent(percent)} of ${formatNumber(value)} = ${formatNumber(answer)}`,
            };
        }

        if (activeMode === 'percentIs') {
            const part = parseNumber(state.percentIsPart);
            const whole = parseNumber(state.percentIsWhole);
            if (Number.isNaN(part + whole)) return INCOMPLETE_RESULT;
            if (whole === 0) {
                return {
                    ...INCOMPLETE_RESULT,
                    value: 'Set a total',
                    detail: 'The total cannot be zero.',
                    formula: 'Part / total x 100',
                };
            }
            const percent = (part / whole) * 100;

            return {
                isValid: Number.isFinite(percent),
                label: 'Percentage',
                value: formatPercent(percent),
                detail: `${formatNumber(part)} is ${formatPercent(percent)} of ${formatNumber(whole)}.`,
                formula: `${formatNumber(part)} / ${formatNumber(whole)} x 100 = ${formatPercent(percent)}`,
                secondaryLabel: 'Difference to total',
                secondaryValue: formatNumber(whole - part),
                secondaryDetail: 'Total minus part',
                copyText: `${formatNumber(part)} is ${formatPercent(percent)} of ${formatNumber(whole)}`,
            };
        }

        if (activeMode === 'findWhole') {
            const part = parseNumber(state.wholePart);
            const percent = parseNumber(state.wholePercent);
            if (Number.isNaN(part + percent)) return INCOMPLETE_RESULT;
            if (percent === 0) {
                return {
                    ...INCOMPLETE_RESULT,
                    value: 'Set a percentage',
                    detail: 'The percentage cannot be zero.',
                    formula: 'Part x 100 / percentage',
                };
            }
            const whole = (part * 100) / percent;

            return {
                isValid: Number.isFinite(whole),
                label: 'Total',
                value: formatNumber(whole),
                detail: `${formatNumber(part)} is ${formatPercent(percent)} of ${formatNumber(whole)}.`,
                formula: `${formatNumber(part)} x 100 / ${formatNumber(percent)} = ${formatNumber(whole)}`,
                secondaryLabel: 'Difference to total',
                secondaryValue: formatNumber(whole - part),
                secondaryDetail: 'Total minus part',
                copyText: `${formatNumber(part)} is ${formatPercent(percent)} of ${formatNumber(whole)}`,
            };
        }

        if (activeMode === 'percentChange') {
            const from = parseNumber(state.changeFrom);
            const to = parseNumber(state.changeTo);
            if (Number.isNaN(from + to)) return INCOMPLETE_RESULT;
            if (from === 0) {
                return {
                    ...INCOMPLETE_RESULT,
                    value: 'Set a starting value',
                    detail: 'The starting value cannot be zero for percent change.',
                    formula: '(New value - old value) / |old value| x 100',
                };
            }
            const difference = to - from;
            const percent = (difference / Math.abs(from)) * 100;
            const direction = difference > 0 ? 'increase' : difference < 0 ? 'decrease' : 'change';

            return {
                isValid: Number.isFinite(percent),
                label: 'Percent change',
                value: formatPercent(percent),
                detail: `This is a ${formatPercent(Math.abs(percent))} ${direction}.`,
                formula: `(${formatNumber(to)} - ${formatNumber(from)}) / ${formatNumber(Math.abs(from))} x 100 = ${formatPercent(percent)}`,
                secondaryLabel: 'Absolute change',
                secondaryValue: formatNumber(difference),
                secondaryDetail: `The value moved from ${formatNumber(from)} to ${formatNumber(to)}.`,
                copyText: `${formatNumber(from)} to ${formatNumber(to)} = ${formatPercent(percent)} change`,
            };
        }

        const value = parseNumber(state.adjustValue);
        const percent = parseNumber(state.adjustPercent);
        if (Number.isNaN(value + percent)) return INCOMPLETE_RESULT;
        const isIncrease = state.adjustmentDirection === 'increase';
        const delta = (value * percent) / 100;
        const adjusted = isIncrease ? value + delta : value - delta;
        const directionLabel = isIncrease ? 'increased' : 'decreased';

        return {
            isValid: Number.isFinite(adjusted),
            label: 'Adjusted value',
            value: formatNumber(adjusted),
            detail: `${formatNumber(value)} ${directionLabel} by ${formatPercent(percent)}.`,
            formula: `${formatNumber(value)} ${isIncrease ? '+' : '-'} (${formatNumber(value)} x ${formatNumber(percent)} / 100) = ${formatNumber(adjusted)}`,
            secondaryLabel: 'Percent amount',
            secondaryValue: formatNumber(Math.abs(delta)),
            secondaryDetail: `The ${formatPercent(percent)} amount`,
            copyText: `${formatNumber(value)} ${directionLabel} by ${formatPercent(percent)} = ${formatNumber(adjusted)}`,
        };
    }, [activeMode, state]);

    const blank = (key: NumberKey, label: string) => (
        <Blank
            aria-label={label}
            aria-invalid={state[key].trim() !== '' && Number.isNaN(parseNumber(state[key]))}
            placeholder="0"
            value={state[key]}
            onChange={(value) => updateState(key, value)}
        />
    );
    const mistyped = (Object.keys(state) as (keyof CalculatorState)[]).some(
        (key) => key !== 'adjustmentDirection' && state[key].trim() !== '' && Number.isNaN(parseNumber(state[key])),
    );

    const sentences: Record<CalculationMode, ReactNode> = {
        percentOf: (
            <>
                What is <span className="whitespace-nowrap">{blank('percentOfPercent', 'Percentage')} %</span> of{' '}
                {blank('percentOfValue', 'Value')}?
            </>
        ),
        percentIs: (
            <>
                {blank('percentIsPart', 'Part')} is what percent of {blank('percentIsWhole', 'Total')}?
            </>
        ),
        findWhole: (
            <>
                {blank('wholePart', 'Part')} is{' '}
                <span className="whitespace-nowrap">{blank('wholePercent', 'This percentage of the total')} %</span> of
                what?
            </>
        ),
        percentChange: (
            <>
                From {blank('changeFrom', 'Starting value')} to {blank('changeTo', 'Final value')}, how big is the
                change?
            </>
        ),
        adjustByPercent: (
            <>
                Take {blank('adjustValue', 'Value')} and{' '}
                <BlankSelect
                    aria-label="Direction"
                    value={state.adjustmentDirection}
                    onChange={(event) => updateState('adjustmentDirection', event.target.value)}
                >
                    <option value="increase">add</option>
                    <option value="decrease">subtract</option>
                </BlankSelect>{' '}
                <span className="whitespace-nowrap">{blank('adjustPercent', 'Percentage')} %</span>
            </>
        ),
    };

    return (
        <Worksheet
            aside={
                <Receipt
                    label={result.label}
                    value={result.value}
                    rows={result.isValid ? [{ label: result.secondaryLabel, value: result.secondaryValue }] : []}
                >
                    <p>{result.detail}</p>
                    {result.isValid && (
                        <>
                            <p className="mt-3 font-mono text-[0.9375rem] break-words">{result.formula}</p>
                            <CopyButton value={result.copyText} variant="ghost" className="mt-2 -ml-3" />
                        </>
                    )}
                </Receipt>
            }
        >
            <Choices
                legend="Calculation type"
                name="percentage-mode"
                value={activeMode}
                options={MODES}
                onChange={setActiveMode}
            />
            <Sentence>{sentences[activeMode]}</Sentence>
            {mistyped && <ErrorSlip>Enter a number, such as 12.5 or -1,000</ErrorSlip>}
            <div className="mt-2 flex flex-wrap items-center gap-x-5">
                {EXAMPLES.map((example) => (
                    <button
                        key={example.label}
                        type="button"
                        className="link-action"
                        onClick={() => {
                            setActiveMode(example.mode);
                            setState((current) => ({ ...current, ...example.values }));
                        }}
                    >
                        {example.label}
                    </button>
                ))}
            </div>
            {result.isValid && <ShareBars mode={activeMode} state={state} />}
        </Worksheet>
    );
}
