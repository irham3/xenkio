'use client';

import { InvoiceData, InvoiceItem } from '../types';
import { currencySymbol, MAX_QUANTITY, MAX_UNIT_PRICE } from '../lib/invoice-utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Section, NumberInput } from './form-fields';

interface ItemsSectionProps {
    invoiceData: InvoiceData;
    addItem: () => void;
    removeItem: (id: string) => void;
    updateItem: (id: string, updates: Partial<InvoiceItem>) => void;
}

export function ItemsSection({ invoiceData, addItem, removeItem, updateItem }: ItemsSectionProps) {
    const { currency } = invoiceData.settings;

    return (
        <Section title="Items and services">
            <div className="space-y-3">
                {invoiceData.items.map((item, index) => (
                    <div
                        key={item.id}
                        className="grid grid-cols-12 items-end gap-2 border-b border-dashed border-gray-300 pb-3"
                    >
                        <div className="col-span-12 sm:col-span-5 space-y-1">
                            <Label className="text-[0.9375rem] text-gray-600">Description</Label>
                            <Input
                                aria-label={`Item ${index + 1} description`}
                                value={item.description}
                                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                                placeholder="Service or product name"
                            />
                        </div>
                        <div className="col-span-4 sm:col-span-2 space-y-1">
                            <Label className="text-[0.9375rem] text-gray-600">Qty</Label>
                            <NumberInput
                                aria-label={`Item ${index + 1} quantity`}
                                step="any"
                                max={MAX_QUANTITY}
                                value={item.quantity}
                                onValueChange={(quantity) => updateItem(item.id, { quantity })}
                                className="text-center"
                            />
                        </div>
                        <div className="col-span-5 sm:col-span-3 space-y-1">
                            <Label className="text-[0.9375rem] text-gray-600">Unit price</Label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600">
                                    {currencySymbol(currency)}
                                </span>
                                <NumberInput
                                    aria-label={`Item ${index + 1} unit price`}
                                    step="any"
                                    max={MAX_UNIT_PRICE}
                                    value={item.unitPrice}
                                    onValueChange={(unitPrice) => updateItem(item.id, { unitPrice })}
                                    className="pl-12"
                                />
                            </div>
                        </div>
                        <div className="col-span-3 sm:col-span-2 flex items-end justify-end">
                            <button
                                type="button"
                                onClick={() => removeItem(item.id)}
                                aria-label={`Remove item ${index + 1}`}
                                disabled={invoiceData.items.length <= 1}
                                className="link-action disabled:cursor-default disabled:opacity-40"
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                ))}
                <button type="button" onClick={addItem} className="btn-secondary">
                    Add item
                </button>
            </div>
        </Section>
    );
}
