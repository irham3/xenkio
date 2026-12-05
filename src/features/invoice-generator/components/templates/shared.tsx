'use client';

import Image from 'next/image';
import { InvoiceData, InvoiceTotals, InvoiceColors } from '../../types';
import { formatCurrency } from '../../lib/invoice-utils';

// ─── Shared helpers ───────────────────────────────────────────────
export function Logo({ src, size = 48, className = '' }: { src?: string; size?: number; className?: string }) {
    if (!src) return null;
    return (
        <Image
            src={src}
            alt="Logo"
            width={size * 2.5}
            height={size}
            className={`object-contain ${className}`}
            style={{ height: size, width: 'auto' }}
            unoptimized
        />
    );
}

// ─── Shared types ─────────────────────────────────────────────────
export type TemplateProps = {
    company: InvoiceData['company'];
    client: InvoiceData['client'];
    items: InvoiceData['items'];
    settings: InvoiceData['settings'];
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    notes: string;
    totals: InvoiceTotals;
    c: InvoiceColors;
    currency: string;
};

// ═══════════════════════════════════════════════════════════════════
// Shared sub-components
// ═══════════════════════════════════════════════════════════════════
export function TotalsSidebar({
    totals,
    settings,
    currency,
    c,
}: {
    totals: InvoiceTotals;
    settings: InvoiceData['settings'];
    currency: string;
    c: InvoiceColors;
}) {
    return (
        <div className="flex justify-end mb-6">
            <div className="w-52 space-y-1.5">
                <div className="flex justify-between py-1">
                    <span className="text-xs opacity-60">Subtotal</span>
                    <span className="text-xs font-medium">{formatCurrency(totals.subtotal, currency)}</span>
                </div>
                {settings.discountEnabled && totals.discount > 0 && (
                    <div className="flex justify-between py-1 text-success-600">
                        <span className="text-xs">Discount ({settings.discountRate}%)</span>
                        <span className="text-xs font-medium">-{formatCurrency(totals.discount, currency)}</span>
                    </div>
                )}
                {settings.taxEnabled && totals.tax > 0 && (
                    <div className="flex justify-between py-1">
                        <span className="text-xs opacity-60">Tax ({settings.taxRate}%)</span>
                        <span className="text-xs font-medium">{formatCurrency(totals.tax, currency)}</span>
                    </div>
                )}
                <div className="flex justify-between py-2 border-t-2 mt-2" style={{ borderColor: c.primary }}>
                    <span className="font-semibold" style={{ color: c.primary }}>
                        Total
                    </span>
                    <span className="font-semibold" style={{ color: c.primary }}>
                        {formatCurrency(totals.total, currency)}
                    </span>
                </div>
            </div>
        </div>
    );
}

export function BottomSection({
    settings,
    notes,
    c,
    company,
    isDark,
}: {
    settings: InvoiceData['settings'];
    notes: string;
    c: InvoiceColors;
    company: InvoiceData['company'];
    isDark: boolean;
}) {
    const bgColor = isDark ? c.secondary : '#f3f4f6';
    const borderColor = isDark ? c.secondary : '#e5e7eb';

    return (
        <>
            {settings.showPaymentTerms && settings.paymentTerms && (
                <div className="mb-4 p-3 rounded-lg" style={{ backgroundColor: bgColor }}>
                    <h4 className="text-xs font-semibold opacity-50 mb-1">Payment terms</h4>
                    <p className="text-xs">{settings.paymentTerms}</p>
                </div>
            )}
            {settings.showBankDetails && settings.bankDetails && (
                <div className="mb-4 p-3 rounded-lg" style={{ backgroundColor: bgColor }}>
                    <h4 className="text-xs font-semibold opacity-50 mb-1">Bank details</h4>
                    <p className="text-xs whitespace-pre-wrap">{settings.bankDetails}</p>
                </div>
            )}
            {notes && (
                <div className="pt-4 border-t" style={{ borderColor }}>
                    <h4 className="text-xs font-semibold opacity-50 mb-1">Notes</h4>
                    <p className="text-xs whitespace-pre-wrap opacity-70">{notes}</p>
                </div>
            )}
            <div className="mt-6 pt-4 text-center border-t" style={{ borderColor }}>
                <p className="text-xs opacity-40">Thank you for your business!</p>
                {company.website && <p className="text-xs opacity-40 mt-0.5">{company.website}</p>}
            </div>
        </>
    );
}
