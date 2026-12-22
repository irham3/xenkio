'use client';

import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ErrorSlip } from '@/components/tools/spread';
import { Worksheet } from '@/components/tools/worksheet';
import { useSplitBill } from '../hooks/use-split-bill';
import { PeopleManager } from './people-manager';
import { ItemManager } from './item-manager';
import { BillSummary } from './bill-summary';
import { NumberInput } from './number-input';
import { buildReceiptRows, receiptToText } from '../lib/receipt';
import { exportReceiptPdf } from '../lib/export-pdf';
import { MAX_AMOUNT, MAX_PERCENT, formatMoney, toMinor } from '../lib/split-math';
import { POPULAR_CURRENCIES } from '../constants';

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
    return (
        <div className="min-w-0">
            <label htmlFor={id} className="font-medium text-ink">
                {label}
            </label>
            <div className="mt-1">{children}</div>
        </div>
    );
}

export function SplitBillCalculator({ modes }: { modes: ReactNode }) {
    const {
        state,
        summary,
        addPerson,
        removePerson,
        addItem,
        updateItem,
        removeItem,
        toggleItemPerson,
        toggleAllPeopleForItem,
        updateGlobalSettings,
    } = useSplitBill();

    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const paymentInfo = {
        method: state.paymentMethod,
        accountName: state.paymentAccountName,
        accountNumber: state.paymentAccountNumber,
    };
    const receiptRows = () => buildReceiptRows(summary, state.currency, paymentInfo, new Date());
    const discountCapped = toMinor(state.discountAmount, state.currency.decimals) > summary.subtotal;

    const handleExportPdf = async () => {
        if (isGeneratingPdf) return;
        setIsGeneratingPdf(true);
        try {
            await exportReceiptPdf(receiptRows(), `split-bill-receipt-${Date.now()}.pdf`);
        } catch (error) {
            console.error('Failed to generate PDF:', error);
            toast.error('Could not create the PDF. Try again.');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const handleShare = async () => {
        const text = receiptToText(receiptRows());
        try {
            if (typeof navigator.share === 'function') {
                await navigator.share({ title: 'Split bill', text });
            } else {
                await navigator.clipboard.writeText(text);
                toast.success('Summary copied to the clipboard');
            }
        } catch (error) {
            // Closing the share sheet is not a failure.
            if (error instanceof DOMException && error.name === 'AbortError') return;
            toast.error('Could not share the summary.');
        }
    };

    return (
        <Worksheet
            aside={
                <BillSummary
                    summary={summary}
                    currency={state.currency}
                    isExporting={isGeneratingPdf}
                    onExportPdf={handleExportPdf}
                    onShare={handleShare}
                    paymentInfo={paymentInfo}
                />
            }
        >
            <div className="space-y-8">
                {modes}
                <PeopleManager people={state.people} onAddPerson={addPerson} onRemovePerson={removePerson} />

                <ItemManager
                    people={state.people}
                    items={state.items}
                    currency={state.currency}
                    onAddItem={addItem}
                    onUpdateItem={updateItem}
                    onRemoveItem={removeItem}
                    onTogglePerson={toggleItemPerson}
                    onToggleAllPeople={toggleAllPeopleForItem}
                />

                <section>
                    <h2 className="text-xl font-semibold text-ink">Tax and discount</h2>
                    <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <Field id="bill-currency" label="Currency">
                            <select
                                id="bill-currency"
                                className="field cursor-pointer"
                                value={state.currency.code}
                                onChange={(e) => {
                                    const curr = POPULAR_CURRENCIES.find((c) => c.code === e.target.value);
                                    if (curr) updateGlobalSettings({ currency: curr });
                                }}
                            >
                                {POPULAR_CURRENCIES.map((curr) => (
                                    <option key={curr.code} value={curr.code}>
                                        {curr.code} ({curr.symbol}) - {curr.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field id="bill-tax" label="Tax %">
                            <NumberInput
                                id="bill-tax"
                                value={state.taxPercentage}
                                max={MAX_PERCENT}
                                placeholder="0"
                                onValueChange={(taxPercentage) => updateGlobalSettings({ taxPercentage })}
                                className="field"
                            />
                        </Field>
                        <Field id="bill-service" label="Service charge %">
                            <NumberInput
                                id="bill-service"
                                value={state.serviceChargePercentage}
                                max={MAX_PERCENT}
                                placeholder="0"
                                onValueChange={(serviceChargePercentage) =>
                                    updateGlobalSettings({ serviceChargePercentage })
                                }
                                className="field"
                            />
                        </Field>
                        <Field id="bill-discount" label={`Discount (${state.currency.symbol})`}>
                            <NumberInput
                                id="bill-discount"
                                value={state.discountAmount}
                                max={MAX_AMOUNT}
                                placeholder="0"
                                onValueChange={(discountAmount) => updateGlobalSettings({ discountAmount })}
                                className="field"
                            />
                        </Field>
                    </div>
                    <p className="mt-2 text-gray-600">
                        Order: discount, service charge, then tax on the discounted amount plus service
                    </p>
                    {discountCapped && (
                        <div className="mt-2">
                            <ErrorSlip>
                                The discount is larger than the subtotal, so only{' '}
                                {formatMoney(summary.discountTotal, state.currency)} is applied.
                            </ErrorSlip>
                        </div>
                    )}
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-ink">How to pay you back (optional)</h2>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <Field id="pay-method" label="Bank or method">
                            <input
                                id="pay-method"
                                placeholder="e.g. BCA, GoPay"
                                value={state.paymentMethod}
                                onChange={(e) => updateGlobalSettings({ paymentMethod: e.target.value })}
                                className="field"
                            />
                        </Field>
                        <Field id="pay-name" label="Account name">
                            <input
                                id="pay-name"
                                placeholder="e.g. John Doe"
                                value={state.paymentAccountName}
                                onChange={(e) => updateGlobalSettings({ paymentAccountName: e.target.value })}
                                className="field"
                            />
                        </Field>
                        <Field id="pay-number" label="Account number">
                            <input
                                id="pay-number"
                                placeholder="e.g. 12345678"
                                value={state.paymentAccountNumber}
                                onChange={(e) => updateGlobalSettings({ paymentAccountNumber: e.target.value })}
                                className="field"
                            />
                        </Field>
                    </div>
                </section>
            </div>
        </Worksheet>
    );
}
