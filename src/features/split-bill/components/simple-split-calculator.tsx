import { useState } from 'react';
import { POPULAR_CURRENCIES } from '../constants';
import { NumberInput } from './number-input';
import {
    MAX_AMOUNT,
    MAX_PEOPLE,
    MAX_PERCENT,
    computeCharges,
    formatMoney,
    splitEvenly,
    toMinor,
} from '../lib/split-math';
import { Percent, Users, Receipt } from '@phosphor-icons/react/dist/ssr';

export function SimpleSplitCalculator() {
    const [currencyCode, setCurrencyCode] = useState('IDR');
    const [subtotal, setSubtotal] = useState(0);
    const [numPeople, setNumPeople] = useState(2);
    const [taxPercentage, setTaxPercentage] = useState(0);
    const [serviceChargePercentage, setServiceChargePercentage] = useState(0);
    const [discountAmount, setDiscountAmount] = useState(0);

    const currency = POPULAR_CURRENCIES.find(c => c.code === currencyCode) || POPULAR_CURRENCIES[0];
    const money = (value: number) => formatMoney(value, currency);

    const subtotalMinor = toMinor(subtotal, currency.decimals);
    const { discountTotal, serviceChargeTotal, taxTotal, grandTotal } = computeCharges(
        subtotalMinor,
        toMinor(discountAmount, currency.decimals),
        serviceChargePercentage,
        taxPercentage
    );

    const people = Math.max(1, numPeople);
    const shares = splitEvenly(grandTotal, people);
    const high = shares[0];
    const low = shares[people - 1];
    const highCount = shares.filter((share) => share === high).length;

    return (
        <div className="grid lg:grid-cols-2 gap-8 items-start">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
                <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                    <Receipt className="w-5 h-5 text-gray-400" />
                    <h2 className="text-lg font-bold text-gray-800">Bill Details</h2>
                </div>

                <div className="space-y-4">
                    <div>
                        <label htmlFor="simple-currency" className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Currency</label>
                        <select
                            id="simple-currency"
                            value={currencyCode}
                            onChange={(e) => setCurrencyCode(e.target.value)}
                            className="w-full h-11 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-primary-500/20 outline-none"
                        >
                            {POPULAR_CURRENCIES.map(c => (
                                <option key={c.code} value={c.code}>{c.code} ({c.symbol}) - {c.name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="simple-subtotal" className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Total Bill / Subtotal</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{currency.symbol}</span>
                            <NumberInput
                                id="simple-subtotal"
                                value={subtotal}
                                max={MAX_AMOUNT}
                                placeholder="0"
                                onValueChange={setSubtotal}
                                className="w-full h-12 pl-12 pr-4 text-lg font-bold bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="simple-people" className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Number of People</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><Users className="w-5 h-5"  weight="duotone"/></span>
                            <NumberInput
                                id="simple-people"
                                value={numPeople}
                                max={MAX_PEOPLE}
                                integer
                                placeholder="1"
                                onValueChange={setNumPeople}
                                className="w-full h-12 pl-12 pr-4 text-lg font-bold bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                            <label htmlFor="simple-tax" className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Tax %</label>
                            <div className="relative">
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"><Percent className="w-4 h-4" /></span>
                                <NumberInput
                                    id="simple-tax"
                                    value={taxPercentage}
                                    max={MAX_PERCENT}
                                    placeholder="0"
                                    onValueChange={setTaxPercentage}
                                    className="w-full h-11 px-4 pr-10 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="simple-service" className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Service Charge %</label>
                            <div className="relative">
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"><Percent className="w-4 h-4" /></span>
                                <NumberInput
                                    id="simple-service"
                                    value={serviceChargePercentage}
                                    max={MAX_PERCENT}
                                    placeholder="0"
                                    onValueChange={setServiceChargePercentage}
                                    className="w-full h-11 px-4 pr-10 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="simple-discount" className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Discount Amount</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">{currency.symbol}</span>
                            <NumberInput
                                id="simple-discount"
                                value={discountAmount}
                                max={MAX_AMOUNT}
                                placeholder="0"
                                onValueChange={setDiscountAmount}
                                className="w-full h-11 pl-12 pr-4 text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div aria-live="polite" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm lg:sticky lg:top-6">
                <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-50">
                    <span className="w-2 h-6 bg-primary-600 rounded-full" />
                    <h3 className="text-lg font-bold text-gray-900 tracking-tight">Summary Breakdown</h3>
                </div>

                <div className="space-y-4 mb-8">
                    <div className="flex justify-between items-center">
                        <span className="text-gray-500 font-medium">Subtotal</span>
                        <span className="text-gray-900 font-semibold">{money(subtotalMinor)}</span>
                    </div>
                    {discountTotal > 0 && (
                        <div className="flex justify-between items-center text-amber-600 font-medium bg-amber-50/50 px-3 py-2 rounded-lg border border-amber-100/50">
                            <span>Discount Applied</span>
                            <span>-{money(discountTotal)}</span>
                        </div>
                    )}
                    {(serviceChargeTotal > 0 || taxTotal > 0) && (
                        <div className="space-y-3 pt-2">
                            {serviceChargeTotal > 0 && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Service Charge ({serviceChargePercentage}%)</span>
                                    <span className="text-gray-700 font-medium">+{money(serviceChargeTotal)}</span>
                                </div>
                            )}
                            {taxTotal > 0 && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Tax ({taxPercentage}%)</span>
                                    <span className="text-gray-700 font-medium">+{money(taxTotal)}</span>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="pt-6 border-t border-gray-100 flex justify-between items-end">
                        <span className="text-gray-400 font-bold uppercase tracking-widest text-[10px]">Grand Total</span>
                        <span className="text-3xl font-black text-gray-900 tracking-tighter">
                            {money(grandTotal)}
                        </span>
                    </div>
                </div>

                <div className="bg-primary-50/50 rounded-2xl p-8 border border-primary-100/50 text-center relative overflow-hidden group">

                    <div className="relative z-10">
                        <div className="inline-block px-3 py-1 bg-white rounded-full text-[10px] font-bold text-primary-600 uppercase tracking-widest border border-primary-100 mb-4">
                            {high === low ? 'Each person pays' : 'Per person'} ({people} {people === 1 ? 'person' : 'people'})
                        </div>
                        <div className="text-4xl sm:text-5xl font-black text-primary-600 tracking-tighter break-words px-2">
                            {money(high)}
                        </div>
                        <p className="text-xs text-primary-700 mt-2 font-medium">
                            {high === low
                                ? 'Split evenly among all participants'
                                : `${highCount} ${highCount === 1 ? 'person pays' : 'people pay'} ${money(high)} and ${people - highCount} ${people - highCount === 1 ? 'pays' : 'pay'} ${money(low)}, so the total matches exactly`}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
