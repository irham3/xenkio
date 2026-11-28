import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { UnitConverterClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'unit-converter';

export const metadata: Metadata = {
    title: 'Unit Converter | Free Online Measurement Conversion Tool',
    description: 'Convert between length, weight, temperature, volume, area, speed, pressure, energy, power, data, and time units.',
    keywords: [
        'unit converter',
        'measurement converter',
        'length converter',
        'weight converter',
        'temperature converter',
        'volume converter',
        'speed converter',
        'online converter',
        'metric converter',
        'imperial converter',
    ],
    openGraph: {
        title: 'Unit Converter | Xenkio Tools',
        description: 'Convert any unit instantly. Length, weight, temperature, volume, speed, and more.',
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

export default function UnitConverterPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Unit Converter',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Length conversion',
            'Weight/Mass conversion',
            'Temperature conversion',
            'Volume conversion',
            'Area conversion',
            'Speed conversion',
            'Pressure conversion',
            'Energy conversion',
            'Power conversion',
            'Data/Digital storage conversion',
            'Time conversion',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is safe
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <UnitConverterClient />
            </section>

            {/* SEO Content */}
            <section>
              <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Units that differ</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li><strong className="font-semibold text-ink">Data</strong> uses kB to PB in steps of 1000 and KiB to PiB in steps of 1024.</li>
                      <li><strong className="font-semibold text-ink">Volume</strong> lists US and imperial gallons, pints and fluid ounces separately.</li>
                      <li><strong className="font-semibold text-ink">Power</strong> distinguishes mechanical from metric horsepower.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Temperature formulas</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Fahrenheit = Celsius × 9/5 + 32.</li>
                      <li>Kelvin = Celsius + 273.15.</li>
                      <li>Values below absolute zero are flagged.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
