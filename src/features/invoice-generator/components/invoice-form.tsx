'use client';

import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import {
    InvoiceData,
    InvoiceItem,
    CompanyInfo,
    ClientInfo,
    InvoiceSettings,
    InvoiceColors,
    CURRENCY_OPTIONS,
    TEMPLATE_OPTIONS,
    COLOR_PRESETS,
} from '../types';
import { clampNumber, currencySymbol, MAX_QUANTITY, MAX_UNIT_PRICE } from '../lib/invoice-utils';
import { readLogo } from '../lib/logo';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
    Plus,
    Trash,
    Buildings,
    User,
    Package,
    Gear,
    Note,
    Palette,
    UploadSimple,
    X,
    FileText,
    Check,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

interface InvoiceFormProps {
    invoiceData: InvoiceData;
    setInvoiceNumber: (value: string) => void;
    setIssueDate: (value: string) => void;
    setDueDate: (value: string) => void;
    updateCompany: (updates: Partial<CompanyInfo>) => void;
    updateClient: (updates: Partial<ClientInfo>) => void;
    setLogo: (logo: string | undefined) => void;
    addItem: () => void;
    removeItem: (id: string) => void;
    updateItem: (id: string, updates: Partial<InvoiceItem>) => void;
    setNotes: (value: string) => void;
    updateSettings: (updates: Partial<InvoiceSettings>) => void;
    updateCustomColors: (updates: Partial<InvoiceColors>) => void;
}

function SectionCard({
    title,
    icon: Icon,
    children,
    className,
}: {
    title: string;
    icon: React.ElementType;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('panel overflow-hidden', className)}>
            <div className="flex items-center gap-2.5 border-b border-gray-200 p-4">
                <Icon className="size-5 text-primary" />
                <h2 className="font-semibold text-ink">{title}</h2>
            </div>
            <div className="p-4">{children}</div>
        </div>
    );
}

