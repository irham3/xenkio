'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { Copy, Check, ArrowCounterClockwise, CaretRight } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import {
    MAX_PRICE,
    MAX_TAX_PERCENT,
    parseAmount,
    parsePercent,
    calculateDiscount,
    formatCents,
    type DiscountType,
} from '../lib/discount-math';

const QUICK_DISCOUNTS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75];
const DISCOUNT_TYPES: { value: DiscountType; label: string }[] = [
    { value: 'percent', label: '% off' },
    { value: 'amount', label: 'Amount off' },
];
const EXAMPLES = [
    { p: '100000', d: '10', label: '10% off 100K' },
    { p: '500000', d: '25', label: '25% off 500K' },
    { p: '1500000', d: '30', label: '30% off 1.5M' },
    { p: '2000000', d: '50', label: '50% off 2M' },
];
const keepNumeric = (raw: string) => raw.replace(/[^0-9.,]/g, '');

export function DiscountCalculator() {
    const [price, setPrice] = useState('250000');
    const [discount, setDiscount] = useState('20');
    const [additionalDiscount, setAdditionalDiscount] = useState('');
    const [taxRate, setTaxRate] = useState('');
    const [discountType, setDiscountType] = useState<DiscountType>('percent');
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [copiedField, setCopiedField] = useState<string | null>(null);

    const priceNum = parseAmount(price);
    const isPercent = discountType === 'percent';
    const discountNum = isPercent ? parsePercent(discount) : parseAmount(discount);
    const additionalNum = parsePercent(additionalDiscount);
    const taxNum = parsePercent(taxRate, MAX_TAX_PERCENT);

    let inputError: string | null = null;
    if (priceNum > MAX_PRICE) {
        inputError = 'Price is too large. The limit is 1,000,000,000,000.';
    } else if (isPercent && parseAmount(discount) > 100) {
        inputError = 'A discount cannot exceed 100%, so 100% is used.';
    } else if (!isPercent && discountNum > priceNum) {
        inputError = 'The amount off is more than the price, so the price is reduced to 0.';
    }

    const result =
        priceNum > 0 && priceNum <= MAX_PRICE
            ? calculateDiscount({
                  price: priceNum,
                  discountType,
                  discount: discountNum,
                  additionalPercent: additionalNum,
                  taxPercent: taxNum,
              })
            : null;
    const hasAdditional = additionalNum > 0;
    const hasTax = taxNum > 0;

    const handleCopy = useCallback(async (text: string, field: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedField(field);
            setTimeout(() => setCopiedField(null), 1500);
        } catch {
            toast.error('Could not copy. Select the value and copy it manually.');
        }
    }, []);

    const copyProps = (cents: number, field: string) => ({
        value: formatCents(cents),
        onCopy: () => handleCopy(formatCents(cents), field),
        copied: copiedField === field,
    });

    const handleReset = useCallback(() => {
        setPrice('');
        setDiscount('');
        setAdditionalDiscount('');
        setTaxRate('');
        setDiscountType('percent');
        setShowAdvanced(false);
    }, []);

    return (
        <div className="w-full space-y-5">
            {/* Main Calculator */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                <div className="grid lg:grid-cols-5 gap-0">
                    {/* Left: Inputs */}
                    <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100">
                        <div className="space-y-5">
                            {/* Price Input */}
                            <div className="space-y-1.5">
                                <label htmlFor="discount-price" className="text-sm font-semibold text-gray-800 block">
                                    Original Price
                                </label>
                                <input
                                    id="discount-price"
                                    type="text"
                                    inputMode="decimal"
                                    value={price}
                                    onChange={(e) => setPrice(keepNumeric(e.target.value))}
                                    aria-describedby={inputError ? 'discount-error' : undefined}
                                    placeholder="0"
                                    className="w-full h-14 text-xl font-semibold bg-gray-50 focus:bg-white border border-gray-200 rounded-xl px-4 outline-none transition-colors focus:border-primary-400 focus:ring-2 focus:ring-primary-100 text-gray-900 placeholder:text-gray-300"
                                />
                            </div>

                            {/* Discount Input */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="discount-value" className="text-sm font-semibold text-gray-800">
                                        Discount
                                    </label>
                                    <div role="group" aria-label="Discount type" className="flex gap-1 bg-gray-100 rounded-lg p-1">
                                        {DISCOUNT_TYPES.map((type) => (
                                            <button
                                                key={type.value}
                                                type="button"
                                                aria-pressed={discountType === type.value}
                                                onClick={() => {
                                                    if (type.value === discountType) return;
                                                    setDiscountType(type.value);
                                                    setDiscount('');
                                                }}
                                                className={cn(
                                                    'px-2.5 py-1 text-xs font-semibold rounded-md transition-all',
                                                    discountType === type.value
                                                        ? 'bg-white text-gray-900 shadow-sm'
                                                        : 'text-gray-500 hover:text-gray-700'
                                                )}
                                            >
                                                {type.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="relative">
                                    <input
                                        id="discount-value"
                                        type="text"
                                        inputMode="decimal"
                                        value={discount}
                                        onChange={(e) => setDiscount(keepNumeric(e.target.value))}
                                        aria-describedby={inputError ? 'discount-error' : undefined}
                                        placeholder="0"
                                        className="w-full h-12 text-lg font-semibold bg-gray-50 focus:bg-white border border-gray-200 rounded-xl px-4 pr-10 outline-none transition-colors focus:border-primary-400 focus:ring-2 focus:ring-primary-100 text-gray-900 placeholder:text-gray-300"
                                    />
                                    {isPercent && (
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-semibold pointer-events-none">
                                            %
                                        </span>
                                    )}
                                </div>
                                {inputError && (
                                    <p id="discount-error" role="alert" className="text-xs font-medium text-error-600">
                                        {inputError}
                                    </p>
                                )}
                            </div>

                            {/* Quick Presets */}
                            {isPercent && (
                            <div className="space-y-2">
                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wider block">
                                    Quick select
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    {QUICK_DISCOUNTS.map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            aria-pressed={discount === String(d)}
                                            onClick={() => setDiscount(String(d))}
                                            className={cn(
                                                'px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all',
                                                discount === String(d)
                                                    ? 'bg-primary-50 border-primary-200 text-primary-700'
                                                    : 'bg-gray-50 border-gray-150 text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                                            )}
                                        >
                                            {d}%
                                        </button>
                                    ))}
                                </div>
                            </div>
                            )}

                            {/* Divider */}
                            <div className="border-t border-gray-100" />

                            {/* Advanced Toggle */}
                            <button
                                type="button"
                                aria-expanded={showAdvanced}
                                onClick={() => setShowAdvanced(!showAdvanced)}
                                className="text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors flex items-center gap-1.5"
                            >
                                <CaretRight
                                    weight="bold"
                                    className={cn(
                                        'w-3.5 h-3.5 transition-transform',
                                        showAdvanced && 'rotate-90'
                                    )}
                                />
                                Additional discount &amp; tax
                            </button>

                            {showAdvanced && (
                                <div className="space-y-4 pt-1">
                                    {/* Additional Discount */}
                                    <div className="space-y-1.5">
                                        <label htmlFor="discount-additional" className="text-sm font-medium text-gray-600 block">
                                            Additional Discount
                                        </label>
                                        <p className="text-[11px] text-gray-400 -mt-0.5 mb-1">
                                            Applied after the first discount (stacked)
                                        </p>
                                        <div className="relative">
                                            <input
                                                id="discount-additional"
                                                type="text"
                                                inputMode="decimal"
                                                value={additionalDiscount}
                                                onChange={(e) => setAdditionalDiscount(keepNumeric(e.target.value))}
                                                placeholder="0"
                                                className="w-full h-11 text-base font-medium bg-gray-50 focus:bg-white border border-gray-200 rounded-xl px-4 pr-10 outline-none transition-colors focus:border-primary-400 focus:ring-2 focus:ring-primary-100 text-gray-900 placeholder:text-gray-300"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-medium pointer-events-none">
                                                %
                                            </span>
                                        </div>
                                    </div>

                                    {/* Tax */}
                                    <div className="space-y-1.5">
                                        <label htmlFor="discount-tax" className="text-sm font-medium text-gray-600 block">
                                            Tax Rate
                                        </label>
                                        <p className="text-[11px] text-gray-400 -mt-0.5 mb-1">
                                            Applied on the discounted price
                                        </p>
                                        <div className="relative">
                                            <input
                                                id="discount-tax"
                                                type="text"
                                                inputMode="decimal"
                                                value={taxRate}
                                                onChange={(e) => setTaxRate(keepNumeric(e.target.value))}
                                                placeholder="0"
                                                className="w-full h-11 text-base font-medium bg-gray-50 focus:bg-white border border-gray-200 rounded-xl px-4 pr-10 outline-none transition-colors focus:border-primary-400 focus:ring-2 focus:ring-primary-100 text-gray-900 placeholder:text-gray-300"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-medium pointer-events-none">
                                                %
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Reset Button */}
                            <div className="pt-2">
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <ArrowCounterClockwise className="w-3 h-3"  weight="duotone"/>
                                    Reset
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right: Results */}
                    <div aria-live="polite" className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col" style={{ minHeight: '340px' }}>
                        {!result ? (
                            <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
                                <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                                    <ArrowCounterClockwise className="w-6 h-6 text-gray-400"  weight="duotone"/>
                                </div>
                                <p className="text-sm font-medium text-gray-600 mb-0.5">Enter a price</p>
                                <p className="text-xs text-gray-400">Type the original price to see the result</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <h3 className="text-sm font-semibold text-gray-800">
                                    Price Breakdown
                                </h3>

                                {/* Final Price | Highlight */}
                                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                                    <div className="text-center">
                                        <span className="text-[11px] text-gray-400 uppercase tracking-wider font-semibold block mb-1">
                                            {hasTax ? 'Final Price (incl. tax)' : 'Final Price'}
                                        </span>
                                        <p className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
                                            {formatCents(result.finalPrice)}
                                        </p>
                                        {result.effectiveDiscount > 0 && (
                                            <span className="inline-block mt-3 px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                                                You save {result.effectiveDiscount % 1 === 0 ? result.effectiveDiscount : result.effectiveDiscount.toFixed(1)}%
                                            </span>
                                        )}
                                    </div>

                                    {/* Copy */}
                                    <div className="flex justify-center mt-4">
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(formatCents(result.finalPrice), 'final')}
                                            className={cn(
                                                'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-all',
                                                copiedField === 'final'
                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                            )}
                                        >
                                            {copiedField === 'final' ? (
                                                <><Check className="w-3.5 h-3.5"  weight="duotone"/> Copied</>
                                            ) : (
                                                <><Copy className="w-3.5 h-3.5"  weight="duotone"/> Copy</>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Breakdown Rows */}
                                <div className="space-y-2.5">
                                    {/* Original */}
                                    <BreakdownRow
                                        label="Original price"
                                        {...copyProps(result.price, 'original')}
                                    />

                                    {/* First Discount */}
                                    <BreakdownRow
                                        label={isPercent ? `Discount (${discountNum}%)` : 'Discount'}
                                        variant="saving"
                                        {...copyProps(result.firstSaving, 'saving1')}
                                        value={`− ${formatCents(result.firstSaving)}`}
                                    />

                                    {/* After First */}
                                    {hasAdditional && (
                                        <>
                                            <BreakdownRow
                                                label="After first discount"
                                                value={formatCents(result.afterFirst)}
                                                variant="subtotal"
                                            />
                                            <BreakdownRow
                                                label={`Additional discount (${additionalNum}%)`}
                                                variant="saving"
                                                {...copyProps(result.secondSaving, 'saving2')}
                                                value={`− ${formatCents(result.secondSaving)}`}
                                            />
                                        </>
                                    )}

                                    {/* Tax */}
                                    {hasTax && (
                                        <>
                                            <BreakdownRow
                                                label="Subtotal"
                                                value={formatCents(result.subtotal)}
                                                variant="subtotal"
                                            />
                                            <BreakdownRow
                                                label={`Tax (${taxNum}%)`}
                                                variant="tax"
                                                {...copyProps(result.taxAmount, 'tax')}
                                                value={`+ ${formatCents(result.taxAmount)}`}
                                            />
                                        </>
                                    )}

                                    {/* Total Savings */}
                                    {result.totalSaving > 0 && (
                                        <div className="pt-2 mt-2 border-t border-gray-100">
                                            <BreakdownRow
                                                label="Total savings"
                                                variant="total-saving"
                                                {...copyProps(result.totalSaving, 'total-saving')}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Stacked Discount Note */}
                                {isPercent && hasAdditional && discountNum > 0 && (
                                    <p className="text-[11px] text-gray-400 leading-relaxed pt-1">
                                        Note: Two stacked discounts of {discountNum}% + {additionalNum}% result in an
                                        effective discount of {result.effectiveDiscount.toFixed(1)}%, not {discountNum + additionalNum}%.
                                        The second discount is applied to the already-reduced price.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Quick Examples */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 lg:p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-800 mb-4">Common Calculations</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {EXAMPLES.map((ex) => (
                        <button
                            key={ex.label}
                            type="button"
                            onClick={() => {
                                setDiscountType('percent');
                                setPrice(ex.p);
                                setDiscount(ex.d);
                            }}
                            className={cn(
                                'p-3 rounded-xl border text-left transition-all',
                                isPercent && price === ex.p && discount === ex.d
                                    ? 'border-primary-200 bg-primary-50'
                                    : 'border-gray-100 bg-gray-50/50 hover:bg-gray-50 hover:border-gray-200'
                            )}
                        >
                            <p className="text-xs font-medium text-gray-800">{ex.label}</p>
                            <p className="text-[11px] text-gray-400 mt-0.5">
                                = {formatCents(Number(ex.p) * (100 - Number(ex.d)))}
                            </p>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ─── Sub-components ─── */

function BreakdownRow({
    label,
    value,
    variant = 'default',
    onCopy,
    copied,
}: {
    label: string;
    value: string;
    variant?: 'default' | 'saving' | 'tax' | 'subtotal' | 'total-saving';
    onCopy?: () => void;
    copied?: boolean;
}) {
    const valueColor = {
        default: 'text-gray-900',
        saving: 'text-emerald-600',
        tax: 'text-amber-600',
        subtotal: 'text-gray-500',
        'total-saving': 'text-emerald-700 font-semibold',
    }[variant];

    return (
        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-100">
            <span className="text-sm text-gray-500">{label}</span>
            <div className="flex items-center gap-2">
                <span className={cn('text-sm font-medium tabular-nums', valueColor)}>{value}</span>
                {onCopy && (
                    <button
                        type="button"
                        onClick={onCopy}
                        aria-label={`Copy ${label.toLowerCase()}`}
                        className={cn(
                            'p-1 rounded-md transition-all',
                            copied
                                ? 'text-emerald-500 bg-emerald-50'
                                : 'text-gray-400 hover:text-gray-600'
                        )}
                        title="Copy"
                    >
                        {copied ? <Check className="w-3 h-3"  weight="duotone"/> : <Copy className="w-3 h-3"  weight="duotone"/>}
                    </button>
                )}
            </div>
        </div>
    );
}
