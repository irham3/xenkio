'use client';

import { useState } from 'react';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Blank, BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { useUnitConverter } from '../hooks/use-unit-converter';
import { UNIT_CATEGORIES } from '../constants';
import { convertValue, formatResult, parseInputValue } from '../lib/convert';
import { getUnitById } from '../lib/unit-utils';
import { Scale } from './scale';

const CATEGORIES = UNIT_CATEGORIES.map((category) => ({ value: category.id, label: category.name }));
const QUICK_VALUES = ['1', '10', '100', '1000'];

export function UnitConverter() {
    const unit = useUnitConverter();
    const { category, fromUnit, toUnit, inputValue, result, history, getUnitSymbol, addToHistory } = unit;
    const [showHistory, setShowHistory] = useState(false);

    const number = parseInputValue(inputValue);
    const from = getUnitById(category, fromUnit);
    const to = getUnitById(category, toUnit);
    const precise = result ? String(Number(result.value.toPrecision(15))) : '';

    const select = (label: string, value: string, onChange: (value: string) => void) => (
        <BlankSelect aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
            {unit.availableUnits.map((option) => (
                <option key={option.id} value={option.id}>
                    {option.name} ({option.symbol})
                </option>
            ))}
        </BlankSelect>
    );
    const copy = (field: string, text: string, label: string) => (
        <button
            type="button"
            className="link-action"
            onClick={() => {
                if (field === 'result') addToHistory();
                void unit.onCopy(text, field);
            }}
        >
            {unit.copiedField === field ? 'Copied' : label}
        </button>
    );

    return (
        <div className="space-y-6">
            <Worksheet
                aside={
                    result ? (
                        <Receipt label="That is" value={`${result.formatted} ${getUnitSymbol(toUnit)}`}>
                            <p>
                                {inputValue} {getUnitSymbol(fromUnit)}
                            </p>
                            <p className="mt-3">Full precision</p>
                            <p className="font-mono break-all">{precise}</p>
                            <div className="mt-2 flex flex-wrap gap-x-5">
                                {copy('result', result.formatted.replaceAll(',', ''), 'Copy result')}
                                {copy('precision', precise, 'Copy full precision')}
                                {copy('input', inputValue, 'Copy input')}
                            </div>
                        </Receipt>
                    ) : (
                        <Receipt label="That is" value="?">
                            <p>Type a number to convert</p>
                        </Receipt>
                    )
                }
            >
                <Choices
                    legend="What to convert"
                    name="unit-category"
                    value={category}
                    options={CATEGORIES}
                    onChange={unit.setCategory}
                />
                <Sentence>
                    <Blank
                        aria-label="Value to convert"
                        value={inputValue}
                        onChange={unit.setInputValue}
                        onBlur={addToHistory}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') addToHistory();
                        }}
                    />{' '}
                    {select('From unit', fromUnit, unit.setFromUnit)} in {select('To unit', toUnit, unit.setToUnit)}
                </Sentence>
                <div className="mt-2 flex flex-wrap items-center gap-x-5">
                    <button type="button" className="link-action" onClick={unit.swapUnits}>
                        Swap units
                    </button>
                    {QUICK_VALUES.map((value) => (
                        <button
                            key={value}
                            type="button"
                            className="link-action min-w-11 justify-center"
                            onClick={() => unit.setInputValue(value)}
                        >
                            {value}
                        </button>
                    ))}
                </div>
                {!result && inputValue.trim() && <ErrorSlip>Not a valid number; try 1500.5, 1,500 or 2.5e6</ErrorSlip>}
                {unit.isBelowAbsoluteZero && <ErrorSlip>This temperature is below absolute zero</ErrorSlip>}
                {result && number !== null && from && to && (
                    <Scale
                        value={number}
                        convert={(point) => convertValue(point, from, to)}
                        fromSymbol={from.symbol}
                        toSymbol={to.symbol}
                    />
                )}
            </Worksheet>

            {unit.allResults.length > 0 && (
                <section>
                    <h2 className="text-lg font-semibold text-ink">
                        {inputValue} {getUnitSymbol(fromUnit)} in every unit
                    </h2>
                    <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 min-[54rem]:grid-cols-3">
                        {unit.allResults.map(({ unit: each, formatted }) => (
                            <li key={each.id} className="border-b border-gray-200">
                                <button
                                    type="button"
                                    aria-pressed={each.id === toUnit}
                                    onClick={() => unit.setToUnit(each.id)}
                                    className="flex min-h-11 w-full items-baseline justify-between gap-3 py-2 text-left text-ink hover:underline aria-pressed:font-semibold"
                                >
                                    <span>{each.name}</span>
                                    <span className="min-w-0 text-right break-all tabular-nums">
                                        {formatted} {each.symbol}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {history.length > 0 && (
                <section>
                    <button
                        type="button"
                        className="link-action"
                        aria-expanded={showHistory}
                        onClick={() => setShowHistory(!showHistory)}
                    >
                        {showHistory ? 'Hide' : 'Show'} recent conversions ({history.length})
                    </button>
                    {showHistory && (
                        <>
                            <ul>
                                {history.map((item) => (
                                    <li key={item.id} className="border-b border-gray-200">
                                        <button
                                            type="button"
                                            onClick={() => unit.onHistoryItemClick(item)}
                                            className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-4 text-left text-ink hover:underline"
                                        >
                                            <span>
                                                {item.fromValue} {getUnitById(item.category, item.fromUnit)?.symbol} is{' '}
                                                {formatResult(item.toValue).formatted}{' '}
                                                {getUnitById(item.category, item.toUnit)?.symbol}
                                            </span>
                                            <span className="text-gray-600">
                                                {new Date(item.timestamp).toLocaleTimeString()}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            <button type="button" className="link-action" onClick={unit.clearHistory}>
                                Clear history
                            </button>
                        </>
                    )}
                </section>
            )}
        </div>
    );
}
