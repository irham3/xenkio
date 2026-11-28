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
        <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
          <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What is Unix Timestamp?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Unix timestamp</strong> (also known as Epoch time or POSIX time)
                  is a system for tracking time as a running total of seconds since the Unix Epoch |
                  January 1, 1970, at 00:00:00 UTC.
                </p>
                <p>
                  This simple representation makes it easy to store, compare, and calculate time differences
                  across different systems and programming languages without timezone confusion.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Seconds vs Milliseconds</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Seconds (10 digits)</strong> | Standard Unix timestamp used
                  by most Unix systems, databases like MySQL and PostgreSQL, and backend systems.
                </p>
                <p>
                  <strong className="text-ink">Milliseconds (13 digits)</strong> | Used by JavaScript
                  (<code className="bg-gray-100 px-1 rounded">Date.now()</code>), Java, and many modern APIs
                  for higher precision.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-gray-200">
            <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">Common Use Cases</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="panel p-5">
                <h3 className="font-semibold text-ink mb-2">Database Queries</h3>
                <p className="text-sm text-gray-600">
                  Convert timestamps from database records to readable dates for debugging and analysis.
                </p>
              </div>
              <div className="panel p-5">
                <h3 className="font-semibold text-ink mb-2">API Development</h3>
                <p className="text-sm text-gray-600">
                  Generate timestamps for API requests and validate response timestamps.
                </p>
              </div>
              <div className="panel p-5">
                <h3 className="font-semibold text-ink mb-2">Log Analysis</h3>
                <p className="text-sm text-gray-600">
                  Decode timestamp values in server logs and application traces.
                </p>
              </div>
              <div className="panel p-5">
                <h3 className="font-semibold text-ink mb-2">JWT Tokens</h3>
                <p className="text-sm text-gray-600">
                  Check expiration times (exp) and issued-at times (iat) in JSON Web Tokens.
                </p>
              </div>
              <div className="panel p-5">
                <h3 className="font-semibold text-ink mb-2">Caching</h3>
                <p className="text-sm text-gray-600">
                  Calculate cache expiration times and verify TTL values.
                </p>
              </div>
              <div className="panel p-5">
                <h3 className="font-semibold text-ink mb-2">Scheduling</h3>
                <p className="text-sm text-gray-600">
                  Plan cron jobs and scheduled tasks with precise timestamp values.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
