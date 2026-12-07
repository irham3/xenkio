import { Metadata } from 'next';
import { InvoiceGeneratorClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Invoice Generator',
    description:
        'Generate professional invoices instantly with our free invoice generator. Add items, taxes, discounts, and download as PDF. No sign-up required.',
    keywords: [
        'invoice generator',
        'free invoice maker',
        'online invoice',
        'pdf invoice generator',
        'invoice template',
        'create invoice online',
        'professional invoice',
    ],
};

export default function InvoiceGeneratorPage() {
    return (
        <ToolPage
            slug="invoice-generator"
            name="Invoice Generator"
            category="BusinessApplication"
            features={[
                'Professional invoice templates',
                'Add multiple items/services',
                'Automatic tax calculation',
                'Discount support',
                'PDF download',
                'Multiple currencies',
            ]}
            tool={<InvoiceGeneratorClient />}
        >
            <ToolGuide
                title="What does the Invoice Generator make?"
                summary="Invoice Generator turns business, client and line item details into an A4 PDF with subtotal, discount, tax and total, built in your browser without an account."
                questions={[
                    {
                        question: 'How are tax and discount calculated?',
                        answer: 'Discount comes off the subtotal first, then tax applies to the discounted amount, each limited to 0 through 100 percent. JPY, KRW and IDR round to whole units, others to two decimals.',
                    },
                    {
                        question: 'Where is my invoice draft stored?',
                        answer: "In this browser's local storage, including your logo (PNG, JPG, SVG or WebP, saved as a small PNG). Reset clears the invoice, worth doing on shared computers.",
                    },
                ]}
            />
        </ToolPage>
    );
}
