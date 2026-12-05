'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, TotalsSidebar, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 1. MODERN BLUE | Left accent bar, side-by-side header, rounded table
// ═══════════════════════════════════════════════════════════════════
export function ModernBlue({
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
            className="min-h-[600px] text-sm border border-gray-100 rounded-lg overflow-hidden flex"
            style={{ backgroundColor: c.background, color: c.text }}
        >
            {/* Left accent bar */}
            <div className="w-2 shrink-0" style={{ backgroundColor: c.primary }} />
            <div className="flex-1 p-6">
                {/* Header: Logo + Invoice title left, Company info right */}
                <div className="flex justify-between items-start mb-8">
                    <div className="flex items-center gap-3">
                        <Logo src={company.logo} size={44} className="rounded" />
                        <div>
                            <div className="text-2xl font-semibold tracking-tight" style={{ color: c.primary }}>
                                INVOICE
                            </div>
                            <p className="text-xs mt-0.5 opacity-50">{invoiceNumber || 'INV-00000'}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="font-semibold text-base">{company.name || 'Your Company'}</p>
                        {company.address && <p className="text-xs opacity-60">{company.address}</p>}
                        {company.email && <p className="text-xs opacity-60">{company.email}</p>}
                        {company.phone && <p className="text-xs opacity-60">{company.phone}</p>}
                    </div>
                </div>

                {/* Bill to + Dates side by side */}
                <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                        <h3 className="text-xs font-semibold mb-2" style={{ color: c.primary }}>
                            Bill to
                        </h3>
                        <p className="font-semibold">{client.name || 'Client Name'}</p>
                        {client.address && <p className="text-xs opacity-60">{client.address}</p>}
                        {client.email && <p className="text-xs opacity-60">{client.email}</p>}
                        {client.phone && <p className="text-xs opacity-60">{client.phone}</p>}
                    </div>
                    <div className="text-right space-y-1">
                        <div>
                            <span className="text-xs font-semibold opacity-50 block">Issue date</span>
                            <span className="text-xs font-medium">{formatDisplayDate(issueDate)}</span>
                        </div>
                        <div>
                            <span className="text-xs font-semibold opacity-50 block">Due date</span>
                            <span className="text-xs font-medium">{formatDisplayDate(dueDate)}</span>
                        </div>
                    </div>
                </div>

                {/* Items table - rounded with colored header */}
                <div className="mb-6 rounded-lg overflow-hidden border border-gray-200">
                    <table className="w-full wrap-normal">
                        <thead>
                            <tr style={{ backgroundColor: c.primary }}>
                                <th className="text-left py-2.5 px-3 text-xs font-semibold text-white">Description</th>
                                <th className="text-center py-2.5 px-2 text-xs font-semibold text-white w-14">Qty</th>
                                <th className="text-right py-2.5 px-2 text-xs font-semibold text-white w-20">Price</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-white w-24">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, i) => (
                                <tr
                                    key={item.id}
                                    style={{
                                        backgroundColor: i % 2 === 1 ? '#f9fafb' : 'transparent',
                                        borderBottom: '1px solid #e5e7eb',
                                    }}
                                >
                                    <td className="py-2.5 px-3 text-xs wrap-anywhere">
                                        {item.description || 'Item description'}
                                    </td>
                                    <td className="py-2.5 px-2 text-xs text-center opacity-70">{item.quantity}</td>
                                    <td className="py-2.5 px-2 text-xs text-right opacity-70">
                                        {formatUnitPrice(item.unitPrice, currency)}
                                    </td>
                                    <td className="py-2.5 px-3 text-xs text-right font-medium">
                                        {formatCurrency(calculateItemTotal(item, currency), currency)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals - right aligned */}
                <TotalsSidebar {...{ totals, settings, currency, c }} />
                <BottomSection {...{ settings, notes, c, company, isDark: false }} />
            </div>
        </div>
    );
}
