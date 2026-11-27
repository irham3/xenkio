'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, CalendarDots, Clock, ArrowRight, Plus, Minus, ArrowsLeftRight, Briefcase, Sun, Hash, CaretDown } from '@phosphor-icons/react/dist/ssr';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDateCalculator } from '../hooks/use-date-calculator';
import { formatNumber, parseDateString, addDays, toDateString, MAX_AMOUNT } from '../lib/date-utils';
import { cn } from '@/lib/utils';
import type { DateUnit } from '../types';

const UNIT_OPTIONS: { value: DateUnit; label: string; singular: string }[] = [
    { value: 'days', label: 'Days', singular: 'day' },
    { value: 'weekdays', label: 'Weekdays (Mon to Fri)', singular: 'weekday' },
    { value: 'weeks', label: 'Weeks', singular: 'week' },
    { value: 'months', label: 'Months', singular: 'month' },
    { value: 'years', label: 'Years', singular: 'year' },
];

/* ------------------------------------------------------------------ */
/*  Reusable sub-components                                           */
/* ------------------------------------------------------------------ */

interface StatCardProps {
    label: string;
    value: string;
    sublabel?: string;
    icon: React.ReactNode;
    color: string;
    bgColor: string;
}

function StatCard({ label, value, sublabel, icon, color, bgColor }: StatCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
                'relative overflow-hidden rounded-xl border border-gray-200 bg-white p-4',
                'transition-shadow duration-200 hover:shadow-soft'
            )}
        >
            <div className="flex items-start justify-between">
                <div className="space-y-1">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {label}
                    </p>
                    <p className="text-2xl font-bold text-gray-900 tracking-tight">
                        {value}
                    </p>
                    {sublabel && (
                        <p className="text-xs text-gray-500">{sublabel}</p>
                    )}
                </div>
                <div className={cn('p-2 rounded-lg', bgColor)}>
                    <div className={color}>{icon}</div>
                </div>
            </div>
        </motion.div>
    );
}

interface DetailRowProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    color?: string;
}

