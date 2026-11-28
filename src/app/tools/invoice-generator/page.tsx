

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { InvoiceGeneratorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'invoice-generator';

export const metadata: Metadata = {
    title: 'Free Invoice Generator',
    description: 'Generate professional invoices instantly with our free invoice generator. Add items, taxes, discounts, and download as PDF. No sign-up required.',
    keywords: ['invoice generator', 'free invoice maker', 'online invoice', 'pdf invoice generator', 'invoice template', 'create invoice online', 'professional invoice'],
};

export default function InvoiceGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Invoice Generator",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Professional invoice templates",
            "Add multiple items/services",
            "Automatic tax calculation",
            "Discount support",
            "PDF download",
            "Multiple currencies"
        ]
    };

  return (
    <>
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <InvoiceGeneratorClient />
        </div>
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
                    answer: "In this browser's local storage, including your logo (PNG, JPG, SVG or WebP up to 2 MB). Reset clears the invoice, worth doing on shared computers.",
                },
            ]}
        />
    </>
  );
}
