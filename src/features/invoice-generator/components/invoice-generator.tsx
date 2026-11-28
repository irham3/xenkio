'use client';

import { useInvoiceGenerator } from '../hooks/use-invoice-generator';
import { InvoiceForm } from './invoice-form';
import { InvoicePreview } from './invoice-preview';
import { generateInvoicePDF } from '../lib/pdf-generator';
import { Button } from '@/components/ui/button';
import { DownloadSimple, ArrowCounterClockwise, Eye, CaretDown } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { toast } from 'sonner';

export function InvoiceGenerator() {
    const {
        invoiceData,
        totals,
        activeColors,
        setInvoiceNumber,
        setIssueDate,
        setDueDate,
        updateCompany,
        updateClient,
        setLogo,
        addItem,
        removeItem,
        updateItem,
        setNotes,
        updateSettings,
        updateCustomColors,
        resetInvoice,
    } = useInvoiceGenerator();

    const [isGenerating, setIsGenerating] = useState(false);
    const [showMobilePreview, setShowMobilePreview] = useState(false);

    const handleDownloadPDF = async () => {
        setIsGenerating(true);
        try {
            await generateInvoicePDF(invoiceData, totals, activeColors);
        } catch (error) {
            console.error('Failed to generate PDF:', error);
            toast.error(error instanceof Error ? error.message : 'Could not create the PDF');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleReset = () => {
        if (window.confirm('Clear the whole invoice, including your company details and logo?')) {
            resetInvoice();
        }
    };

    return (
        <div className="w-full">
            {/* Action Bar - Sticky */}
            <div className="panel z-30 mb-4 p-4 sm:sticky sm:top-20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold text-ink">Create your invoice</h2>
                        <p className="text-sm text-gray-600">Your draft is saved in this browser</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Mobile Preview Toggle */}
                        <button
                            onClick={() => setShowMobilePreview(!showMobilePreview)}
                            aria-expanded={showMobilePreview}
                            className="btn-secondary cursor-pointer text-sm lg:hidden"
                        >
                            <Eye className="w-4 h-4"  weight="duotone"/>
                            Preview
                            <CaretDown className={cn("w-4 h-4 transition-transform", showMobilePreview && "rotate-180")}  weight="duotone"/>
                        </button>
                        <Button
                            onClick={handleDownloadPDF}
                            disabled={isGenerating}
                        >
                            <DownloadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                            {isGenerating ? 'Generating...' : 'Download PDF'}
                        </Button>
                        <Button
                            onClick={handleReset}
                            variant="outline"
                        >
                            <ArrowCounterClockwise className="w-4 h-4 mr-2"  weight="duotone"/>
                            Reset
                        </Button>
                    </div>
                </div>
            </div>

            {/* Mobile Preview - Collapsible */}
            {showMobilePreview && (
                <div className="mb-4 rounded-2xl border border-gray-200 bg-washi-deep p-3 lg:hidden">
                    <h2 className="mb-3 font-semibold text-ink">Live preview</h2>
                    <div className="overflow-auto max-h-[60vh]">
                        <InvoicePreview
                            invoiceData={invoiceData}
                            totals={totals}
                            activeColors={activeColors}
                        />
                    </div>
                </div>
            )}

            {/* Main Layout */}
            <div className="grid gap-4 lg:grid-cols-5">
                {/* Form Section - 3 columns */}
                <div className="min-w-0 space-y-4 lg:col-span-3">
                    <InvoiceForm
                        invoiceData={invoiceData}
                        setInvoiceNumber={setInvoiceNumber}
                        setIssueDate={setIssueDate}
                        setDueDate={setDueDate}
                        updateCompany={updateCompany}
                        updateClient={updateClient}
                        setLogo={setLogo}
                        addItem={addItem}
                        removeItem={removeItem}
                        updateItem={updateItem}
                        setNotes={setNotes}
                        updateSettings={updateSettings}
                        updateCustomColors={updateCustomColors}
                    />
                </div>

                {/* Preview Section - 2 columns - Desktop only */}
                <div className="hidden lg:block lg:col-span-2">
                    <div className="sticky top-40">
                        <div className="panel overflow-hidden">
                            <div className="border-b border-gray-200 p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="font-semibold text-ink">Live preview</h2>
                                        <p className="text-xs text-gray-600 mt-0.5">The PDF uses a simpler layout with the same details</p>
                                    </div>
                                </div>
                            </div>
                            <div className="overflow-auto bg-washi-deep p-4 max-h-[calc(100vh-220px)]">
                                <div className="transform scale-[0.85] origin-top">
                                    <InvoicePreview
                                        invoiceData={invoiceData}
                                        totals={totals}
                                        activeColors={activeColors}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick Tips */}
            <section className="mt-12 space-y-3 border-t border-dashed border-gray-300 pt-8">
                <h2 className="text-xl font-semibold tracking-tight text-ink">Tips</h2>
                <ul className="grid list-disc gap-x-8 gap-y-2 pl-5 text-sm marker:text-primary sm:grid-cols-2">
                    <li>Upload your company logo for a professional look</li>
                    <li>Use custom colors to match your brand identity</li>
                    <li>Add bank details for easy client payments</li>
                    <li>Latin text stays searchable in the PDF; other scripts are added as images</li>
                </ul>
            </section>
        </div>
    );
}
