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
    </div>
  );
}
