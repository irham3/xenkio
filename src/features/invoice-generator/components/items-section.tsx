'use client';

import { InvoiceData, InvoiceItem } from '../types';
import { currencySymbol, MAX_QUANTITY, MAX_UNIT_PRICE } from '../lib/invoice-utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Plus, Trash, Package } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { SectionCard, NumberInput } from './form-fields';

interface ItemsSectionProps {
    invoiceData: InvoiceData;
    addItem: () => void;
    removeItem: (id: string) => void;
    updateItem: (id: string, updates: Partial<InvoiceItem>) => void;
}

export function ItemsSection({ invoiceData, addItem, removeItem, updateItem }: ItemsSectionProps) {
    const { currency } = invoiceData.settings;

    return (
        <SectionCard title="Items and services" icon={Package}>
            <div className="space-y-3">
                {/* Table Header */}
                <div className="hidden sm:grid grid-cols-12 gap-2 px-3 py-2 bg-washi-deep rounded-xl text-xs font-semibold text-gray-600">
                    <div className="col-span-5">Description</div>
                    <div className="col-span-2 text-center">Qty</div>
                    <div className="col-span-3">Unit price</div>
                    <div className="col-span-2 text-right">Action</div>
                </div>

                {invoiceData.items.map((item, index) => (
                    <div
                        key={item.id}
                        className={cn(
                            'grid grid-cols-12 gap-2 items-end p-3 rounded-xl border border-gray-200',
                            index % 2 === 0 ? 'bg-washi' : 'bg-surface',
                        )}
                    >
                        <div className="col-span-12 sm:col-span-5 space-y-1">
                            <Label className="sm:hidden text-xs text-gray-600">Description</Label>
                            <Input
                                aria-label={`Item ${index + 1} description`}
                                value={item.description}
                                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                                placeholder="Service or product name"
                                className="text-sm"
                            />
                        </div>
                        <div className="col-span-4 sm:col-span-2 space-y-1">
                            <Label className="sm:hidden text-xs text-gray-600">Qty</Label>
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
                            <Label className="sm:hidden text-xs text-gray-600">Unit price</Label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                                    {currencySymbol(currency)}
                                </span>
                                <NumberInput
                                    aria-label={`Item ${index + 1} unit price`}
                                    step="any"
                                    max={MAX_UNIT_PRICE}
                                    value={item.unitPrice}
                                    onValueChange={(unitPrice) => updateItem(item.id, { unitPrice })}
                                    className="pl-12 text-sm"
                                />
                            </div>
                        </div>
                        <div className="col-span-3 sm:col-span-2 flex items-end justify-end">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.id)}
                                aria-label={`Remove item ${index + 1}`}
                                disabled={invoiceData.items.length <= 1}
                                className="text-gray-600 hover:bg-error-50 hover:text-error-600 disabled:opacity-30"
                            >
                                <Trash className="w-4 h-4" weight="bold" />
                            </Button>
                        </div>
                    </div>
                ))}
                <Button variant="outline" onClick={addItem} className="mt-2 w-full border-dashed">
                    <Plus className="w-4 h-4 mr-2" weight="bold" />
                    Add item
                </Button>
            </div>
        </SectionCard>
    );
}
