'use client';

import { formatCurrency, formatUnitPrice, formatDisplayDate, calculateItemTotal } from '../../lib/invoice-utils';
import { TemplateProps, Logo, TotalsSidebar, BottomSection } from './shared';

// ═══════════════════════════════════════════════════════════════════
// 5. CREATIVE PURPLE | Asymmetric sidebar layout, items as cards
// ═══════════════════════════════════════════════════════════════════
export function CreativePurple({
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
            {/* Sidebar */}
            <div
                className="w-[140px] shrink-0 p-4 text-white flex flex-col"
                style={{ background: `linear-gradient(180deg, ${c.primary}, ${c.accent})` }}
            >
                <Logo src={company.logo} size={32} className="rounded mb-3" />
                <div className="text-lg font-semibold mb-1">INVOICE</div>
                <p className="text-white/60 text-xs font-mono mb-6">{invoiceNumber || 'INV-00000'}</p>

                <div className="space-y-4 mt-auto text-xs">
                    <div>
                        <p className="text-white/50 mb-0.5">Date</p>
                        <p className="font-medium text-white/90">{formatDisplayDate(issueDate, 'short')}</p>
                    </div>
                    <div>
                        <p className="text-white/50 mb-0.5">Due</p>
                        <p className="font-medium text-white/90">{formatDisplayDate(dueDate, 'short')}</p>
                    </div>
                    <div className="pt-3 border-t border-white/20">
                        <p className="text-white/50 mb-0.5">Total</p>
                        <p className="font-semibold text-base text-white">{formatCurrency(totals.total, currency)}</p>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 p-5">
                {/* Company + Client */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                        <p className="text-xs opacity-30 mb-1">From</p>
                        <p className="font-semibold text-sm">{company.name || 'Your Company'}</p>
                        {company.address && <p className="text-xs opacity-50">{company.address}</p>}
                        {company.email && <p className="text-xs opacity-50">{company.email}</p>}
                        {company.phone && <p className="text-xs opacity-50">{company.phone}</p>}
                    </div>
                    <div>
                        <p className="text-xs opacity-30 mb-1">To</p>
                        <p className="font-semibold text-sm">{client.name || 'Client Name'}</p>
                        {client.address && <p className="text-xs opacity-50">{client.address}</p>}
                        {client.email && <p className="text-xs opacity-50">{client.email}</p>}
                        {client.phone && <p className="text-xs opacity-50">{client.phone}</p>}
                    </div>
                </div>

                {/* Items as individual cards */}
                <div className="space-y-2 mb-5">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-center justify-between p-3 rounded-xl border border-gray-100"
                            style={{ backgroundColor: `${c.primary}05` }}
                        >
                            <div className="flex-1">
                                <p className="text-xs font-medium">{item.description || 'Item description'}</p>
                                <p className="text-xs opacity-40 mt-0.5">
                                    {item.quantity} × {formatUnitPrice(item.unitPrice, currency)}
                                </p>
                            </div>
                            <p className="text-sm font-semibold" style={{ color: c.primary }}>
                                {formatCurrency(calculateItemTotal(item, currency), currency)}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Totals */}
                <TotalsSidebar {...{ totals, settings, currency, c }} />
                <BottomSection {...{ settings, notes, c, company, isDark: false }} />
            </div>
        </div>
    );
}
