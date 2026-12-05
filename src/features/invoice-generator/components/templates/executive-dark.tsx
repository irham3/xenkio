'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, TotalsSidebar, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 2. EXECUTIVE DARK | Full dark bg, large centered title, card-style items
// ═══════════════════════════════════════════════════════════════════
export function ExecutiveDark({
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
            className="min-h-[600px] text-sm border border-zinc-700 rounded-lg overflow-hidden"
            style={{ backgroundColor: c.background, color: c.text }}
        >
            {/* Top banner */}
            <div className="p-6 text-center" style={{ backgroundColor: c.primary }}>
                <Logo src={company.logo} size={40} className="mx-auto mb-2 rounded" />
                <div className="text-3xl font-semibold text-white">INVOICE</div>
                <p className="text-white/60 text-xs mt-1 font-mono">{invoiceNumber || 'INV-00000'}</p>
            </div>

            <div className="p-6">
                {/* Company + Client in two columns with cards */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-3 rounded-lg" style={{ backgroundColor: c.secondary }}>
                        <h3 className="text-xs font-semibold mb-2" style={{ color: c.accent }}>
                            From
                        </h3>
                        <p className="font-semibold text-sm">{company.name || 'Your Company'}</p>
                        {company.address && <p className="text-xs opacity-60 mt-0.5">{company.address}</p>}
                        {company.email && <p className="text-xs opacity-60">{company.email}</p>}
                        {company.phone && <p className="text-xs opacity-60">{company.phone}</p>}
                    </div>
                    <div className="p-3 rounded-lg" style={{ backgroundColor: c.secondary }}>
                        <h3 className="text-xs font-semibold mb-2" style={{ color: c.accent }}>
                            Bill to
                        </h3>
                        <p className="font-semibold text-sm">{client.name || 'Client Name'}</p>
                        {client.address && <p className="text-xs opacity-60 mt-0.5">{client.address}</p>}
                        {client.email && <p className="text-xs opacity-60">{client.email}</p>}
                        {client.phone && <p className="text-xs opacity-60">{client.phone}</p>}
                    </div>
                </div>

                {/* Dates row */}
                <div className="flex gap-4 mb-6">
                    <div className="flex-1 p-2.5 rounded-md text-center" style={{ backgroundColor: c.secondary }}>
                        <p className="text-xs opacity-50">Issue date</p>
                        <p className="text-xs font-semibold mt-0.5">{formatDisplayDate(issueDate, 'short')}</p>
                    </div>
                    <div className="flex-1 p-2.5 rounded-md text-center" style={{ backgroundColor: c.secondary }}>
                        <p className="text-xs opacity-50">Due date</p>
                        <p className="text-xs font-semibold mt-0.5">{formatDisplayDate(dueDate, 'short')}</p>
                    </div>
                    <div
                        className="flex-1 p-2.5 rounded-md text-center"
                        style={{ backgroundColor: c.accent, color: '#fff' }}
                    >
                        <p className="text-xs opacity-80">Total due</p>
                        <p className="text-xs font-semibold mt-0.5">{formatCurrency(totals.total, currency)}</p>
                    </div>
                </div>

                {/* Items as card rows */}
                <div className="space-y-2 mb-6">
                    <div className="grid grid-cols-12 gap-2 px-2 py-1">
                        <span className="col-span-6 text-xs font-semibold opacity-40">Description</span>
                        <span className="col-span-2 text-xs font-semibold opacity-40 text-center">Qty</span>
                        <span className="col-span-2 text-xs font-semibold opacity-40 text-right">Price</span>
                        <span className="col-span-2 text-xs font-semibold opacity-40 text-right">Amount</span>
                    </div>
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="grid grid-cols-12 gap-2 p-3 rounded-lg"
                            style={{ backgroundColor: c.secondary }}
                        >
                            <span className="col-span-6 text-xs font-medium">
                                {item.description || 'Item description'}
                            </span>
                            <span className="col-span-2 text-xs text-center opacity-70">{item.quantity}</span>
                            <span className="col-span-2 text-xs text-right opacity-70">
                                {formatUnitPrice(item.unitPrice, currency)}
                            </span>
                            <span className="col-span-2 text-xs text-right font-semibold" style={{ color: c.accent }}>
                                {formatCurrency(calculateItemTotal(item, currency), currency)}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Totals */}
                <TotalsSidebar {...{ totals, settings, currency }} c={{ ...c, primary: c.accent }} />
                <BottomSection {...{ settings, notes, c, company, isDark: true }} />
            </div>
        </div>
    );
}
