import { motion, AnimatePresence } from 'motion/react';
import { EmptyState } from '@/components/shared';
import { UNIT_OPTIONS } from '../constants';
import type { UseDateCalculatorReturn } from '../hooks/use-date-calculator';

type AddSubtractResultProps = Pick<
    UseDateCalculatorReturn,
    'addSubtractResult' | 'amount' | 'unit' | 'operation'
>;

export function AddSubtractResult({ addSubtractResult, amount, unit, operation }: AddSubtractResultProps) {
    const isAddSubtractCalculated = addSubtractResult !== null;
    const unitOption = UNIT_OPTIONS.find((o) => o.value === unit) ?? UNIT_OPTIONS[0];
    const unitLabel = Number(amount) === 1 ? unitOption.singular : `${unitOption.singular}s`;

    return (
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
                        className="flex h-full"
                    >
                        <EmptyState>Pick a date and amount to add or subtract</EmptyState>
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
                                <h3 className="text-sm font-semibold text-ink">
                                    Result
                                </h3>

                                {/* Result Date */}
                                <div className="p-6 panel">
                                    <div className="text-center space-y-2">
                                        <p className="text-xs text-gray-600 font-medium">
                                            {amount} {unitLabel}{' '}
                                            {operation === 'add' ? 'after' : 'before'}
                                        </p>
                                        <p className="text-2xl md:text-3xl font-semibold text-ink tracking-tight">
                                            {addSubtractResult.formattedDate}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            {addSubtractResult.dayOfWeek}
                                        </p>
                                    </div>
                                </div>

                                {/* Additional info */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                        <p className="text-xs text-gray-600 mb-1">
                                            ISO week number
                                        </p>
                                        <p className="text-lg font-semibold text-ink">
                                            {addSubtractResult.weekNumber}
                                        </p>
                                    </div>
                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                        <p className="text-xs text-gray-600 mb-1">
                                            Day of year
                                        </p>
                                        <p className="text-lg font-semibold text-ink">
                                            {addSubtractResult.dayOfYear}
                                        </p>
                                    </div>
                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                        <p className="text-xs text-gray-600 mb-1">
                                            Leap year
                                        </p>
                                        <p className="text-lg font-semibold text-ink">
                                            {addSubtractResult.isLeapYear
                                                ? 'Yes'
                                                : 'No'}
                                        </p>
                                    </div>
                                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                                        <p className="text-xs text-gray-600 mb-1">
                                            Days in month
                                        </p>
                                        <p className="text-lg font-semibold text-ink">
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
    );
}
