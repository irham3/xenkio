'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, TotalsSidebar, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 7. TECH GRADIENT | Gradient banner, monospace number, modern grid
// ═══════════════════════════════════════════════════════════════════
export function TechGradient({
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
            {/* Gradient banner */}
            <div className="p-6 pb-5" style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.accent})` }}>
                <div className="flex justify-between items-start">
                    <div>
                        <Logo src={company.logo} size={36} className="rounded mb-2" />
                        <div className="text-xl font-semibold text-white">INVOICE</div>
                    </div>
                    <div className="text-right text-white">
                        <p className="font-mono text-xs bg-white/20 px-2 py-1 rounded-md inline-block">
                            {invoiceNumber || 'INV-00000'}
                        </p>
                        <p className="font-semibold text-sm mt-2">{company.name || 'Your Company'}</p>
                        {company.address && <p className="text-xs text-white/70">{company.address}</p>}
                        {company.email && <p className="text-xs text-white/70">{company.email}</p>}
                        {company.phone && <p className="text-xs text-white/70">{company.phone}</p>}
                    </div>
                </div>
            </div>

            {/* Info grid - 3 equal columns */}
            <div className="grid grid-cols-3 border-b border-gray-200">
                <div className="p-4 border-r border-gray-200">
                    <p className="text-xs opacity-30 mb-1">Bill to</p>
                    <p className="font-semibold text-xs">{client.name || 'Client Name'}</p>
                    {client.address && <p className="text-xs opacity-70">{client.address}</p>}
                    {client.email && <p className="text-xs opacity-70">{client.email}</p>}
                    {client.phone && <p className="text-xs opacity-70">{client.phone}</p>}
                </div>
                <div className="p-4 border-r border-gray-200">
                    <p className="text-xs opacity-30 mb-1">Issue date</p>
                    <p className="text-xs font-medium">{formatDisplayDate(issueDate)}</p>
                    <p className="text-xs opacity-30 mb-1 mt-2">Due date</p>
                    <p className="text-xs font-medium">{formatDisplayDate(dueDate)}</p>
                </div>
                <div
                    className="p-4 flex flex-col justify-center items-center"
                    style={{ backgroundColor: `${c.primary}08` }}
                >
                    <p className="text-xs opacity-30 mb-1">Amount due</p>
                    <p className="text-lg font-semibold" style={{ color: c.primary }}>
                        {formatCurrency(totals.total, currency)}
                    </p>
                </div>
            </div>

            <div className="p-5">
                {/* Rounded table */}
                <div className="mb-5 rounded-xl overflow-hidden border border-gray-200">
                    <table className="w-full wrap-normal">
                        <thead>
                            <tr style={{ backgroundColor: c.primary }}>
                                <th className="text-left py-2.5 px-3 text-xs font-semibold text-white">#</th>
                                <th className="text-left py-2.5 px-3 text-xs font-semibold text-white">Description</th>
                                <th className="text-center py-2.5 px-2 text-xs font-semibold text-white w-12">Qty</th>
                                <th className="text-right py-2.5 px-2 text-xs font-semibold text-white w-20">Rate</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-white w-24">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, i) => (
                                <tr
                                    key={item.id}
                                    style={{
                                        backgroundColor: i % 2 === 0 ? 'transparent' : '#f9fafb',
                                        borderBottom: '1px solid #f3f4f6',
                                    }}
                                >
                                    <td className="py-2.5 px-3 text-xs font-mono opacity-75">
                                        {String(i + 1).padStart(2, '0')}
                                    </td>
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

                {/* Totals */}
                <TotalsSidebar {...{ totals, settings, currency, c }} />
                <BottomSection {...{ settings, notes, c, company, isDark: false }} />
            </div>
        </div>
    );
}
