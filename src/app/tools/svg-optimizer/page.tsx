import { Metadata } from 'next';
import SvgOptimizerClient from './client';

export const metadata: Metadata = {
  title: 'SVG Optimizer | Free Online SVGO Tool',
  description:
    'Optimize and compress SVG files instantly using SVGO. Remove comments, metadata, and redundant data to reduce SVG file size. 100% client-side, no uploads required.',
  keywords: [
    'svg optimizer',
    'svgo online',
    'compress svg',
    'optimize svg',
    'svg minifier',
    'reduce svg size',
    'svg compressor',
    'free svg optimizer',
  ],
  openGraph: {
    title: 'SVG Optimizer | Free Online SVGO Tool',
    description:
      'Optimize and compress SVG files instantly using SVGO. Remove comments, metadata, and redundant data. 100% client-side processing.',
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
  twitter: {
    card: 'summary_large_image',
    title: 'SVG Optimizer | Free Online SVGO Tool',
    description:
      'Optimize and compress SVG files instantly using SVGO. Reduce file size without losing quality.',
    images: ['/og-image.jpg'],
  },
};

export default function SvgOptimizerPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'SVG Optimizer',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Optimize and compress SVG files using SVGO. Remove metadata, comments, and redundant data.',
    featureList: [
      'SVGO-powered optimization',
      'Multipass optimization',
      'Configurable plugins',
      'Before/after preview',
      'Client-side only',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />


      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-8">
        <SvgOptimizerClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
          <div className="space-y-3 border-t border-gray-200 pt-12 text-sm leading-relaxed text-gray-600 [&>*]:max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-ink">Check the result</h2>
            <p>Optimization runs on SVGO, and each plugin can be switched on or off.</p>
            <p>Compare the before and after preview, because some plugins can change how a file renders.</p>
            <p>Removing IDs or the viewBox can break CSS, scripts or scaling that depend on them.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
