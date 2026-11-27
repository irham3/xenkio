'use client';

import { useSplitBill } from '../hooks/use-split-bill';
import { PeopleManager } from './people-manager';
import { ItemManager } from './item-manager';
import { BillSummary } from './bill-summary';
import { NumberInput } from './number-input';
import { buildReceiptRows, receiptToText } from '../lib/receipt';
import { exportReceiptPdf } from '../lib/export-pdf';
import { MAX_AMOUNT, MAX_PERCENT, formatMoney, toMinor } from '../lib/split-math';
import { POPULAR_CURRENCIES } from '../constants';
import { Sliders, Percent, CreditCard, User, Hash } from '@phosphor-icons/react/dist/ssr';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useState } from 'react';
import { toast } from 'sonner';

export function SplitBillCalculator() {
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
        updateGlobalSettings
    } = useSplitBill();

    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const paymentInfo = {
        method: state.paymentMethod,
        accountName: state.paymentAccountName,
        accountNumber: state.paymentAccountNumber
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
            toast.error('Could not create the PDF. Please try again.');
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
        <TooltipProvider>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start w-full max-w-[1400px] mx-auto min-h-[calc(100vh-140px)]">
                {/* Left Column: Input (People & Items & Settings) */}
                <div className="xl:col-span-8 space-y-6">

                    {/* Unified Top Banner / Settings */}
                    <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
                        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-50">
                            <Sliders className="w-5 h-5 text-gray-500"  weight="duotone"/>
                            <h3 className="font-semibold text-gray-800">Global Settings</h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                                <label htmlFor="bill-currency" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Currency</label>
                                <select
                                    id="bill-currency"
                                    className="w-full h-10 px-3 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all cursor-pointer"
                                    value={state.currency.code}
                                    onChange={(e) => {
                                        const curr = POPULAR_CURRENCIES.find(c => c.code === e.target.value);
                                        if (curr) updateGlobalSettings({ currency: curr });
                                    }}
                                >
                                    {POPULAR_CURRENCIES.map(curr => (
                                        <option key={curr.code} value={curr.code}>{curr.code} ({curr.symbol}) - {curr.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label htmlFor="bill-tax" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Tax %</label>
                                <div className="relative">
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                                        <Percent className="w-4 h-4" />
                                    </div>
                                    <NumberInput
                                        id="bill-tax"
                                        value={state.taxPercentage}
                                        max={MAX_PERCENT}
                                        placeholder="0"
                                        onValueChange={(taxPercentage) => updateGlobalSettings({ taxPercentage })}
                                        className="w-full h-10 px-3 pr-8 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="bill-service" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Service Charge %</label>
                                <div className="relative">
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                                        <Percent className="w-4 h-4" />
                                    </div>
                                    <NumberInput
                                        id="bill-service"
                                        value={state.serviceChargePercentage}
                                        max={MAX_PERCENT}
                                        placeholder="0"
                                        onValueChange={(serviceChargePercentage) => updateGlobalSettings({ serviceChargePercentage })}
                                        className="w-full h-10 px-3 pr-8 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="bill-discount" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Global Discount</label>
                                <div className="relative">
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                                        {state.currency.symbol}
                                    </div>
                                    <NumberInput
                                        id="bill-discount"
                                        value={state.discountAmount}
                                        max={MAX_AMOUNT}
                                        placeholder="0"
                                        onValueChange={(discountAmount) => updateGlobalSettings({ discountAmount })}
                                        className="w-full h-10 pl-10 pr-3 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                    />
                                </div>
                            </div>
                        </div>

                        <p className="mt-3 text-xs text-gray-500">
                            Applied in this order: discount, then service charge, then tax on the discounted amount plus service.
                        </p>
                        {discountCapped && (
                            <p role="alert" className="mt-1 text-xs font-medium text-error-600">
                                The discount is larger than the subtotal, so only {formatMoney(summary.discountTotal, state.currency)} is applied.
                            </p>
                        )}

                        {/* Payment Destination Settings */}
                        <div className="mt-6 pt-6 border-t border-gray-50">
                            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <CreditCard className="w-3.5 h-3.5" />
                                Payment Instructions (Optional)
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-1.5">
                                    <label htmlFor="pay-method" className="text-[10px] font-semibold text-gray-500 uppercase flex items-center gap-1.5">
                                        <CreditCard className="w-3 h-3 text-gray-400" />
                                        Bank / Method
                                    </label>
                                    <input
                                        id="pay-method"
                                        placeholder="e.g. BCA, GoPay"
                                        value={state.paymentMethod}
                                        onChange={(e) => updateGlobalSettings({ paymentMethod: e.target.value })}
                                        className="w-full h-9 px-3 text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="pay-name" className="text-[10px] font-semibold text-gray-500 uppercase flex items-center gap-1.5">
                                        <User className="w-3 h-3 text-gray-400"  weight="duotone"/>
                                        Account Name
                                    </label>
                                    <input
                                        id="pay-name"
                                        placeholder="e.g. John Doe"
                                        value={state.paymentAccountName}
                                        onChange={(e) => updateGlobalSettings({ paymentAccountName: e.target.value })}
                                        className="w-full h-9 px-3 text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="pay-number" className="text-[10px] font-semibold text-gray-500 uppercase flex items-center gap-1.5">
                                        <Hash className="w-3 h-3 text-gray-400" />
                                        Account Number
                                    </label>
                                    <input
                                        id="pay-number"
                                        placeholder="e.g. 12345678"
                                        value={state.paymentAccountNumber}
                                        onChange={(e) => updateGlobalSettings({ paymentAccountNumber: e.target.value })}
                                        className="w-full h-9 px-3 text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <PeopleManager
                        people={state.people}
                        onAddPerson={addPerson}
                        onRemovePerson={removePerson}
                    />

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
                </div>

                {/* Right Column: Output (Summary & Breakdowns) */}
                <div className="xl:col-span-4 xl:sticky xl:top-6 xl:h-[calc(100vh-48px)]">
                    <BillSummary
                        summary={summary}
                        currency={state.currency}
                        isExporting={isGeneratingPdf}
                        onExportPdf={handleExportPdf}
                        onShare={handleShare}
                        paymentInfo={paymentInfo}
                    />
                </div>
            </div>

        </TooltipProvider>
    );
}
