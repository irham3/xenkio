import { useState, type ReactNode } from 'react';
import { BlankSelect, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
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
import { ShareStrips } from './share-strips';

export function SimpleSplitCalculator({ modes }: { modes: ReactNode }) {
    const [currencyCode, setCurrencyCode] = useState('IDR');
    const [subtotal, setSubtotal] = useState(0);
    const [numPeople, setNumPeople] = useState(2);
    const [taxPercentage, setTaxPercentage] = useState(0);
    const [serviceChargePercentage, setServiceChargePercentage] = useState(0);
    const [discountAmount, setDiscountAmount] = useState(0);

    const currency = POPULAR_CURRENCIES.find((c) => c.code === currencyCode) || POPULAR_CURRENCIES[0];
    const money = (value: number) => formatMoney(value, currency);

    const subtotalMinor = toMinor(subtotal, currency.decimals);
    const { discountTotal, serviceChargeTotal, taxTotal, grandTotal } = computeCharges(
        subtotalMinor,
        toMinor(discountAmount, currency.decimals),
        serviceChargePercentage,
        taxPercentage,
    );

    const people = Math.max(1, numPeople);
    const shares = splitEvenly(grandTotal, people);
    const high = shares[0];
    const low = shares[people - 1];
    const highCount = shares.filter((share) => share === high).length;

    const persons = `${people} ${people === 1 ? 'person' : 'people'}`;

    return (
        <Worksheet
            aside={
                <Receipt
                    label={`${high === low ? 'Each person pays' : 'Per person'} (${persons})`}
                    value={money(high)}
                    rows={[
                        { label: 'Subtotal', value: money(subtotalMinor) },
                        ...(discountTotal > 0
                            ? [{ label: 'Discount applied', value: `-${money(discountTotal)}` }]
                            : []),
                        ...(serviceChargeTotal > 0
                            ? [
                                  {
                                      label: `Service charge (${serviceChargePercentage}%)`,
                                      value: `+${money(serviceChargeTotal)}`,
                                  },
                              ]
                            : []),
                        ...(taxTotal > 0 ? [{ label: `Tax (${taxPercentage}%)`, value: `+${money(taxTotal)}` }] : []),
                        { label: 'Grand total', value: money(grandTotal) },
                    ]}
                >
                    {high !== low && (
                        <p>{`${highCount} ${highCount === 1 ? 'person pays' : 'people pay'} ${money(high)} and ${people - highCount} ${people - highCount === 1 ? 'pays' : 'pay'} ${money(low)}, so the total matches exactly`}</p>
                    )}
                </Receipt>
            }
        >
            {modes}
            <Sentence>
                A bill of{' '}
                <BlankSelect
                    id="simple-currency"
                    aria-label="Currency"
                    value={currencyCode}
                    onChange={(event) => setCurrencyCode(event.target.value)}
                >
                    {POPULAR_CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                            {c.code} ({c.symbol})
                        </option>
                    ))}
                </BlankSelect>{' '}
                <NumberInput
                    id="simple-subtotal"
                    aria-label="Total bill, the subtotal"
                    value={subtotal}
                    max={MAX_AMOUNT}
                    placeholder="0"
                    onValueChange={setSubtotal}
                    className="blank w-[7em]"
                />{' '}
                split between{' '}
                <span className="whitespace-nowrap">
                    <NumberInput
                        id="simple-people"
                        aria-label="Number of people"
                        value={numPeople}
                        max={MAX_PEOPLE}
                        integer
                        placeholder="1"
                        onValueChange={setNumPeople}
                        className="blank w-[4em]"
                    />{' '}
                    people
                </span>
                , with{' '}
                <span className="whitespace-nowrap">
                    <NumberInput
                        id="simple-service"
                        aria-label="Service charge percent"
                        value={serviceChargePercentage}
                        max={MAX_PERCENT}
                        placeholder="0"
                        onValueChange={setServiceChargePercentage}
                        className="blank w-[3.5em]"
                    />
                    % service
                </span>
                ,{' '}
                <span className="whitespace-nowrap">
                    <NumberInput
                        id="simple-tax"
                        aria-label="Tax percent"
                        value={taxPercentage}
                        max={MAX_PERCENT}
                        placeholder="0"
                        onValueChange={setTaxPercentage}
                        className="blank w-[3.5em]"
                    />
                    % tax
                </span>{' '}
                and{' '}
                <span className="whitespace-nowrap">
                    <NumberInput
                        id="simple-discount"
                        aria-label="Discount amount"
                        value={discountAmount}
                        max={MAX_AMOUNT}
                        placeholder="0"
                        onValueChange={setDiscountAmount}
                        className="blank w-[5.5em]"
                    />{' '}
                    off
                </span>
            </Sentence>
            <ShareStrips shares={shares.map(money)} />
        </Worksheet>
    );
}
