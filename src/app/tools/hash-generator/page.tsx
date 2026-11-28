import { Metadata } from 'next';
import HashGeneratorClient from './client';

export const metadata: Metadata = {
  title: 'Hash Generator | MD5, SHA256, Bcrypt, Argon2 Online Tool',
  description: 'Generate secure hashes instantly. Supports MD5, SHA-1, SHA-256, SHA-512, Bcrypt, Argon2id, and RIPEMD-160. Includes salt support and verification.',
  keywords: ['hash generator', 'md5 generator', 'sha256 generator', 'bcrypt generator', 'argon2 generator', 'online hasher', 'hash verifier', 'password hasher'],
  openGraph: {
    title: 'Hash Generator | Secure Online Hashing Tool',
    description: 'Generate and verify hashes instantly. Supports modern algorithms like Bcrypt and Argon2 along with classics like MD5 and SHA.',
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

export default function HashGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Hash Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Generate secure hashes instantly. Supports MD5, SHA-1, SHA-256, SHA-512, Bcrypt, Argon2id, and RIPEMD-160.",
    "featureList": [
      "Support for multiple algorithms",
      "Salt support",
      "Client-side processing",
      "Instant verification"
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
        <HashGeneratorClient />
      </section>

      {/* SEO Content */}
      <section className="border-t border-gray-200">
        <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">Modern Password Hashing</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">Argon2id</strong> | Winner of the Password Hashing Competition.
                  Memory-hard and resistant to GPU attacks. Use this for new password storage systems.
                </p>
                <p>
                  <strong className="text-ink">Bcrypt</strong> | Industry standard for over a decade.
                  Adaptive cost factor makes it future-proof. Excellent for most production use cases.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">General Purpose Hashing</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="text-ink">SHA-256 & SHA-512</strong> | Secure standards for digital signatures,
                  file integrity verification, and authentication protocols.
                </p>
                <p>
                  <strong className="text-ink">MD5 & SHA-1</strong> | Fast algorithms with broken collision resistance.
                  Only use for non-security checksums and legacy compatibility.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
