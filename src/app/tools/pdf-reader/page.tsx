import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { PdfReaderClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'pdf-reader';

export const metadata: Metadata = {
    title: 'PDF Reader with Hand Gesture Navigation',
    description:
        'Read PDF documents in your browser with AI-powered hand gesture page navigation. Swipe your hand in front of your camera to flip pages.',
    keywords: [
        'pdf reader',
        'pdf viewer online',
        'gesture control pdf',
        'hand gesture navigation',
        'tensorflow js pdf',
        'ai pdf reader',
        'swipe pdf pages',
        'online pdf reader',
        'free pdf viewer',
        'hands-free pdf reader',
    ],
    openGraph: {
        title: 'PDF Reader with Gesture Navigation | Xenkio Tools',
        description:
            'Read PDFs with AI-powered hand gesture page navigation. Swipe in front of your camera to flip pages — 100% browser-based.',
        type: 'website',
    },
};

export default function PdfReaderPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'PDF Reader with Hand Gesture Navigation',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'PDF rendering in browser',
            'Hand gesture page navigation',
            'TensorFlow.js AI hand detection',
            'Keyboard and button navigation',
            'Zoom controls',
            'Optional camera preview',
            '100% client-side processing',
        ],
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PdfReaderClient />
    </div>
  );
}