// Keeps what the user typed ("", "0.", "-") while focused; the invoice only ever sees a valid number.
function NumberInput({
    value,
    max,
    onValueChange,
    ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'max'> & {
    value: number;
    max: number;
    onValueChange: (value: number) => void;
}) {
    const [draft, setDraft] = useState<string | null>(null);

    return (
        <Input
            {...props}
            type="number"
            inputMode="decimal"
            min="0"
            max={max}
            value={draft ?? String(value)}
            onChange={(e) => {
                setDraft(e.target.value);
                onValueChange(clampNumber(Number(e.target.value), max));
            }}
            onBlur={() => setDraft(null)}
        />
    );
}

function ColorPicker({ value, onChange, label }: { value: string; onChange: (color: string) => void; label: string }) {
    return (
        <div className="flex items-center gap-3">
            <div className="relative">
                <input
                    type="color"
                    aria-label={`${label} color`}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="size-11 rounded-xl border-2 border-gray-200 cursor-pointer appearance-none bg-transparent"
                    style={{ backgroundColor: value }}
                />
                <div
                    className="absolute inset-0 rounded-xl pointer-events-none border-2 border-transparent"
                    style={{ backgroundColor: value }}
                />
            </div>
            <div className="flex-1">
                <p className="text-sm font-medium text-gray-700">{label}</p>
                <p className="text-xs text-gray-500">{value}</p>
            </div>
        </div>
    );
}

export function InvoiceForm({
    invoiceData,
    setInvoiceNumber,
    setIssueDate,
    setDueDate,
    updateCompany,
    updateClient,
    setLogo,
    addItem,
    removeItem,
    updateItem,
    setNotes,
    updateSettings,
    updateCustomColors,
}: InvoiceFormProps) {
    const id = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { currency } = invoiceData.settings;

    const uploadLogo = async (file: File | undefined) => {
        if (!file) return;
        try {
            setLogo(await readLogo(file));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not read the logo');
        }
    };

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        // Cleared so that picking the same file again fires another change event.
        e.target.value = '';
        void uploadLogo(file);
    };

    const handleLogoDrop = (e: React.DragEvent) => {
        e.preventDefault();
        void uploadLogo(e.dataTransfer.files[0]);
    };

    return (
        <div className="space-y-5">
            {/* Template Selection */}
            <SectionCard title="Choose template" icon={Palette}>
                <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {TEMPLATE_OPTIONS.map((template) => (
                        <button
                            key={template.value}
                            type="button"
                            aria-pressed={
                                invoiceData.settings.template === template.value &&
                                !invoiceData.settings.useCustomColors
                            }
                            onClick={() => updateSettings({ template: template.value, useCustomColors: false })}
                            className={cn(
                                'relative p-3 rounded-xl border-2 transition-colors text-left group cursor-pointer',
                                invoiceData.settings.template === template.value &&
                                    !invoiceData.settings.useCustomColors
                                    ? 'border-primary bg-primary-50'
                                    : 'border-gray-200 bg-white hover:border-gray-300',
                            )}
                        >
                            {/* Mini Preview */}
                            <div
                                className="w-full h-14 rounded-xl mb-2 overflow-hidden flex"
                                style={{
                                    background:
                                        template.preview.headerStyle === 'gradient'
                                            ? `linear-gradient(135deg, ${template.colors.primary}, ${template.colors.accent})`
                                            : template.colors.background,
                                }}
                            >
                                {template.preview.accentPosition === 'left' && (
                                    <div
                                        className="w-1.5 h-full"
                                        style={{ backgroundColor: template.colors.primary }}
                                    />
                                )}
                                <div className="flex-1 p-2">
                                    {template.preview.accentPosition === 'top' &&
                                        template.preview.headerStyle !== 'gradient' && (
                                            <div
                                                className="h-1 w-full rounded mb-1"
                                                style={{ backgroundColor: template.colors.primary }}
                                            />
                                        )}
                                    {template.preview.headerStyle === 'full' && (
                                        <div
                                            className="h-4 w-full rounded-sm mb-1"
                                            style={{ backgroundColor: template.colors.primary }}
                                        />
                                    )}
                                    <div className="space-y-0.5">
                                        <div
                                            className="h-0.5 w-8 rounded"
                                            style={{ backgroundColor: template.colors.primary, opacity: 0.6 }}
                                        />
                                        <div className="h-0.5 w-6 rounded bg-gray-300" />
                                    </div>
                                </div>
                            </div>
                            <p className="text-xs font-semibold text-ink truncate">{template.label}</p>
                            {invoiceData.settings.template === template.value &&
                                !invoiceData.settings.useCustomColors && (
                                    <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                                        <Check className="w-2.5 h-2.5 text-white" weight="duotone" />
                                    </div>
                                )}
                        </button>
                    ))}
                </div>

                {/* Custom colors Section */}
                <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="font-medium text-ink">Custom colors</p>
                        </div>
                        <Switch
                            aria-label="Use custom colors"
                            checked={invoiceData.settings.useCustomColors}
                            onCheckedChange={(checked) => updateSettings({ useCustomColors: checked })}
                        />
                    </div>

                    {invoiceData.settings.useCustomColors && (
                        <>
                            {/* Color Presets */}
                            <div className="mb-4">
                                <p className="text-xs font-medium text-gray-600 mb-2">Quick presets</p>
                                <div className="flex flex-wrap gap-2">
                                    {COLOR_PRESETS.map((preset) => (
                                        <button
                                            key={preset.name}
                                            onClick={() =>
                                                updateCustomColors({
                                                    primary: preset.primary,
                                                    secondary: preset.secondary,
                                                })
                                            }
                                            className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full"
                                            title={preset.name}
                                            aria-label={`${preset.name} preset`}
                                        >
                                            <div
                                                className="size-8 rounded-full border-2 border-white shadow-medium"
                                                style={{
                                                    background: `linear-gradient(135deg, ${preset.primary} 50%, ${preset.secondary} 50%)`,
                                                }}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Manual Color Pickers */}
                            <div className="grid gap-4 sm:grid-cols-2">
                                <ColorPicker
                                    value={invoiceData.settings.customColors.primary}
                                    onChange={(color) => updateCustomColors({ primary: color })}
                                    label="Primary"
                                />
                                <ColorPicker
                                    value={invoiceData.settings.customColors.secondary}
                                    onChange={(color) => updateCustomColors({ secondary: color })}
                                    label="Secondary"
                                />
                                <ColorPicker
                                    value={invoiceData.settings.customColors.accent}
                                    onChange={(color) => updateCustomColors({ accent: color })}
                                    label="Accent"
                                />
                                <ColorPicker
                                    value={invoiceData.settings.customColors.text}
                                    onChange={(color) => updateCustomColors({ text: color })}
                                    label="Text"
                                />
                            </div>
                        </>
                    )}
                </div>
            </SectionCard>

            {/* Logo upload */}
            <SectionCard title="Company logo" icon={UploadSimple}>
                <div onDragOver={(e) => e.preventDefault()} onDrop={handleLogoDrop}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="hidden"
                    />
                    {invoiceData.company.logo ? (
                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <Image
                                    src={invoiceData.company.logo}
                                    alt="Company Logo"
                                    width={80}
                                    height={80}
                                    className="panel w-20 h-20 object-contain"
                                    unoptimized
                                />
                                <button
                                    onClick={() => setLogo(undefined)}
                                    aria-label="Remove logo"
                                    className="absolute -right-3 -top-3 size-8 bg-error-600 text-white rounded-full flex items-center justify-center hover:bg-error-600 transition-colors cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" weight="duotone" />
                                </button>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-ink">Logo uploaded</p>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="min-h-11 cursor-pointer text-sm text-primary underline-offset-4 hover:underline"
                                >
                                    Change logo
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="dropzone group w-full cursor-pointer px-4 py-8"
                        >
                            <UploadSimple
                                className="w-8 h-8 mx-auto text-gray-500 group-hover:text-primary mb-2"
                                weight="duotone"
                            />
                            <p className="text-sm font-medium text-gray-600 group-hover:text-primary">
                                Drop an image or click to upload
                            </p>
                            <p className="text-xs text-gray-500 mt-1">PNG, JPG, SVG or WebP up to 2MB</p>
                        </button>
                    )}
                </div>
            </SectionCard>

            {/* Invoice Info */}
            <SectionCard title="Invoice information" icon={FileText}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="invoiceNumber" className="text-sm font-medium text-gray-700">
                            Invoice number
                        </Label>
                        <Input
                            id="invoiceNumber"
                            value={invoiceData.invoiceNumber}
                            onChange={(e) => setInvoiceNumber(e.target.value)}
                            placeholder="INV-00001"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="issueDate" className="text-sm font-medium text-gray-700">
                            Issue date
                        </Label>
                        <Input
                            id="issueDate"
                            type="date"
                            value={invoiceData.issueDate}
                            onChange={(e) => setIssueDate(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="dueDate" className="text-sm font-medium text-gray-700">
                            Due date
                        </Label>
                        <Input
                            id="dueDate"
                            type="date"
                            value={invoiceData.dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                        />
                    </div>
                </div>
                {invoiceData.dueDate && invoiceData.dueDate < invoiceData.issueDate && (
                    <p role="alert" className="mt-3 text-xs text-error-600">
                        The due date is before the issue date.
                    </p>
                )}
            </SectionCard>

            {/* Company Info */}
            <SectionCard title="Your company" icon={Buildings}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-company-name`} className="text-sm font-medium text-gray-700">
                            Company name
                        </Label>
                        <Input
                            id={`${id}-company-name`}
                            value={invoiceData.company.name}
                            onChange={(e) => updateCompany({ name: e.target.value })}
                            placeholder="Your Company LLC"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-company-email`} className="text-sm font-medium text-gray-700">
                            Email
                        </Label>
                        <Input
                            id={`${id}-company-email`}
                            type="email"
                            value={invoiceData.company.email}
                            onChange={(e) => updateCompany({ email: e.target.value })}
                            placeholder="contact@company.com"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-company-phone`} className="text-sm font-medium text-gray-700">
                            Phone
                        </Label>
                        <Input
                            id={`${id}-company-phone`}
                            value={invoiceData.company.phone}
                            onChange={(e) => updateCompany({ phone: e.target.value })}
                            placeholder="+1 (555) 000-0000"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-company-website`} className="text-sm font-medium text-gray-700">
                            Website
                        </Label>
                        <Input
                            id={`${id}-company-website`}
                            value={invoiceData.company.website || ''}
                            onChange={(e) => updateCompany({ website: e.target.value })}
                            placeholder="www.company.com"
                        />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                        <Label htmlFor={`${id}-company-address`} className="text-sm font-medium text-gray-700">
                            Address
                        </Label>
                        <Input
                            id={`${id}-company-address`}
                            value={invoiceData.company.address}
                            onChange={(e) => updateCompany({ address: e.target.value })}
                            placeholder="123 Business St, City, State, ZIP"
                        />
                    </div>
                </div>
            </SectionCard>

            {/* Client Info */}
            <SectionCard title="Bill to (client)" icon={User}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-client-name`} className="text-sm font-medium text-gray-700">
                            Client name
                        </Label>
                        <Input
                            id={`${id}-client-name`}
                            value={invoiceData.client.name}
                            onChange={(e) => updateClient({ name: e.target.value })}
                            placeholder="Client Company Inc"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-client-email`} className="text-sm font-medium text-gray-700">
                            Email
                        </Label>
                        <Input
                            id={`${id}-client-email`}
                            type="email"
                            value={invoiceData.client.email}
                            onChange={(e) => updateClient({ email: e.target.value })}
                            placeholder="client@example.com"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-client-phone`} className="text-sm font-medium text-gray-700">
                            Phone
                        </Label>
                        <Input
                            id={`${id}-client-phone`}
                            value={invoiceData.client.phone || ''}
                            onChange={(e) => updateClient({ phone: e.target.value })}
                            placeholder="+1 (555) 000-0000"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`${id}-client-address`} className="text-sm font-medium text-gray-700">
                            Address
                        </Label>
                        <Input
                            id={`${id}-client-address`}
                            value={invoiceData.client.address}
                            onChange={(e) => updateClient({ address: e.target.value })}
                            placeholder="456 Client Ave, City, Country"
                        />
                    </div>
                </div>
            </SectionCard>

            {/* Line Items */}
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
                                index % 2 === 0 ? 'bg-washi' : 'bg-white',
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
                                    <Trash className="w-4 h-4" weight="duotone" />
                                </Button>
                            </div>
                        </div>
                    ))}
                    <Button variant="outline" onClick={addItem} className="mt-2 w-full border-dashed">
                        <Plus className="w-4 h-4 mr-2" weight="duotone" />
                        Add item
                    </Button>
                </div>
            </SectionCard>

            {/* Settings */}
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

            {/* Notes */}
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
        </div>
    );
}
