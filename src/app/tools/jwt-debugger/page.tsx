import { Metadata } from 'next';
import { JwtDebuggerClient } from './client';

export const metadata: Metadata = {
    title: 'JWT Debugger | Verify, Decode & Sign JSON Web Tokens',
    description: 'A professional tool to decode, verify, and sign JSON Web Tokens (JWT). Supports HS256 algorithm and signature verification. 100% client-side.',
    keywords: ['jwt debugger', 'jwt verifier', 'jwt sign', 'decode jwt', 'json web token', 'hs256'],
    openGraph: {
        title: 'JWT Debugger | Free Online Developer Tool',
        description: 'Instantly decode, verify signature, and sign JWTs in your browser.',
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

    }
};

export default function JwtDebuggerPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "JWT Debugger",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Professional tool to encode (sign), decode, and verify JSON Web Tokens. Verifies signatures with a shared secret, public key or JWK.",
        "featureList": [
            "JWT Signature Verification",
            "JWT Encoding/Signing",
            "JWT Decoding",
            "HS, RS, PS, ES and EdDSA algorithms",
            "Formatted JSON Output",
            "Secure Client-Side Processing"
        ]
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <JwtDebuggerClient />
            </section>

            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 sm:px-8">
                    <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How verification works</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                The signature covers the header and payload, so changing either one makes verification
                                fail. Decoding alone does not verify a token.
                            </p>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Keys and secrets</h2>
                            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                                <li>HS algorithms use a shared secret.</li>
                                <li>RS, PS, ES and EdDSA verify with a PEM public key, certificate or JWK.</li>
                                <li>Signing needs a PKCS#8 PEM private key or a private JWK.</li>
                                <li>The payload is only encoded, not encrypted, so never put secrets in it.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
