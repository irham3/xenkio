
import { Metadata } from 'next';
import { StampPdfClient } from './stamp-pdf-client';

export const metadata: Metadata = {
    title: 'Stamp PDF | Free Online PDF Stamp Tool',
    description: 'Add stamps to PDF documents online for free. Use approval stamps, date stamps, checklists, notes, or cost stamps. No registration required.',
    keywords: ['stamp pdf', 'pdf stamp', 'pdf approval stamp', 'pdf checklist', 'add stamp to pdf', 'free pdf stamping tool'],
    openGraph: {
        title: 'Stamp PDF | Add Stamps to PDF Online',
        description: 'Add professional stamps to your PDF documents — approval, date, checklist, notes, and more.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Xenkio | Free Browser-Based Tools',
                type: 'image/jpeg',
            },
        ],
    },
};

export default function StampPdfPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Stamp PDF",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Add stamps to PDF documents directly in your browser. Approval, date, checklist, notes, and cost stamps.",
        "featureList": [
            "Approval stamps (Approved, Rejected, Draft, Confidential, Reviewed)",
            "Date stamps",
            "Checklist stamps with checkable items",
            "Notes stamps with free text",
            "Cost/Fee stamps",
            "Drag and resize stamps",
            "Rotation and opacity",
            "Copy a stamp to all pages",
            "Multi-page support",
            "Switch between PDFs",
            "Download stamped PDF"
        ]
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StampPdfClient />

      <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Professional PDF stamping</h2>
          <p className="leading-relaxed">
            Add approval stamps, date marks, checklists, notes, or cost information to any PDF document. Simply upload your file, choose a stamp template, drag it to the desired position, and fill in the details.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Secure and private</h2>
          <p className="leading-relaxed">
            All processing happens in your browser. Your files are never uploaded to our servers, ensuring complete privacy and security for your sensitive documents.
          </p>
        </section>
      </div>
    </div>
  );
}
