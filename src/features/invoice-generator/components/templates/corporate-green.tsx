'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 4. CORPORATE GREEN | Boxed header with invoice detail card, striped table
// ═══════════════════════════════════════════════════════════════════
export function CorporateGreen({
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
            className="min-h-[600px] text-sm border border-gray-100 rounded-lg overflow-hidden"
            style={{ backgroundColor: c.background, color: c.text }}
        >
            {/* Header with two sides */}
            <div className="flex">
                {/* Company side */}
                <div className="flex-1 p-5">
                    <div className="flex items-center gap-3 mb-2">
                        <Logo src={company.logo} size={40} className="rounded" />
                        <p className="font-semibold text-lg">{company.name || 'Your Company'}</p>
                    </div>
                    {company.address && <p className="text-xs opacity-75">{company.address}</p>}
                    <div className="flex gap-4 mt-1">
                        {company.email && <p className="text-xs opacity-75">{company.email}</p>}
                        {company.phone && <p className="text-xs opacity-75">{company.phone}</p>}
                    </div>
                </div>
                {/* Invoice detail card */}
                <div className="p-5 min-w-[180px] text-white text-right" style={{ backgroundColor: c.primary }}>
                    <div className="text-xl font-semibold mb-3">INVOICE</div>
                    <div className="space-y-1 text-xs">
                        <div className="flex justify-between gap-3">
                            <span className="opacity-70">Number:</span>
                            <span className="font-semibold">{invoiceNumber || 'INV-00000'}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="opacity-70">Date:</span>
                            <span className="font-semibold">{formatDisplayDate(issueDate, 'short')}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="opacity-70">Due:</span>
                            <span className="font-semibold">{formatDisplayDate(dueDate, 'short')}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="p-5">
                {/* Bill to */}
                <div className="mb-5 p-3 rounded-md border" style={{ borderColor: `${c.primary}30` }}>
                    <h3 className="text-xs font-semibold mb-1" style={{ color: c.primary }}>
                        Bill to
                    </h3>
                    <p className="font-semibold">{client.name || 'Client Name'}</p>
                    {client.address && <p className="text-xs opacity-75">{client.address}</p>}
                    <div className="flex gap-4">
                        {client.email && <p className="text-xs opacity-75">{client.email}</p>}
                        {client.phone && <p className="text-xs opacity-75">{client.phone}</p>}
                    </div>
                </div>

                {/* Table with alternating rows */}
                <div className="mb-5 rounded-lg overflow-hidden border" style={{ borderColor: `${c.primary}20` }}>
                    <table className="w-full wrap-normal">
                        <thead>
                            <tr style={{ backgroundColor: `${c.primary}15` }}>
                                <th
                                    className="text-left py-2.5 px-3 text-xs font-semibold"
                                    style={{ color: c.primary }}
                                >
                                    Description
                                </th>
                                <th
                                    className="text-center py-2.5 px-2 text-xs font-semibold w-14"
                                    style={{ color: c.primary }}
                                >
                                    Qty
                                </th>
                                <th
                                    className="text-right py-2.5 px-2 text-xs font-semibold w-20"
                                    style={{ color: c.primary }}
                                >
                                    Rate
                                </th>
                                <th
                                    className="text-right py-2.5 px-3 text-xs font-semibold w-24"
                                    style={{ color: c.primary }}
                                >
                                    Amount
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, i) => (
                                <tr
                                    key={item.id}
                                    style={{
                                        backgroundColor: i % 2 === 1 ? `${c.primary}08` : 'transparent',
                                        borderBottom: `1px solid ${c.primary}15`,
                                    }}
                                >
                                    <td className="py-2.5 px-3 text-xs wrap-anywhere">
                                        {item.description || 'Item description'}
                                    </td>
                                    <td className="py-2.5 px-2 text-xs text-center opacity-70">{item.quantity}</td>
                                    <td className="py-2.5 px-2 text-xs text-right opacity-70">
                                        {formatUnitPrice(item.unitPrice, currency)}
                                    </td>
                                    <td className="py-2.5 px-3 text-xs text-right font-semibold">
                                        {formatCurrency(calculateItemTotal(item, currency), currency)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals in box */}
                <div className="flex justify-end mb-5">
                    <div
                        className="w-56 p-3 rounded-md"
                        style={{ backgroundColor: `${c.primary}08`, border: `1px solid ${c.primary}20` }}
                    >
                        <div className="flex justify-between py-1 text-xs">
                            <span className="opacity-75">Subtotal</span>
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
                                <span className="opacity-75">Tax ({settings.taxRate}%)</span>
                                <span>{formatCurrency(totals.tax, currency)}</span>
                            </div>
                        )}
                        <div
                            className="flex justify-between py-2 mt-1 border-t-2 font-semibold"
                            style={{ borderColor: c.primary, color: c.primary }}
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
