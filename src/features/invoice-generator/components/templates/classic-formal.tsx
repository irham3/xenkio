'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 8. CLASSIC FORMAL | Double-bordered, traditional structure, serif feel
// ═══════════════════════════════════════════════════════════════════
export function ClassicFormal({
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
            className="min-h-[600px] text-sm rounded-lg overflow-hidden"
            style={{ backgroundColor: c.background, color: c.text, border: `3px double ${c.primary}` }}
        >
            <div className="p-6">
                {/* Header with double bottom border */}
                <div className="pb-4 mb-5" style={{ borderBottom: `3px double ${c.primary}` }}>
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <Logo src={company.logo} size={48} className="rounded" />
                            <div>
                                <p className="font-semibold text-lg">{company.name || 'Your Company'}</p>
                                {company.address && <p className="text-xs opacity-60">{company.address}</p>}
                                <div className="flex gap-3">
                                    {company.email && <p className="text-xs opacity-60">{company.email}</p>}
                                    {company.phone && <p className="text-xs opacity-60">{company.phone}</p>}
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div
                                className="text-2xl font-semibold"
                                style={{ color: c.primary, fontVariant: 'small-caps' }}
                            >
                                Invoice
                            </div>
                        </div>
                    </div>
                </div>

                {/* Invoice details in a formal box */}
                <div className="grid grid-cols-2 gap-5 mb-5">
                    <div className="p-3 border rounded" style={{ borderColor: `${c.primary}40` }}>
                        <h3 className="text-xs font-semibold mb-1.5" style={{ color: c.primary }}>
                            Bill to
                        </h3>
                        <p className="font-semibold">{client.name || 'Client Name'}</p>
                        {client.address && <p className="text-xs opacity-60">{client.address}</p>}
                        {client.email && <p className="text-xs opacity-60">{client.email}</p>}
                        {client.phone && <p className="text-xs opacity-60">{client.phone}</p>}
                    </div>
                    <div className="p-3 border rounded" style={{ borderColor: `${c.primary}40` }}>
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs">
                                <span className="font-semibold" style={{ color: c.primary }}>
                                    Invoice no:
                                </span>
                                <span className="font-mono">{invoiceNumber || 'INV-00000'}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="font-semibold" style={{ color: c.primary }}>
                                    Issue date:
                                </span>
                                <span>{formatDisplayDate(issueDate, 'short')}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="font-semibold" style={{ color: c.primary }}>
                                    Due date:
                                </span>
                                <span>{formatDisplayDate(dueDate, 'short')}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Traditional bordered table */}
                <div className="mb-5">
                    <table className="w-full wrap-normal" style={{ border: `1px solid ${c.primary}40` }}>
                        <thead>
                            <tr style={{ backgroundColor: `${c.primary}10`, borderBottom: `2px solid ${c.primary}` }}>
                                <th
                                    className="text-left py-2 px-3 text-xs font-semibold"
                                    style={{ color: c.primary, borderRight: `1px solid ${c.primary}20` }}
                                >
                                    No.
                                </th>
                                <th
                                    className="text-left py-2 px-3 text-xs font-semibold"
                                    style={{ color: c.primary, borderRight: `1px solid ${c.primary}20` }}
                                >
                                    Description
                                </th>
                                <th
                                    className="text-center py-2 px-2 text-xs font-semibold w-12"
                                    style={{ color: c.primary, borderRight: `1px solid ${c.primary}20` }}
                                >
                                    Qty
                                </th>
                                <th
                                    className="text-right py-2 px-2 text-xs font-semibold w-20"
                                    style={{ color: c.primary, borderRight: `1px solid ${c.primary}20` }}
                                >
                                    Unit price
                                </th>
                                <th
                                    className="text-right py-2 px-3 text-xs font-semibold w-24"
                                    style={{ color: c.primary }}
                                >
                                    Amount
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, i) => (
                                <tr key={item.id} style={{ borderBottom: `1px solid ${c.primary}15` }}>
                                    <td
                                        className="py-2 px-3 text-xs text-center opacity-50"
                                        style={{ borderRight: `1px solid ${c.primary}10` }}
                                    >
                                        {i + 1}
                                    </td>
                                    <td
                                        className="py-2 px-3 text-xs wrap-anywhere"
                                        style={{ borderRight: `1px solid ${c.primary}10` }}
                                    >
                                        {item.description || 'Item description'}
                                    </td>
                                    <td
                                        className="py-2 px-2 text-xs text-center opacity-70"
                                        style={{ borderRight: `1px solid ${c.primary}10` }}
                                    >
                                        {item.quantity}
                                    </td>
                                    <td
                                        className="py-2 px-2 text-xs text-right opacity-70"
                                        style={{ borderRight: `1px solid ${c.primary}10` }}
                                    >
                                        {formatUnitPrice(item.unitPrice, currency)}
                                    </td>
                                    <td className="py-2 px-3 text-xs text-right font-medium">
                                        {formatCurrency(calculateItemTotal(item, currency), currency)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals in formal box */}
                <div className="flex justify-end mb-5">
                    <div className="w-60 border rounded p-3" style={{ borderColor: `${c.primary}40` }}>
                        <div className="flex justify-between py-1 text-xs">
                            <span className="opacity-60">Subtotal</span>
                            <span>{formatCurrency(totals.subtotal, currency)}</span>
                        </div>
                        {settings.discountEnabled && totals.discount > 0 && (
                            <div className="flex justify-between py-1 text-xs text-success-600">
                                <span>Discount ({settings.discountRate}%)</span>
                                <span>-{formatCurrency(totals.discount, currency)}</span>
                            </div>
                        )}
                        {settings.taxEnabled && totals.tax > 0 && (
                            <div className="flex justify-between py-1 text-xs">
                                <span className="opacity-60">Tax ({settings.taxRate}%)</span>
                                <span>{formatCurrency(totals.tax, currency)}</span>
                            </div>
                        )}
                        <div
                            className="flex justify-between py-2 mt-1 font-semibold text-sm"
                            style={{ borderTop: `2px solid ${c.primary}`, color: c.primary }}
                        >
                            <span>Total</span>
                            <span>{formatCurrency(totals.total, currency)}</span>
                        </div>
                    </div>
                </div>

                <BottomSection {...{ settings, notes, c, company, isDark: false }} />
            </div>
        </div>
    );
}
