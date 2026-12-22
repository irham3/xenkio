'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { ErrorSlip } from '@/components/tools/spread';
import { Blank, BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import {
    MAX_PRICE,
    MAX_TAX_PERCENT,
    parseAmount,
    parsePercent,
    calculateDiscount,
    formatCents,
    type DiscountType,
} from '../lib/discount-math';
import { PriceTag } from './price-tag';

const QUICK_DISCOUNTS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75];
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

    const percentOff = (value: number) => (value % 1 === 0 ? String(value) : value.toFixed(1));

    // Every money figure on the receipt copies itself when pressed
    const copyable = (label: string, cents: number, sign = '') => ({
        label,
        value: (
            <button
                type="button"
                aria-label={`Copy ${label.toLowerCase()}`}
                onClick={() => handleCopy(formatCents(cents), label)}
                className="-my-2 min-h-11 underline decoration-dotted underline-offset-4"
            >
                {copiedField === label ? 'Copied' : `${sign}${formatCents(cents)}`}
            </button>
        ),
    });
    const rows = result
        ? [
              copyable('Original price', result.price),
              copyable(isPercent ? `Discount (${discountNum}%)` : 'Discount', result.firstSaving, '− '),
              ...(hasAdditional
                  ? [
                        { label: 'After first discount', value: formatCents(result.afterFirst) },
                        copyable(`Additional discount (${additionalNum}%)`, result.secondSaving, '− '),
                    ]
                  : []),
              ...(hasTax
                  ? [
                        { label: 'Subtotal', value: formatCents(result.subtotal) },
                        copyable(`Tax (${taxNum}%)`, result.taxAmount, '+ '),
                    ]
                  : []),
              ...(result.totalSaving > 0 ? [copyable('Total savings', result.totalSaving)] : []),
          ]
        : [];

    return (
        <Worksheet
            aside={
                result ? (
                    <Receipt
                        label={hasTax ? 'You pay, tax included' : 'You pay'}
                        value={formatCents(result.finalPrice)}
                        rows={rows}
                    >
                        <button
                            type="button"
                            className="link-action"
                            onClick={() => handleCopy(formatCents(result.finalPrice), 'final')}
                        >
                            {copiedField === 'final' ? 'Copied' : 'Copy final price'}
                        </button>
                    </Receipt>
                ) : (
                    <Receipt label="You pay" value="?">
                        <p>Enter a price to see the result</p>
                    </Receipt>
                )
            }
        >
            <Sentence>
                Something costs{' '}
                <Blank
                    id="discount-price"
                    aria-label="Original price"
                    aria-describedby={inputError ? 'discount-error' : undefined}
                    placeholder="0"
                    value={price}
                    onChange={(value) => setPrice(keepNumeric(value))}
                />{' '}
                with{' '}
                <span className="whitespace-nowrap">
                    <Blank
                        id="discount-value"
                        aria-label="Discount"
                        aria-describedby={inputError ? 'discount-error' : undefined}
                        placeholder="0"
                        value={discount}
                        onChange={(value) => setDiscount(keepNumeric(value))}
                    />{' '}
                    <BlankSelect
                        aria-label="Discount type"
                        value={discountType}
                        onChange={(event) => {
                            setDiscountType(event.target.value === 'amount' ? 'amount' : 'percent');
                            setDiscount('');
                        }}
                    >
                        <option value="percent">% off</option>
                        <option value="amount">off</option>
                    </BlankSelect>
                </span>
                , then{' '}
                <span className="whitespace-nowrap">
                    <Blank
                        id="discount-additional"
                        aria-label="Additional discount percent, applied after the first"
                        placeholder="0"
                        value={additionalDiscount}
                        onChange={(value) => setAdditionalDiscount(keepNumeric(value))}
                    />{' '}
                    %
                </span>{' '}
                more off, plus{' '}
                <span className="whitespace-nowrap">
                    <Blank
                        id="discount-tax"
                        aria-label="Tax rate percent, applied to the discounted price"
                        placeholder="0"
                        value={taxRate}
                        onChange={(value) => setTaxRate(keepNumeric(value))}
                    />{' '}
                    % tax
                </span>
            </Sentence>
            {inputError && (
                <div id="discount-error">
                    <ErrorSlip>{inputError}</ErrorSlip>
                </div>
            )}
            {isPercent && (
                <div className="mt-2 flex flex-wrap items-center gap-x-4">
                    {QUICK_DISCOUNTS.map((value) => (
                        <button
                            key={value}
                            type="button"
                            className="link-action min-w-11 justify-center"
                            onClick={() => setDiscount(String(value))}
                        >
                            {value}%
                        </button>
                    ))}
                </div>
            )}
            <div className="flex flex-wrap items-center gap-x-5">
                {EXAMPLES.map((example) => (
                    <button
                        key={example.label}
                        type="button"
                        className="link-action"
                        onClick={() => {
                            setDiscountType('percent');
                            setPrice(example.p);
                            setDiscount(example.d);
                        }}
                    >
                        {example.label}
                    </button>
                ))}
            </div>
            {result && (
                <PriceTag
                    was={formatCents(result.price)}
                    now={formatCents(result.finalPrice)}
                    off={result.effectiveDiscount > 0 ? percentOff(result.effectiveDiscount) : null}
                />
            )}
            {isPercent && hasAdditional && discountNum > 0 && result && (
                <p className="mt-4 text-gray-600">
                    {discountNum}% + {additionalNum}% is {result.effectiveDiscount.toFixed(1)}% off in total, not{' '}
                    {discountNum + additionalNum}%
                </p>
            )}
        </Worksheet>
    );
}
