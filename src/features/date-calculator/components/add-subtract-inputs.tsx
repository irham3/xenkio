import { Plus, Minus, CaretDown } from '@phosphor-icons/react/dist/ssr';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { MAX_AMOUNT } from '../lib/date-utils';
import { UNIT_OPTIONS } from '../constants';
import type { UseDateCalculatorReturn } from '../hooks/use-date-calculator';

type AddSubtractInputsProps = Pick<
    UseDateCalculatorReturn,
    | 'baseDateStr'
    | 'setBaseDateStr'
    | 'amount'
    | 'setAmount'
    | 'unit'
    | 'setUnit'
    | 'operation'
    | 'setOperation'
    | 'addSubtractError'
    | 'setToday'
>;

export function AddSubtractInputs({
    baseDateStr,
    setBaseDateStr,
    amount,
    setAmount,
    unit,
    setUnit,
    operation,
    setOperation,
    addSubtractError,
    setToday,
}: AddSubtractInputsProps) {

    return (
        <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100">
            <div className="space-y-5">
                {/* Base Date */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label
                            htmlFor="base-date"
                            className="text-sm font-semibold text-ink"
                        >
                            Start date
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
                    <p id="operation-label" className="text-sm font-semibold text-ink">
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
                                        'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg border transition-colors',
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
                        className="text-sm font-semibold text-ink"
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
                        className="text-sm font-semibold text-ink"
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
                            className="field w-full h-12 text-base font-semibold px-3 pr-10 appearance-none cursor-pointer"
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
                    <p className="text-xs font-medium text-gray-600 mb-2">
                        Quick amounts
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
                                    'px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors',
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
    );
}
