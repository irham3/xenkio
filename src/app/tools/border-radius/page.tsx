import { Metadata } from 'next';
import BorderRadiusClient from './client';

export const metadata: Metadata = {
  title: 'CSS Border Radius Generator',
  description: 'Generate custom CSS border-radius values with a visual editor. Control individual corners, choose units, use presets, and copy CSS code instantly.',
  keywords: ['border radius generator', 'css border radius', 'rounded corners', 'border radius tool', 'css generator', 'border radius preview'],
  openGraph: {
    title: 'CSS Border Radius Generator | Free Online Tool',
    description: 'Generate custom CSS border-radius with visual editor. Copy CSS code instantly.',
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

export default function BorderRadiusPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "CSS Border Radius Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Generate custom CSS border-radius values with a visual editor. Control individual corners, use preset shapes, and copy CSS code instantly.",
    "featureList": [
      "Individual corner control",
      "Elliptical corners with separate horizontal and vertical radii",
      "Linked/unlinked mode",
      "Multiple unit support (px, %, rem, em)",
      "Preset shapes",
      "Live preview",
      "CSS code export"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <BorderRadiusClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Radius syntax</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">Elliptical corners</strong> use the slash syntax, for example 30% 70% / 40% 60%.
                </li>
                <li>
                  <strong className="font-semibold text-ink">Percentages</strong> scale with the element size, rem and em scale with font size, and px stays fixed.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
