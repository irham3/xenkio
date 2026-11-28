
import { Metadata } from 'next';
import ZipExtractorClient from './client';



export const metadata: Metadata = {
    title: 'Free Zip Extractor Online',
    description: 'Instantly extract and unzip files from ZIP archives online. Private and fast, for archives up to 1 GB. Works entirely in your browser.',
    keywords: ['zip extractor', 'unzip files online', 'extract zip', 'online zip opener', 'free zip extractor'],
    openGraph: {
        title: 'Online Zip Extractor | Secure & Private Unzipping',
        description: 'Extract your zip archives instantly in the browser. High security, no server uploads.',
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

export default function ZipExtractorPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Zip Extractor Online",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Extract ZIP archives in your browser. List contents, download individual files, or download them all. Free browser-based utility.",
        "featureList": [
            "Online ZIP extraction",
            "Individual file download",
            "Search within archive",
            "Privacy-focused local execution"
        ]
    };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ZipExtractorClient />

      <div className="mt-12 grid gap-10 border-t border-gray-200 pt-8 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
          <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
            <li>Standard ZIP files up to 1 GB can be opened.</li>
            <li>Password-protected archives are not supported.</li>
            <li>Files with unsupported compression cannot be extracted.</li>
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Downloading</h2>
          <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
            <li>Folders are not recreated; each file downloads separately.</li>
            <li>For more than 20 files you are asked to confirm, and your browser may ask you to allow multiple downloads.</li>
            <li>Closing or reloading the page clears the opened archive.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
