'use client';

import { InvoiceData, InvoiceSettings, CURRENCY_OPTIONS } from '../types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Gear, Note } from '@phosphor-icons/react/dist/ssr';
import { SectionCard, NumberInput } from './form-fields';

interface SettingsSectionProps {
    id: string;
    invoiceData: InvoiceData;
    updateSettings: (updates: Partial<InvoiceSettings>) => void;
}

export function SettingsSection({ id, invoiceData, updateSettings }: SettingsSectionProps) {
    return (
        <SectionCard title="Invoice settings" icon={Gear}>
            <div className="space-y-6">
                {/* Currency & Tax & Discount */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-currency`} className="text-sm font-medium text-gray-700">
                            Currency
                        </Label>
                        <select
                            id={`${id}-currency`}
                            value={invoiceData.settings.currency}
                            onChange={(e) => updateSettings({ currency: e.target.value })}
                            className="field text-sm"
                        >
                            {CURRENCY_OPTIONS.map((currency) => (
                                <option key={currency.value} value={currency.value}>
                                    {currency.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label htmlFor={`${id}-tax`} className="text-sm font-medium text-gray-700">
                                Tax rate
                            </Label>
                            <Switch
                                aria-label="Apply tax"
                                checked={invoiceData.settings.taxEnabled}
                                onCheckedChange={(checked) => updateSettings({ taxEnabled: checked })}
                            />
                        </div>
                        <div className="relative">
                            <NumberInput
                                id={`${id}-tax`}
                                step="any"
                                max={100}
                                value={invoiceData.settings.taxRate}
                                onValueChange={(taxRate) => updateSettings({ taxRate })}
                                disabled={!invoiceData.settings.taxEnabled}
                                className="pr-8"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label htmlFor={`${id}-discount`} className="text-sm font-medium text-gray-700">
                                Discount
                            </Label>
                            <Switch
                                aria-label="Apply discount"
                                checked={invoiceData.settings.discountEnabled}
                                onCheckedChange={(checked) => updateSettings({ discountEnabled: checked })}
                            />
                        </div>
                        <div className="relative">
                            <NumberInput
                                id={`${id}-discount`}
                                step="any"
                                max={100}
                                value={invoiceData.settings.discountRate}
                                onValueChange={(discountRate) => updateSettings({ discountRate })}
                                disabled={!invoiceData.settings.discountEnabled}
                                className="pr-8"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                        </div>
                    </div>
                </div>

                {/* Payment Terms */}
                <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <Label className="text-sm font-medium text-gray-700">Payment terms</Label>
                        </div>
                        <Switch
                            aria-label="Show payment terms"
                            checked={invoiceData.settings.showPaymentTerms}
                            onCheckedChange={(checked) => updateSettings({ showPaymentTerms: checked })}
                        />
                    </div>
                    {invoiceData.settings.showPaymentTerms && (
                        <Input
                            aria-label="Payment terms text"
                            value={invoiceData.settings.paymentTerms}
                            onChange={(e) => updateSettings({ paymentTerms: e.target.value })}
                            placeholder="Payment due within 30 days"
                        />
                    )}
                </div>

                {/* Bank Details */}
                <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <Label className="text-sm font-medium text-gray-700">Bank details</Label>
                        </div>
                        <Switch
                            aria-label="Show bank details"
                            checked={invoiceData.settings.showBankDetails}
                            onCheckedChange={(checked) => updateSettings({ showBankDetails: checked })}
                        />
                    </div>
                    {invoiceData.settings.showBankDetails && (
                        <textarea
                            aria-label="Bank details text"
                            value={invoiceData.settings.bankDetails}
                            onChange={(e) => updateSettings({ bankDetails: e.target.value })}
                            placeholder="Bank: Example Bank&#10;Account: 1234567890&#10;Routing: 000000000"
                            rows={3}
                            className="field resize-none text-sm"
                        />
                    )}
                </div>
            </div>
        </SectionCard>
    );
}

interface NotesSectionProps {
    invoiceData: InvoiceData;
    setNotes: (value: string) => void;
}

export function NotesSection({ invoiceData, setNotes }: NotesSectionProps) {
    return (
        <SectionCard title="Notes and terms" icon={Note}>
            <textarea
                aria-label="Notes"
                value={invoiceData.notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes, payment instructions or terms"
                rows={4}
                className="field resize-none text-sm"
            />
        </SectionCard>
    );
}
