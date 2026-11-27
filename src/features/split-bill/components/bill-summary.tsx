import type { BillSummary as BillSummaryType, Currency, PaymentInfo } from '../types';
import { formatMoney as formatCurrency } from '../lib/split-math';
import { DownloadSimple, ShareNetwork, Users, Calculator, Info } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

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
            <div className="bg-white rounded-xl border-2 border-dashed border-gray-100 p-12 text-center h-full flex flex-col items-center justify-center space-y-4">
                <div className="p-4 bg-gray-50 rounded-full">
                    <Users className="w-10 h-10 text-gray-300"  weight="duotone"/>
                </div>
                <div className="max-w-xs mx-auto">
                    <h4 className="font-bold text-gray-900 text-lg">No Results Yet</h4>
                    <p className="text-sm text-gray-500 mt-2">
                        Add people and items. Each person&apos;s share will appear here.
                    </p>
                </div>
            </div>
        );
    }

    const formatMoney = (amount: number) => formatCurrency(amount, currency);
    const cannotExport = summary.peopleSummaries.length === 0 || summary.grandTotal === 0;
    const itemCount = new Set(
        summary.peopleSummaries.flatMap((ps) => ps.items.map((pi) => pi.item.id))
    ).size + summary.unassigned.itemCount;

    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex flex-wrap gap-4 items-center justify-between">
                <div>
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                        <Calculator className="w-5 h-5 text-primary-600" />
                        Final Breakdown
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                        Subtotal: <span className="font-semibold text-gray-700">{formatMoney(summary.subtotal)}</span>
                        {summary.discountTotal > 0 && ` • Discount: -${formatMoney(summary.discountTotal)}`}
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button
                        onClick={onShare}
                        disabled={cannotExport}
                        variant="outline"
                        className="h-9 border-primary-200 hover:bg-primary-50 hover:text-primary-700 font-semibold"
                    >
                        <ShareNetwork className="w-4 h-4 mr-2" weight="duotone" />
                        Share
                    </Button>
                    <Button
                        onClick={onExportPdf}
                        disabled={cannotExport || isExporting}
                        variant="outline"
                        className="h-9 border-primary-200 hover:bg-primary-50 hover:text-primary-700 font-semibold"
                    >
                        <DownloadSimple className="w-4 h-4 mr-2" weight="duotone" />
                        {isExporting ? 'Exporting' : 'Export PDF'}
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-auto p-5">
                <div className="space-y-4">
                    {summary.unassigned.total > 0 && (
                        <p role="status" className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-100 rounded-lg p-3">
                            {formatMoney(summary.unassigned.total)} is not covered: {summary.unassigned.itemCount}{' '}
                            {summary.unassigned.itemCount === 1 ? 'item has' : 'items have'} nobody assigned.
                        </p>
                    )}

                    {summary.peopleSummaries.map((ps) => (
                        <div key={ps.person.id} className="bg-white border text-left border-gray-100 rounded-xl p-4 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 left-0 bottom-0 w-1 bg-gray-100 group-hover:bg-primary-400 transition-colors" />

                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h4 className="font-bold text-gray-900 text-base">{ps.person.name}</h4>
                                    <p className="text-xs font-semibold text-gray-400 mt-0.5">
                                        Pays for {ps.items.length} item(s)
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-xl font-black text-primary-600 tracking-tight">
                                        {formatMoney(ps.total)}
                                    </div>
                                </div>
                            </div>

                            {ps.items.length > 0 && (
                                <div className="mt-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                    <div className="space-y-2">
                                        {ps.items.map((pi) => (
                                            <div key={pi.item.id} className="flex justify-between items-center text-xs">
                                                <div className="flex items-center gap-1.5 truncate pr-2 w-2/3">
                                                    <span className="text-gray-400 font-medium">1/{pi.item.splitAmong.length}</span>
                                                    <span className="font-semibold text-gray-700 truncate">{pi.item.name}</span>
                                                </div>
                                                <span className="font-mono text-gray-600">
                                                    {formatMoney(pi.shareAmount)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {(ps.taxShare > 0 || ps.serviceChargeShare > 0 || ps.discountShare > 0) && (
                                        <div className="mt-3 pt-3 border-t border-gray-200/60 space-y-1.5">
                                            {ps.discountShare > 0 && (
                                                <div className="flex justify-between text-[11px] font-medium text-amber-600">
                                                    <span>Share of Discount</span>
                                                    <span>-{formatMoney(ps.discountShare)}</span>
                                                </div>
                                            )}
                                            {ps.serviceChargeShare > 0 && (
                                                <div className="flex justify-between text-[11px] font-medium text-gray-500">
                                                    <span>Share of Service (SVC)</span>
                                                    <span>+{formatMoney(ps.serviceChargeShare)}</span>
                                                </div>
                                            )}
                                            {ps.taxShare > 0 && (
                                                <div className="flex justify-between text-[11px] font-medium text-gray-500">
                                                    <span>Share of Tax</span>
                                                    <span>+{formatMoney(ps.taxShare)}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}

                    {summary.peopleSummaries.length === 0 && (
                        <div className="text-center py-10 px-4">
                            <Users className="w-10 h-10 text-gray-200 mx-auto mb-3"  weight="duotone"/>
                            <p className="text-sm font-medium text-gray-500">Add people and items to see breakdown</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Global Bill Footer */}
            {summary.grandTotal > 0 && (
                <div className="bg-gray-900 text-white p-5">
                    <div className="flex justify-between items-end border-b border-gray-800 pb-4 mb-4">
                        <div>
                            <p className="text-xs text-gray-400 font-medium mb-1 uppercase tracking-widest">Grand Total</p>
                            <div className="flex items-center gap-2">
                                <span className="text-3xl font-black">{formatMoney(summary.grandTotal)}</span>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <button type="button" aria-label="Total breakdown" className="text-gray-400 hover:text-gray-200">
                                                <Info className="w-4 h-4"  weight="duotone"/>
                                            </button>
                                        </TooltipTrigger>
                                        <TooltipContent side="top" className="text-xs max-w-xs">
                                            Includes Tax ({formatMoney(summary.taxTotal)}), SVC ({formatMoney(summary.serviceChargeTotal)}), minus Discount ({formatMoney(summary.discountTotal)})
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] text-gray-500 font-medium uppercase">Total Items</p>
                            <p className="text-lg font-bold text-gray-100">{itemCount}</p>
                        </div>
                    </div>

                    {/* Payment Info */}
                    {(paymentInfo.method || paymentInfo.accountName || paymentInfo.accountNumber) && (
                        <div className="pt-2">
                            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2">Payment Instruction</p>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-[10px] text-gray-600 uppercase">Transfer to</p>
                                    <p className="text-sm font-bold text-primary-400">{paymentInfo.method || 'Not Specified'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-gray-600 uppercase">Account Name</p>
                                    <p className="text-sm font-bold text-gray-100">{paymentInfo.accountName || '-'}</p>
                                </div>
                                <div className="col-span-2">
                                    <p className="text-[10px] text-gray-600 uppercase">Account Number</p>
                                    <p className="text-base font-mono font-bold text-gray-100 tracking-wider">
                                        {paymentInfo.accountNumber || '-'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
