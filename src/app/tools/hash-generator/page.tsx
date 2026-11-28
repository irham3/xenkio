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
          <div className="grid gap-8 text-sm leading-relaxed text-gray-600 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold text-ink">Password hashing</h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>Use Argon2id for new password storage, or bcrypt where a system expects it.</li>
                <li>Bcrypt reads only 72 bytes, so this tool rejects longer input.</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xl font-semibold text-ink">Digests and checksums</h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>MD5 and SHA-1 have broken collision resistance, so avoid them for security.</li>
                <li>A salt is added before the text; to verify a salted digest, type the salt first.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
