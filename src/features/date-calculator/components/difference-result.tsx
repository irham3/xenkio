import { motion, AnimatePresence } from 'motion/react';
import { Calendar } from '@phosphor-icons/react/dist/ssr';
import { EmptyState } from '@/components/shared';
import { formatNumber } from '../lib/date-utils';
import type { UseDateCalculatorReturn } from '../hooks/use-date-calculator';

type DifferenceResultProps = Pick<UseDateCalculatorReturn, 'dateDifference' | 'isReversed'>;

export function DifferenceResult({ dateDifference, isReversed }: DifferenceResultProps) {
    const isDifferenceCalculated = dateDifference !== null;

    return (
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
                        className="flex h-full"
                    >
                        <EmptyState>Pick a start and end date to see the difference</EmptyState>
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
                                <h3 className="text-sm font-semibold text-ink">
                                    Date difference
                                </h3>
                                {isReversed && (
                                    <p className="text-xs text-gray-600">
                                        The end date is before the start date, so this is the time from the end date to the start date.
                                    </p>
                                )}

                                {/* Primary result */}
                                <div className="p-6 panel">
                                    <div className="text-center">
                                        <div className="flex items-center justify-center gap-3 mb-3">
                                            {dateDifference.years > 0 && (
                                                <>
                                                    <div className="text-center">
                                                        <p className="text-4xl md:text-5xl font-semibold text-ink tracking-tight">
                                                            {dateDifference.years}
                                                        </p>
                                                        <p className="text-sm text-gray-600 font-medium">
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
                                                        <p className="text-4xl md:text-5xl font-semibold text-ink tracking-tight">
                                                            {dateDifference.months}
                                                        </p>
                                                        <p className="text-sm text-gray-600 font-medium">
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
                                                <p className="text-4xl md:text-5xl font-semibold text-ink tracking-tight">
                                                    {dateDifference.days}
                                                </p>
                                                <p className="text-sm text-gray-600 font-medium">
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
                                            <p className="text-xs text-gray-600">
                                                Total
                                            </p>
                                            <p className="text-sm font-semibold text-ink">
                                                {formatNumber(
                                                    dateDifference.totalDays
                                                )}{' '}
                                                days
                                            </p>
                                        </div>
                                        <p className="text-xs text-gray-600">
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
    );
}
