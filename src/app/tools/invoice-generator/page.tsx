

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
            summary="Invoice Generator takes your business details, client details and line items, calculates subtotal, discount, tax and total, and produces an A4 PDF invoice. It includes eight color templates, custom colors, a logo upload and twelve currencies. The PDF is built in your browser without an account."
            steps={[
                'Fill in your company and client details, invoice number and dates.',
                'Press Add item for each line, entering description, quantity and unit price.',
                'Choose the currency, tax, discount and a template, plus payment terms or bank details if needed.',
                'Check the preview and press Download PDF.',
            ]}
            questions={[
                {
                    question: 'How are tax and discount calculated?',
                    answer: 'The discount percentage is taken from the subtotal first, and the tax percentage then applies to the discounted amount. Both are limited to 0 through 100 percent. JPY, KRW and IDR are rounded to whole units, and the other currencies to two decimals.',
                },
                {
                    question: 'Where is my invoice draft stored?',
                    answer: "In this browser's local storage, including your logo, so it is still there after a reload. Nothing syncs to other devices. The Reset button clears the whole invoice, which is worth doing on a computer other people use.",
                },
                {
                    question: 'What logo files can I use?',
                    answer: 'PNG, JPG, SVG or WebP up to 2 MB. The image is converted to a PNG no larger than 600 pixels on its longest side. Latin text stays searchable in the PDF, while other scripts are placed as images.',
                },
            ]}
        />
    </>
  );
}
