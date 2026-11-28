import { Metadata } from 'next';
import UnixTimestampClient from './client';



export const metadata: Metadata = {
  title: 'Unix Timestamp Converter',
  description: 'Convert Unix timestamps to human-readable dates and vice versa. Supports seconds and milliseconds, multiple timezones, and various date formats.',
  keywords: [
    'unix timestamp',
    'epoch converter',
    'timestamp to date',
    'date to timestamp',
    'unix time converter',
    'epoch time',
    'javascript timestamp',
    'unix epoch online',
    'time converter',
    'datetime converter',
  ],
  openGraph: {
    title: 'Unix Timestamp Converter | Free Online Epoch Time Tool',
    description: 'Convert between Unix timestamps and human-readable dates instantly. Supports multiple timezones and formats.',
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
    title: 'Unix Timestamp Converter',
    description: 'Convert Unix timestamps to dates and dates to timestamps online.',
    images: ['/og-image.jpg'],

  },
};

export default function UnixTimestampPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Unix Timestamp Converter",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Convert Unix timestamps to human-readable dates and vice versa. Supports multiple timezones.",
    "featureList": [
      "Timestamp to Date",
      "Date to Timestamp",
      "Seconds & Milliseconds",
      "Multiple timezones"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />


      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-8">
        <UnixTimestampClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Unix time</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>A Unix timestamp counts seconds since 1 January 1970, 00:00:00 UTC, ignoring leap seconds.</li>
                <li>The value itself carries no timezone.</li>
                <li>Systems that store it as a signed 32-bit integer overflow after 19 January 2038, 03:14:07 UTC.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Seconds or milliseconds</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>Current timestamps have 10 digits in seconds and 13 digits in milliseconds.</li>
                <li>JavaScript <code>Date.now()</code> and Java return milliseconds, while most Unix tools use seconds.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
