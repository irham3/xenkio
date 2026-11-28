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
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Plain Text Table Output</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">ASCII Borders</strong> | Generate tables with
                  plus, dash, and pipe characters that render reliably in terminals, source comments,
                  README files, and support tickets. Switch to Unicode box borders or a Markdown table
                  when the destination calls for it.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Column Wrapping</strong> | Keep wide content readable
                  by setting a maximum column width. Long cells wrap into multiple table lines.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Flexible Input</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Delimiter Detection</strong> | Paste CSV, TSV,
                  semicolon-separated, or pipe-separated text and let the tool pick the likely delimiter.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Private by Design</strong> | Everything runs locally
                  in your browser, so the data you paste never leaves your device.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
