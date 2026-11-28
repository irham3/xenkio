import { Metadata } from 'next';
import KeyframeAnimationGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'CSS Keyframe Animation Generator',
  description:
    'Create CSS keyframe animations visually. Define keyframes, set easing, duration, delay, and direction — then copy the @keyframes CSS code instantly.',
  keywords: [
    'css keyframe animation generator',
    'css animation maker',
    'keyframe generator',
    '@keyframes generator',
    'css animation tool',
    'animation css generator',
    'web animation tool',
    'css transition generator',
    'css animation editor',
    'keyframe animation builder',
  ],
  openGraph: {
    title: 'CSS Keyframe Animation Generator | Free Online Tool',
    description:
      'Build CSS @keyframes animations visually. Live preview, preset animations, and instant code export.',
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

export default function KeyframeAnimationGeneratorPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'CSS Keyframe Animation Generator',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Create CSS keyframe animations visually with live preview. Define keyframes, set animation properties, and export ready-to-use @keyframes CSS code.',
    featureList: [
      'Visual keyframe editor',
      'Live animation preview',
      '8 preset animations',
      'Easing function selector',
      'Duration and delay controls',
      'Direction and fill mode settings',
      'Instant CSS code export',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />


      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <KeyframeAnimationGeneratorClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Writing smooth keyframes</h2>
              <p className="text-sm leading-relaxed text-gray-600">
                <code>from</code> equals 0% and <code>to</code> equals 100%. Animate <code>transform</code> and{' '}
                <code>opacity</code> where you can, because animating layout properties costs more to render.
              </p>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Using the output</h2>
              <p className="text-sm leading-relaxed text-gray-600">
                The CSS contains an <code>@keyframes</code> rule and an <code>.animated-element</code> class. Add that
                class to your element, or copy its <code>animation</code> line into your own selector.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
