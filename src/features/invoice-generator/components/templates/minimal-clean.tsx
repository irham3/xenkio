'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 3. MINIMAL CLEAN | Ultra-sparse, no backgrounds, fine lines only
// ═══════════════════════════════════════════════════════════════════
export function MinimalClean({
    company,
    client,
    items,
    settings,
    invoiceNumber,
    issueDate,
    dueDate,
    notes,
    totals,
    c,
    currency,
}: TemplateProps) {
    return (
        <div
            className="min-h-[600px] text-sm border border-gray-100 rounded-lg overflow-hidden p-8"
            style={{ backgroundColor: c.background, color: c.text }}
        >
            {/* Header - invoice number top right, logo + company bottom left */}
            <div className="flex justify-between items-start mb-12">
                <div className="flex items-center gap-3">
                    <Logo src={company.logo} size={36} className="rounded" />
                    <div>
                        <p className="font-semibold text-sm">{company.name || 'Your Company'}</p>
                        {company.address && <p className="text-xs opacity-75">{company.address}</p>}
                        {company.email && <p className="text-xs opacity-75">{company.email}</p>}
                        {company.phone && <p className="text-xs opacity-75">{company.phone}</p>}
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-3xl font-extralight tracking-tight" style={{ color: c.primary }}>
                        Invoice
                    </p>
                    <p className="text-xs opacity-75 mt-1 font-mono">{invoiceNumber || 'INV-00000'}</p>
                </div>
            </div>

            {/* Two-col: Bill to + Dates */}
            <div className="grid grid-cols-3 gap-6 mb-10">
                <div className="col-span-2">
                    <p className="text-xs opacity-30 mb-2">Billed to</p>
                    <p className="font-semibold">{client.name || 'Client Name'}</p>
                    {client.address && <p className="text-xs opacity-70">{client.address}</p>}
                    {client.email && <p className="text-xs opacity-70">{client.email}</p>}
                    {client.phone && <p className="text-xs opacity-70">{client.phone}</p>}
                </div>
                <div className="space-y-3 text-right">
                    <div>
                        <p className="text-xs opacity-30">Date</p>
                        <p className="text-xs">{formatDisplayDate(issueDate, 'short')}</p>
                    </div>
                    <div>
                        <p className="text-xs opacity-30">Due</p>
                        <p className="text-xs">{formatDisplayDate(dueDate, 'short')}</p>
                    </div>
                </div>
            </div>

            {/* Items - borderless, just thin lines */}
            <div className="mb-8">
                <div className="flex py-2 border-b" style={{ borderColor: c.primary }}>
                    <span className="flex-1 text-xs font-semibold opacity-75">Item</span>
                    <span className="w-12 text-xs font-semibold opacity-75 text-center">Qty</span>
                    <span className="w-20 text-xs font-semibold opacity-75 text-right">Rate</span>
                    <span className="w-24 text-xs font-semibold opacity-75 text-right">Amount</span>
                </div>
                {items.map((item) => (
                    <div key={item.id} className="flex py-3 border-b border-gray-100">
                        <span className="flex-1 text-xs">{item.description || 'Item description'}</span>
                        <span className="w-12 text-xs text-center opacity-75">{item.quantity}</span>
                        <span className="w-20 text-xs text-right opacity-75">
                            {formatUnitPrice(item.unitPrice, currency)}
                        </span>
                        <span className="w-24 text-xs text-right font-medium">
                            {formatCurrency(calculateItemTotal(item, currency), currency)}
                        </span>
                    </div>
                ))}
            </div>

            {/* Totals - minimal, right-aligned */}
            <div className="flex justify-end mb-8">
                <div className="w-48 space-y-1">
                    <div className="flex justify-between text-xs">
                        <span className="opacity-75">Subtotal</span>
                        <span>{formatCurrency(totals.subtotal, currency)}</span>
                    </div>
                    {settings.discountEnabled && totals.discount > 0 && (
                        <div className="flex justify-between text-xs text-success-600">
                            <span>Discount ({settings.discountRate}%)</span>
                            <span>-{formatCurrency(totals.discount, currency)}</span>
                        </div>
                    )}
                    {settings.taxEnabled && totals.tax > 0 && (
                        <div className="flex justify-between text-xs">
                            <span className="opacity-75">Tax ({settings.taxRate}%)</span>
                            <span>{formatCurrency(totals.tax, currency)}</span>
                        </div>
                    )}
                    <div className="flex justify-between pt-2 mt-1 border-t" style={{ borderColor: c.primary }}>
                        <span className="font-semibold text-sm" style={{ color: c.primary }}>
                            Total
                        </span>
                        <span className="font-semibold text-sm" style={{ color: c.primary }}>
                            {formatCurrency(totals.total, currency)}
                        </span>
                    </div>
                </div>
            </div>

            <BottomSection {...{ settings, notes, c, company, isDark: false }} />
        </div>
    );
}
