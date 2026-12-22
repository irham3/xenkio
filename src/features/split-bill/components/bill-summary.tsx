import { Receipt } from '@/components/tools/worksheet';
import type { BillSummary as BillSummaryType, Currency, PaymentInfo } from '../types';
import { formatMoney as formatCurrency } from '../lib/split-math';

interface BillSummaryProps {
    summary: BillSummaryType;
    currency: Currency;
    isExporting: boolean;
    onExportPdf: () => void;
    onShare: () => void;
    paymentInfo: PaymentInfo;
}

export function BillSummary({ summary, currency, isExporting, onExportPdf, onShare, paymentInfo }: BillSummaryProps) {
    if (summary.peopleSummaries.length === 0 && summary.subtotal === 0) {
        return (
            <Receipt label="The bill" value="?">
                <p>Add people and items, and the bill is torn into one share each</p>
            </Receipt>
        );
    }

    const formatMoney = (amount: number) => formatCurrency(amount, currency);
    const cannotExport = summary.peopleSummaries.length === 0 || summary.grandTotal === 0;
    const itemCount =
        new Set(summary.peopleSummaries.flatMap((ps) => ps.items.map((pi) => pi.item.id))).size +
        summary.unassigned.itemCount;
    const paying = paymentInfo.method || paymentInfo.accountName || paymentInfo.accountNumber;

    return (
        <div className="space-y-4">
            <Receipt
                label="Grand total"
                value={formatMoney(summary.grandTotal)}
                rows={[
                    { label: 'Items', value: itemCount },
                    { label: 'Subtotal', value: formatMoney(summary.subtotal) },
                    ...(summary.discountTotal > 0
                        ? [{ label: 'Discount', value: `-${formatMoney(summary.discountTotal)}` }]
                        : []),
                    { label: 'Service charge', value: formatMoney(summary.serviceChargeTotal) },
                    { label: 'Tax', value: formatMoney(summary.taxTotal) },
                    ...(paying
                        ? [
                              { label: 'Transfer to', value: paymentInfo.method || 'Not specified' },
                              { label: 'Account name', value: paymentInfo.accountName || '-' },
                              { label: 'Account number', value: paymentInfo.accountNumber || '-' },
                          ]
                        : []),
                ]}
            >
                {summary.unassigned.total > 0 && (
                    <p role="status" className="mb-3 bg-[#ffe08a] px-3 py-2">
                        {formatMoney(summary.unassigned.total)} is not covered: {summary.unassigned.itemCount}{' '}
                        {summary.unassigned.itemCount === 1 ? 'item has' : 'items have'} nobody assigned.
                    </p>
                )}
                <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn-primary" onClick={onShare} disabled={cannotExport}>
                        Share
                    </button>
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={onExportPdf}
                        disabled={cannotExport || isExporting}
                    >
                        {isExporting ? 'Exporting' : 'Export PDF'}
                    </button>
                </div>
            </Receipt>

            {summary.peopleSummaries.map((ps) => (
                <Receipt
                    key={ps.person.id}
                    label={`${ps.person.name} pays`}
                    value={formatMoney(ps.total)}
                    rows={[
                        // Numbered, because two items may share a name
                        ...ps.items.map((pi, index) => ({
                            label: `${index + 1}. ${pi.item.name} (1/${pi.item.splitAmong.length})`,
                            value: formatMoney(pi.shareAmount),
                        })),
                        ...(ps.discountShare > 0
                            ? [{ label: 'Share of discount', value: `-${formatMoney(ps.discountShare)}` }]
                            : []),
                        ...(ps.serviceChargeShare > 0
                            ? [{ label: 'Share of service', value: `+${formatMoney(ps.serviceChargeShare)}` }]
                            : []),
                        ...(ps.taxShare > 0 ? [{ label: 'Share of tax', value: `+${formatMoney(ps.taxShare)}` }] : []),
                    ]}
                />
            ))}
        </div>
    );
}
