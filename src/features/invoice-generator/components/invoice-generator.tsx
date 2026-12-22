'use client';

import { useInvoiceGenerator } from '../hooks/use-invoice-generator';
import { InvoiceForm } from './invoice-form';
import { InvoicePreview } from './invoice-preview';
import { generateInvoicePDF } from '../lib/pdf-generator';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLeaveGuard } from '@/lib/leave-guard';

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
    useLeaveGuard(isGenerating);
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
        <div className="-m-4 sm:-m-7">
            <div className="spread-bar justify-between">
                <p className="text-gray-600">Changes are saved in this browser</p>
                <div className="flex flex-wrap items-center gap-x-4">
                    <button
                        type="button"
                        data-idle=""
                        onClick={() => setShowMobilePreview(!showMobilePreview)}
                        aria-expanded={showMobilePreview}
                        className="link-action min-[54rem]:hidden"
                    >
                        {showMobilePreview ? 'Hide preview' : 'Show preview'}
                    </button>
                    <button type="button" onClick={handleReset} className="link-action">
                        Reset
                    </button>
                    <button type="button" onClick={handleDownloadPDF} disabled={isGenerating} className="btn-primary">
                        {isGenerating ? 'Generating...' : 'Download PDF'}
                    </button>
                </div>
            </div>

            <div className="grid min-[54rem]:grid-cols-2">
                <div className="min-w-0 px-4 py-5 sm:px-7">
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

                <div
                    className={
                        showMobilePreview
                            ? 'paper-grid order-first min-w-0 p-3 min-[54rem]:order-none min-[54rem]:p-5'
                            : 'paper-grid hidden min-w-0 p-5 min-[54rem]:block'
                    }
                >
                    <div className="space-y-3 min-[54rem]:sticky min-[54rem]:top-24">
                        <div className="max-h-[70vh] overflow-auto shadow-[0_10px_28px_var(--color-shade)] min-[54rem]:max-h-[calc(100vh-10rem)]">
                            <InvoicePreview invoiceData={invoiceData} totals={totals} activeColors={activeColors} />
                        </div>
                        <p className="text-gray-600">
                            The PDF uses a simpler layout with the same details. Latin text stays searchable, while
                            other scripts are added as images
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
