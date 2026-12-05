'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, TotalsSidebar, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 6. ELEGANT GOLD | Centered header, ornamental lines, refined typography
// ═══════════════════════════════════════════════════════════════════
export function ElegantGold({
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
            className="min-h-[600px] text-sm border rounded-lg overflow-hidden"
            style={{ backgroundColor: c.background, color: c.text, borderColor: `${c.primary}30` }}
        >
            {/* Top ornamental line */}
            <div
                className="h-1"
                style={{ background: `linear-gradient(90deg, transparent, ${c.primary}, transparent)` }}
            />

            <div className="p-7">
                {/* Centered header */}
                <div className="text-center mb-8">
                    <Logo src={company.logo} size={44} className="mx-auto mb-3 rounded" />
                    <div className="text-2xl font-light" style={{ color: c.primary }}>
                        Invoice
                    </div>
                    <div className="flex items-center justify-center gap-2 mt-2">
                        <div className="h-px w-12" style={{ backgroundColor: c.primary }} />
                        <p className="text-xs font-mono opacity-70">{invoiceNumber || 'INV-00000'}</p>
                        <div className="h-px w-12" style={{ backgroundColor: c.primary }} />
                    </div>
                </div>

                {/* Company + Client + Dates in 3 cols */}
                <div className="grid grid-cols-3 gap-4 mb-8 py-4 border-y" style={{ borderColor: `${c.primary}20` }}>
                    <div>
                        <p className="text-xs mb-1.5" style={{ color: c.primary }}>
                            From
                        </p>
                        <p className="font-semibold text-xs">{company.name || 'Your Company'}</p>
                        {company.address && <p className="text-xs opacity-70">{company.address}</p>}
                        {company.email && <p className="text-xs opacity-70">{company.email}</p>}
                        {company.phone && <p className="text-xs opacity-70">{company.phone}</p>}
                    </div>
                    <div>
                        <p className="text-xs mb-1.5" style={{ color: c.primary }}>
                            To
                        </p>
                        <p className="font-semibold text-xs">{client.name || 'Client Name'}</p>
                        {client.address && <p className="text-xs opacity-70">{client.address}</p>}
                        {client.email && <p className="text-xs opacity-70">{client.email}</p>}
                        {client.phone && <p className="text-xs opacity-70">{client.phone}</p>}
                    </div>
                    <div className="text-right space-y-2">
                        <div>
                            <p className="text-xs" style={{ color: c.primary }}>
                                Date
                            </p>
                            <p className="text-xs">{formatDisplayDate(issueDate, 'short')}</p>
                        </div>
                        <div>
                            <p className="text-xs" style={{ color: c.primary }}>
                                Due
                            </p>
                            <p className="text-xs">{formatDisplayDate(dueDate, 'short')}</p>
                        </div>
                    </div>
                </div>

                {/* Table with gold-tinted header */}
                <div className="mb-6">
                    <table className="w-full wrap-normal">
                        <thead>
                            <tr style={{ borderBottom: `2px solid ${c.primary}` }}>
                                <th className="text-left py-2 px-2 text-xs font-semibold" style={{ color: c.primary }}>
                                    Description
                                </th>
                                <th
                                    className="text-center py-2 px-2 text-xs font-semibold w-14"
                                    style={{ color: c.primary }}
                                >
                                    Qty
                                </th>
                                <th
                                    className="text-right py-2 px-2 text-xs font-semibold w-20"
                                    style={{ color: c.primary }}
                                >
                                    Rate
                                </th>
                                <th
                                    className="text-right py-2 px-2 text-xs font-semibold w-24"
                                    style={{ color: c.primary }}
                                >
                                    Amount
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.id} style={{ borderBottom: `1px solid ${c.primary}15` }}>
                                    <td className="py-2.5 px-2 text-xs wrap-anywhere">
                                        {item.description || 'Item description'}
                                    </td>
                                    <td className="py-2.5 px-2 text-xs text-center opacity-75">{item.quantity}</td>
                                    <td className="py-2.5 px-2 text-xs text-right opacity-75">
                                        {formatUnitPrice(item.unitPrice, currency)}
                                    </td>
                                    <td className="py-2.5 px-2 text-xs text-right font-semibold">
                                        {formatCurrency(calculateItemTotal(item, currency), currency)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <TotalsSidebar {...{ totals, settings, currency, c }} />
                <BottomSection {...{ settings, notes, c, company, isDark: false }} />

                {/* Bottom ornamental */}
                <div
                    className="mt-6 h-px"
                    style={{ background: `linear-gradient(90deg, transparent, ${c.primary}, transparent)` }}
                />
            </div>
        </div>
    );
}
