import { Metadata } from 'next';
import ChecksumCheckerClient from './client';

export const metadata: Metadata = {
    title: 'Checksum Checker: MD5, SHA-256 and CRC32',
    description:
        'Verify a file with MD5, SHA-1, SHA-256, SHA-512 and CRC32 checksums. Drop a file in and compare. It is processed in your browser and never uploaded.',
    keywords: [
        'checksum checker',
        'file checksum',
        'md5 checksum',
        'sha256 checksum',
        'sha512 checksum',
        'crc32 checker',
        'file integrity verification',
        'hash checker',
        'file hash',
    ],
    openGraph: {
        title: 'Checksum Checker | File Integrity Verification',
        description:
            'Compute and verify file checksums (MD5, SHA-256, SHA-512, CRC32) directly in your browser. No upload required.',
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
        title: 'Checksum Checker | File Integrity Verification',
        description:
            'Compute and verify file checksums (MD5, SHA-256, SHA-512, CRC32) directly in your browser.',
        images: ['/og-image.jpg'],
    },
};

export default function ChecksumCheckerPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Checksum Checker',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Compute MD5, SHA-1, SHA-256, SHA-512, and CRC32 checksums for any file. Verify file integrity by comparing against a known hash.',
        featureList: [
            'MD5, SHA-1, SHA-256, SHA-512, CRC32 support',
            'Drag & drop file upload',
            'Instant checksum computation',
            'Inline hash verification',
            '100% client-side — no file uploads',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <ChecksumCheckerClient />
            </section>

      <section>
        <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What a mismatch means</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>The file differs from the one the hash was published for, through corruption or tampering.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Which algorithm to use</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                <li>
                  <strong className="font-semibold text-ink">SHA-256</strong> is the usual choice for verifying software downloads.
                </li>
                <li>
                  <strong className="font-semibold text-ink">MD5 and CRC32</strong> catch accidental corruption but do not protect against tampering.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
        </div>
    );
}
