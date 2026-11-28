import { Metadata } from 'next';
import SvgOptimizerClient from './client';

export const metadata: Metadata = {
  title: 'SVG Optimizer | Free Online SVGO Tool',
  description:
    'Optimize SVG files in your browser with SVGO. Remove comments, metadata and redundant data to cut file size, with no upload.',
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
          <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Why Optimize SVGs?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Performance</strong> | Optimized SVGs load
                  faster, improving page performance and Core Web Vitals scores.
                </p>
                <p>
                  <strong className="text-ink">Clean Code</strong> | SVG editors like
                  Illustrator and Inkscape add unnecessary metadata, comments, and namespace
                  data. SVGO removes all of it.
                </p>
                <p>
                  <strong className="text-ink">Smaller Files</strong> | Reducing SVG size
                  saves bandwidth, especially important for icon libraries and image-heavy sites.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Features</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">SVGO Powered</strong> | Uses the
                  industry-standard SVGO library to optimize SVGs with 30+ configurable plugins.
                </p>
                <p>
                  <strong className="text-ink">Live Preview</strong> | Compare original and
                  optimized SVGs side-by-side to visually verify no changes occurred.
                </p>
                <p>
                  <strong className="text-ink">Plugin Control</strong> | Enable or disable
                  individual SVGO plugins to precisely control what gets optimized.
                </p>
              </div>
            </div>
          </div>

          {/* How to Use */}
          <div className="mt-12 pt-12 border-t border-gray-100">
            <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">How to Use the SVG Optimizer</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  1
                </div>
                <h3 className="font-semibold text-ink mb-2">Paste or Upload SVG</h3>
                <p className="text-sm text-gray-600">
                  Paste your SVG code into the input field or upload an SVG file from your
                  device. Use the sample button to try a demo.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  2
                </div>
                <h3 className="font-semibold text-ink mb-2">Configure Plugins</h3>
                <p className="text-sm text-gray-600">
                  Optionally expand the plugins panel to enable or disable specific SVGO
                  optimizations. Toggle multipass for deeper optimization.
                </p>
              </div>
              <div className="panel p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">
                  3
                </div>
                <h3 className="font-semibold text-ink mb-2">Download Result</h3>
                <p className="text-sm text-gray-600">
                  Click Optimize SVG, review the size reduction stats and before/after preview,
                  then copy or download your optimized file.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