function DetailRow({ icon, label, value, color = 'text-gray-500' }: DetailRowProps) {
    return (
        <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
            <div className="flex items-center gap-3">
                <div
                    className={cn(
                        'w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center',
                        color
                    )}
                >
                    {icon}
                </div>
                <span className="text-sm text-gray-600">{label}</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">{value}</span>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Mode tabs                                                         */
/* ------------------------------------------------------------------ */

const MODE_OPTIONS = [
    { key: 'difference' as const, label: 'Date Difference', icon: ArrowsLeftRight },
    { key: 'add-subtract' as const, label: 'Add / Subtract', icon: Plus },
];

/* ------------------------------------------------------------------ */
/*  Main component                                                    */
/* ------------------------------------------------------------------ */

export function DateCalculator() {
    const {
        today,
        mode,
        setMode,
        startDateStr,
        setStartDateStr,
        endDateStr,
        setEndDateStr,
        includeEnd,
        setIncludeEnd,
        dateDifference,
        differenceError,
        isReversed,
        baseDateStr,
        setBaseDateStr,
        amount,
        setAmount,
        unit,
        setUnit,
        operation,
        setOperation,
        addSubtractResult,
        addSubtractError,
        resetAll,
        setToday,
    } = useDateCalculator();

    const isDifferenceCalculated = dateDifference !== null;
    const isAddSubtractCalculated = addSubtractResult !== null;
    const todayDate = parseDateString(today);
    const daysAgo = (days: number) => (todayDate ? toDateString(addDays(todayDate, -days)) : '');
    const presets = [
        { label: 'This year', start: today && `${today.slice(0, 4)}-01-01` },
        { label: 'Last 90 days', start: daysAgo(90) },
        { label: 'Last 30 days', start: daysAgo(30) },
    ];
    const unitOption = UNIT_OPTIONS.find((o) => o.value === unit) ?? UNIT_OPTIONS[0];
    const unitLabel = Number(amount) === 1 ? unitOption.singular : `${unitOption.singular}s`;

    return (
        <div className="w-full space-y-6">
            {/* Mode Tabs */}
            <div className="flex gap-2 bg-gray-100 rounded-xl p-1">
                {MODE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = mode === opt.key;
                    return (
                        <button
                            key={opt.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setMode(opt.key)}
                            className={cn(
                                'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all',
                                active
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                            )}
                        >
                            <Icon className="w-4 h-4"/>
                            {opt.label}
                        </button>
                    );
                })}
            </div>

            {/* -------------------------------------------------------- */}
            {/*  DIFFERENCE MODE                                         */}
            {/* -------------------------------------------------------- */}
            {mode === 'difference' && (
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
                    <div className="grid lg:grid-cols-5 gap-0">
                        {/* Left: Inputs */}
                        <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100">
                            <div className="space-y-5">
                                {/* Start Date */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label
                                            htmlFor="start-date"
                                            className="text-sm font-semibold text-gray-800"
                                        >
                                            Start Date
                                        </Label>
                                        <button
                                            type="button"
                                            aria-label="Set start date to today"
                                            onClick={() => setToday('start')}
                                            className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                                        >
                                            Today
                                        </button>
                                    </div>
                                    <Input
                                        id="start-date"
                                        type="date"
                                        value={startDateStr}
                                        onChange={(e) => setStartDateStr(e.target.value)}
                                        className="h-12 text-base font-semibold bg-gray-50 focus:bg-white border-gray-200 cursor-pointer"
                                    />
                                </div>

                                {/* Arrow Separator */}
                                <div className="flex items-center justify-center py-1">
                                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                                        <ArrowRight className="w-4 h-4 text-gray-400"  weight="duotone"/>
                                    </div>
                                </div>

                                {/* End Date */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label
                                            htmlFor="end-date"
                                            className="text-sm font-semibold text-gray-800"
                                        >
                                            End Date
                                        </Label>
                                        <button
                                            type="button"
                                            aria-label="Set end date to today"
                                            onClick={() => setToday('end')}
                                            className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                                        >
                                            Today
                                        </button>
                                    </div>
                                    <Input
                                        id="end-date"
                                        type="date"
                                        value={endDateStr}
                                        onChange={(e) => setEndDateStr(e.target.value)}
                                        className="h-12 text-base font-semibold bg-gray-50 focus:bg-white border-gray-200 cursor-pointer"
                                    />
                                </div>

                                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={includeEnd}
                                        onChange={(e) => setIncludeEnd(e.target.checked)}
                                        className="w-4 h-4 accent-primary-600"
                                    />
                                    Include the end date (adds 1 day)
                                </label>

                                {differenceError && (
                                    <p role="alert" className="text-xs text-error-600 font-medium">
                                        {differenceError}
                                    </p>
                                )}

                                {/* Quick Presets */}
                                <div className="pt-4 border-t border-gray-100">
                                    <p className="text-xs font-medium text-gray-500 mb-2">
                                        Quick Presets
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {presets.map((preset) => {
                                            const active =
                                                preset.start !== '' &&
                                                startDateStr === preset.start &&
                                                endDateStr === today;
                                            return (
                                                <button
                                                    key={preset.label}
                                                    type="button"
                                                    aria-pressed={active}
                                                    onClick={() => {
                                                        setStartDateStr(preset.start);
                                                        setEndDateStr(today);
                                                    }}
                                                    className={cn(
                                                        'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all',
                                                        active
                                                            ? 'bg-primary-50 border-primary-200 text-primary-700'
                                                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                                    )}
                                                >
                                                    {preset.label}
                                                </button>
                                            );
                                        })}
                                        {(startDateStr || endDateStr) && (
                                            <button
                                                type="button"
                                                onClick={resetAll}
                                                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 transition-all"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right: Result */}
                        <div
                            aria-live="polite"
                            className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col"
                            style={{ minHeight: '320px' }}
                        >
                            <AnimatePresence mode="wait">
                                {!isDifferenceCalculated ? (
                                    <motion.div
                                        key="no-result"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="flex flex-col items-center justify-center h-full text-center opacity-60"
                                    >
                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                            <CalendarDots className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <h3 className="text-sm font-semibold text-gray-800 mb-1">
                                            Pick Two Dates
                                        </h3>
                                        <p
                                            className="text-xs text-gray-500"
                                            style={{ maxWidth: '220px' }}
                                        >
                                            Select a start and end date to see the exact difference
                                        </p>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="result"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="h-full"
                                    >
                                        {dateDifference && (
                                            <div className="space-y-4">
                                                <h3 className="text-sm font-semibold text-gray-800">
                                                    Date Difference
                                                </h3>
                                                {isReversed && (
                                                    <p className="text-xs text-gray-500">
                                                        The end date is before the start date, so this is the time from the end date to the start date.
                                                    </p>
                                                )}

                                                {/* Primary result */}
                                                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                                                    <div className="text-center">
                                                        <div className="flex items-center justify-center gap-3 mb-3">
                                                            {dateDifference.years > 0 && (
                                                                <>
                                                                    <div className="text-center">
                                                                        <p className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
                                                                            {dateDifference.years}
                                                                        </p>
                                                                        <p className="text-sm text-gray-500 font-medium">
                                                                            {dateDifference.years ===
                                                                            1
                                                                                ? 'Year'
                                                                                : 'Years'}
                                                                        </p>
                                                                    </div>
                                                                    <span className="text-2xl text-gray-300 font-light self-start mt-2">
                                                                        ·
                                                                    </span>
                                                                </>
                                                            )}
                                                            {(dateDifference.years > 0 ||
                                                                dateDifference.months > 0) && (
                                                                <>
                                                                    <div className="text-center">
                                                                        <p className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
                                                                            {dateDifference.months}
                                                                        </p>
                                                                        <p className="text-sm text-gray-500 font-medium">
                                                                            {dateDifference.months ===
                                                                            1
                                                                                ? 'Month'
                                                                                : 'Months'}
                                                                        </p>
                                                                    </div>
                                                                    <span className="text-2xl text-gray-300 font-light self-start mt-2">
                                                                        ·
                                                                    </span>
                                                                </>
                                                            )}
                                                            <div className="text-center">
                                                                <p className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
                                                                    {dateDifference.days}
                                                                </p>
                                                                <p className="text-sm text-gray-500 font-medium">
                                                                    {dateDifference.days === 1
                                                                        ? 'Day'
                                                                        : 'Days'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Total days summary */}
                                                <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
                                                            <Calendar className="w-4 h-4 text-primary-600"  weight="duotone"/>
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-xs text-gray-500">
                                                                Total
                                                            </p>
                                                            <p className="text-sm font-semibold text-gray-900">
                                                                {formatNumber(
                                                                    dateDifference.totalDays
                                                                )}{' '}
                                                                days
                                                            </p>
                                                        </div>
                                                        <p className="text-xs text-gray-500">
                                                            {formatNumber(
                                                                dateDifference.totalWeeks
                                                            )}{' '}
                                                            weeks
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            )}

            {/* -------------------------------------------------------- */}
            {/*  ADD / SUBTRACT MODE                                     */}
            {/* -------------------------------------------------------- */}
            {mode === 'add-subtract' && (
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
                    <div className="grid lg:grid-cols-5 gap-0">
                        {/* Left: Inputs */}
                        <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100">
                            <div className="space-y-5">
                                {/* Base Date */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label
                                            htmlFor="base-date"
                                            className="text-sm font-semibold text-gray-800"
                                        >
                                            Start Date
                                        </Label>
                                        <button
                                            type="button"
                                            aria-label="Set start date to today"
                                            onClick={() => setToday('base')}
                                            className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                                        >
                                            Today
                                        </button>
                                    </div>
                                    <Input
                                        id="base-date"
                                        type="date"
                                        value={baseDateStr}
                                        onChange={(e) => setBaseDateStr(e.target.value)}
                                        className="h-12 text-base font-semibold bg-gray-50 focus:bg-white border-gray-200 cursor-pointer"
                                    />
                                </div>

                                {/* Operation Toggle */}
                                <div className="space-y-2">
                                    <p id="operation-label" className="text-sm font-semibold text-gray-800">
                                        Operation
                                    </p>
                                    <div role="group" aria-labelledby="operation-label" className="flex gap-2">
                                        {(
                                            [
                                                { key: 'add', label: 'Add', icon: Plus },
                                                { key: 'subtract', label: 'Subtract', icon: Minus },
                                            ] as const
                                        ).map((op) => {
                                            const Icon = op.icon;
                                            return (
                                                <button
                                                    key={op.key}
                                                    type="button"
                                                    aria-pressed={operation === op.key}
                                                    onClick={() => setOperation(op.key)}
                                                    className={cn(
                                                        'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg border transition-all',
                                                        operation === op.key
                                                            ? 'bg-primary-50 border-primary-200 text-primary-700'
                                                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                                    )}
                                                >
                                                    <Icon className="w-3.5 h-3.5"/>
                                                    {op.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Amount */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="amount"
                                        className="text-sm font-semibold text-gray-800"
                                    >
                                        Amount
                                    </Label>
                                    <Input
                                        id="amount"
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        max={MAX_AMOUNT}
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        aria-invalid={addSubtractError !== null}
                                        aria-describedby={addSubtractError ? 'amount-error' : undefined}
                                        className="h-12 text-base font-semibold bg-gray-50 focus:bg-white border-gray-200"
                                    />
                                </div>

                                {/* Unit Select */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="unit"
                                        className="text-sm font-semibold text-gray-800"
                                    >
                                        Unit
                                    </Label>
                                    <div className="relative">
                                        <select
                                            id="unit"
                                            value={unit}
                                            onChange={(e) => {
                                                const next = UNIT_OPTIONS.find((o) => o.value === e.target.value);
                                                if (next) setUnit(next.value);
                                            }}
                                            className="w-full h-12 text-base font-semibold bg-gray-50 border border-gray-200 rounded-lg px-3 pr-10 appearance-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white cursor-pointer"
                                        >
                                            {UNIT_OPTIONS.map((o) => (
                                                <option key={o.value} value={o.value}>{o.label}</option>
                                            ))}
                                        </select>
                                        <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"  weight="duotone"/>
                                    </div>
                                </div>

                                {addSubtractError && (
                                    <p id="amount-error" role="alert" className="text-xs text-error-600 font-medium">
                                        {addSubtractError}
                                    </p>
                                )}

                                {/* Quick amounts */}
                                <div className="pt-4 border-t border-gray-100">
                                    <p className="text-xs font-medium text-gray-500 mb-2">
                                        Quick Amounts
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {[7, 14, 30, 60, 90, 365].map((val) => (
                                            <button
                                                key={val}
                                                type="button"
                                                aria-pressed={amount === String(val) && unit === 'days'}
                                                onClick={() => {
                                                    setAmount(String(val));
                                                    setUnit('days');
                                                }}
                                                className={cn(
                                                    'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all',
                                                    amount === String(val) && unit === 'days'
                                                        ? 'bg-primary-50 border-primary-200 text-primary-700'
                                                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                                )}
                                            >
                                                {val}d
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right: Result */}
                        <div
                            aria-live="polite"
                            className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col"
                            style={{ minHeight: '320px' }}
                        >
                            <AnimatePresence mode="wait">
                                {!isAddSubtractCalculated ? (
                                    <motion.div
                                        key="no-result"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="flex flex-col items-center justify-center h-full text-center opacity-60"
                                    >
                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                            <Calendar className="w-8 h-8 text-gray-400"  weight="duotone"/>
                                        </div>
                                        <h3 className="text-sm font-semibold text-gray-800 mb-1">
                                            Configure Calculation
                                        </h3>
                                        <p
                                            className="text-xs text-gray-500"
                                            style={{ maxWidth: '220px' }}
                                        >
                                            Select a date and amount to add or subtract
                                        </p>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="result"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="h-full"
                                    >
                                        {addSubtractResult && (
                                            <div className="space-y-4">
                                                <h3 className="text-sm font-semibold text-gray-800">
                                                    Result
                                                </h3>

                                                {/* Result Date */}
                                                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                                                    <div className="text-center space-y-2">
                                                        <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">
                                                            {amount} {unitLabel}{' '}
                                                            {operation === 'add' ? 'after' : 'before'}
                                                        </p>
                                                        <p className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
                                                            {addSubtractResult.formattedDate}
                                                        </p>
                                                        <p className="text-sm text-gray-500">
                                                            {addSubtractResult.dayOfWeek}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Additional info */}
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                        <p className="text-xs text-gray-500 mb-1">
                                                            ISO Week Number
                                                        </p>
                                                        <p className="text-lg font-bold text-gray-900">
                                                            {addSubtractResult.weekNumber}
                                                        </p>
                                                    </div>
                                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                        <p className="text-xs text-gray-500 mb-1">
                                                            Day of Year
                                                        </p>
                                                        <p className="text-lg font-bold text-gray-900">
                                                            {addSubtractResult.dayOfYear}
                                                        </p>
                                                    </div>
                                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                        <p className="text-xs text-gray-500 mb-1">
                                                            Leap Year
                                                        </p>
                                                        <p className="text-lg font-bold text-gray-900">
                                                            {addSubtractResult.isLeapYear
                                                                ? 'Yes'
                                                                : 'No'}
                                                        </p>
                                                    </div>
                                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                                        <p className="text-xs text-gray-500 mb-1">
                                                            Days in Month
                                                        </p>
                                                        <p className="text-lg font-bold text-gray-900">
                                                            {addSubtractResult.daysInMonth}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            )}

            {/* -------------------------------------------------------- */}
            {/*  STATS GRID (Difference mode)                            */}
            {/* -------------------------------------------------------- */}
            {mode === 'difference' && isDifferenceCalculated && dateDifference && (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <StatCard
                            label="Total Weeks"
                            value={formatNumber(dateDifference.totalWeeks)}
                            sublabel="weeks"
                            icon={<CalendarDots className="w-4 h-4" />}
                            color="text-primary-600"
                            bgColor="bg-primary-50"
                        />
                        <StatCard
                            label="Total Hours"
                            value={formatNumber(dateDifference.totalHours)}
                            sublabel="hours"
                            icon={<Clock className="w-4 h-4"  weight="duotone"/>}
                            color="text-emerald-600"
                            bgColor="bg-emerald-50"
                        />
                        <StatCard
                            label="Total Minutes"
                            value={formatNumber(dateDifference.totalMinutes)}
                            sublabel="minutes"
                            icon={<Clock className="w-4 h-4"  weight="duotone"/>}
                            color="text-amber-600"
                            bgColor="bg-amber-50"
                        />
                        <StatCard
                            label="Weekdays"
                            value={formatNumber(dateDifference.weekdaysOnly)}
                            sublabel="Mon to Fri, holidays not removed"
                            icon={<Briefcase className="w-4 h-4" />}
                            color="text-blue-600"
                            bgColor="bg-blue-50"
                        />
                        <StatCard
                            label="Weekend Days"
                            value={formatNumber(dateDifference.weekendsOnly)}
                            sublabel="Sat & Sun"
                            icon={<Sun className="w-4 h-4" />}
                            color="text-orange-600"
                            bgColor="bg-orange-50"
                        />
                        <StatCard
                            label="Total Months"
                            value={formatNumber(dateDifference.totalMonths)}
                            sublabel="months"
                            icon={<Calendar className="w-4 h-4"  weight="duotone"/>}
                            color="text-violet-600"
                            bgColor="bg-violet-50"
                        />
                    </div>

                    {/* Detailed breakdown */}
                    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-soft">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                            <Hash className="w-4 h-4 text-accent-500" />
                            Detailed Breakdown
                        </h3>
                        <div>
                            <DetailRow
                                icon={<Calendar className="w-4 h-4"  weight="duotone"/>}
                                label="Total days"
                                value={formatNumber(dateDifference.totalDays)}
                                color="text-primary-500"
                            />
                            <DetailRow
                                icon={<CalendarDots className="w-4 h-4" />}
                                label="Total weeks"
                                value={`${formatNumber(dateDifference.totalWeeks)} weeks, ${dateDifference.totalDays % 7} days`}
                                color="text-emerald-500"
                            />
                            <DetailRow
                                icon={<Clock className="w-4 h-4"  weight="duotone"/>}
                                label="Total seconds"
                                value={formatNumber(dateDifference.totalSeconds)}
                                color="text-amber-500"
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
