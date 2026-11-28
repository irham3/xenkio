import { Metadata } from 'next';
import ComparePdfClient from './client';

export const metadata: Metadata = {
    title: 'Compare PDF Online Free',
    description:
        'Compare two PDF files side-by-side with pixel-perfect accuracy. Visual ghosting overlay, red-glow pixel diff, and multi-page navigation.',
    keywords: [
        'compare pdf',
        'pdf comparison',
        'diff pdf',
        'pdf changes',
        'compare pdf online',
        'pdf diff tool',
        'visual pdf compare',
        'pdf version compare',
        'contract compare',
        'document compare',
    ],
    openGraph: {
        title: 'Compare PDF Online Free | Xenkio',
        description:
            'Compare two PDF versions with visual ghosting overlay and pixel-level diff highlighting. Free, private, browser-based.',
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

export default function ComparePdfPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Compare PDF',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Compare two PDF files with visual ghosting overlay and pixel-level diff. Identify layout shifts, small-print changes, and edits instantly.',
        featureList: [
            'Visual Ghosting overlay with adjustable opacity',
            'Pixel-by-pixel red-glow diff view',
            'Side-by-side comparison',
            'Multi-page support',
            'Client-side processing — files never uploaded',
        ],
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ComparePdfClient />

      <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Three ways to see the differences</h2>
          <ul className="space-y-3">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span><strong className="font-semibold text-ink">Ghost overlay:</strong> One PDF is blended on top of the other with adjustable opacity. Layout shifts and hidden small-print changes become visible instantly.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span><strong className="font-semibold text-ink">Pixel diff:</strong> Changed pixels are marked bright red. Unchanged regions are shown as greyscale context, precise to the pixel.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span><strong className="font-semibold text-ink">Side by side:</strong> Both pages rendered at the same scale, next to each other, for direct visual comparison.</span>
            </li>
          </ul>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Private and secure by design</h2>
          <p className="leading-relaxed">
            Unlike cloud services, every byte of your document stays in your browser. Comparison happens
            entirely using client-side browser APIs: no server, no upload, no account required.
          </p>
          <p className="leading-relaxed">
            Perfect for comparing contracts, legal agreements, financial reports, or any sensitive document
            where privacy matters.
          </p>
        </section>
      </div>
    </div>
  );
}
