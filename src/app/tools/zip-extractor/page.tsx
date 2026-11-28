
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

      <section className="mt-12 space-y-6 border-t border-dashed border-gray-300 pt-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-xl font-semibold tracking-tight text-ink">How to unzip files online</h2>
          <p className="leading-relaxed">
            Our tool makes it simple to handle compressed archives. Whether you have a single small file or a
            large project, you can get your files extracted into 3 simple steps.
          </p>
        </div>
        <ol className="grid gap-6 md:grid-cols-2">
          <li className="flex gap-4">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-washi-deep font-mono text-sm text-ink">1</span>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Select zip archive</h3>
              <p className="text-sm leading-relaxed">Click the upload area or drag and drop your `.zip` file into the extractor. Standard ZIP files up to 1 GB are supported; password-protected archives are not.</p>
            </div>
          </li>
          <li className="flex gap-4">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-washi-deep font-mono text-sm text-ink">2</span>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Browse contents</h3>
              <p className="text-sm leading-relaxed">Once processed, you&apos;ll see a list of all files and folders. Use the search bar to quickly find specific items within large archives.</p>
            </div>
          </li>
          <li className="flex gap-4">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-washi-deep font-mono text-sm text-ink">3</span>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Download files</h3>
              <p className="text-sm leading-relaxed">Click the download icon on individual files, or use &quot;Download all&quot; to save every file from the archive. Folders are not recreated; each file downloads separately.</p>
            </div>
          </li>
          <li className="flex gap-4">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-washi-deep font-mono text-sm text-ink">4</span>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Safe session</h3>
              <p className="text-sm leading-relaxed">Your files remain in your browser memory only. Refreshing the page or closing the tab immediately wipes all session data for your security.</p>
            </div>
          </li>
        </ol>
      </section>

      <div className="mt-10 grid gap-8 border-t border-gray-200 pt-8 md:grid-cols-3">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Fast</h2>
          <p className="text-sm leading-relaxed">Process archives instantly using client-side JSZip engine. No waiting for uploads or downloads.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Private</h2>
          <p className="text-sm leading-relaxed">Your files never leave your computer. All extraction happens directly in your browser session.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold tracking-tight text-ink">No installation</h2>
          <p className="text-sm leading-relaxed">Works on any device without downloading heavy software. Open zip files on mobile, tablet, or PC.</p>
        </section>
      </div>
    </div>
  );
}
