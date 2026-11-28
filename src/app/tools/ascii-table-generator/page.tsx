import { Metadata } from 'next';
import AsciiTableGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'ASCII Table Generator | Convert CSV to Plain Text Tables',
  description:
    'Generate clean ASCII tables from CSV, TSV, semicolon-separated, or pipe-separated data. Copy plain text tables for READMEs, terminals, docs, and tickets.',
  keywords: [
    'ascii table generator',
    'csv to ascii table',
    'plain text table',
    'terminal table',
    'readme table generator',
    'text table generator',
  ],
  openGraph: {
    title: 'ASCII Table Generator | Free Plain Text Table Tool',
    description:
      'Convert delimited data into clean ASCII tables with header rows, alignment, wrapping, and copy/download output.',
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

export default function AsciiTableGeneratorPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'ASCII Table Generator',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description:
      'Generate clean ASCII tables from CSV, TSV, semicolon-separated, or pipe-separated data.',
    featureList: [
      'CSV, TSV, semicolon, and pipe input',
      'Automatic delimiter detection',
      'Header row support',
      'ASCII, Unicode box, and Markdown table styles',
      'Column alignment options',
      'Long cell wrapping',
      'Copy and TXT download',
      'Client-side processing',
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <AsciiTableGeneratorClient />
      </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Output</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">ASCII borders</strong> use plus, dash and pipe characters that suit terminals, source comments and README files.
                </li>
                <li>
                  <strong className="font-semibold text-ink">Long cells</strong> wrap onto more lines when they exceed the maximum column width.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
