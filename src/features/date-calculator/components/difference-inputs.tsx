import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { parseDateString, addDays, toDateString } from '../lib/date-utils';
import type { UseDateCalculatorReturn } from '../hooks/use-date-calculator';

type DifferenceInputsProps = Pick<
    UseDateCalculatorReturn,
    | 'today'
    | 'startDateStr'
    | 'setStartDateStr'
    | 'endDateStr'
    | 'setEndDateStr'
    | 'includeEnd'
    | 'setIncludeEnd'
    | 'differenceError'
    | 'resetAll'
    | 'setToday'
>;

export function DifferenceInputs({
    today,
    startDateStr,
    setStartDateStr,
    endDateStr,
    setEndDateStr,
    includeEnd,
    setIncludeEnd,
    differenceError,
    resetAll,
    setToday,
}: DifferenceInputsProps) {
    const todayDate = parseDateString(today);
    const daysAgo = (days: number) => (todayDate ? toDateString(addDays(todayDate, -days)) : '');
    const presets = [
        { label: 'This year', start: today && `${today.slice(0, 4)}-01-01` },
        { label: 'Last 90 days', start: daysAgo(90) },
        { label: 'Last 30 days', start: daysAgo(30) },
    ];

    return (
        <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100">
            <div className="space-y-5">
                {/* Start Date */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label
                            htmlFor="start-date"
                            className="text-sm font-semibold text-ink"
                        >
                            Start date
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
                            className="text-sm font-semibold text-ink"
                        >
                            End date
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
                    <p className="text-xs font-medium text-gray-600 mb-2">
                        Quick presets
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
                                        'px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors',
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
                                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 transition-colors"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
