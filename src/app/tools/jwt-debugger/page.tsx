import { Metadata } from 'next';
import { JwtDebuggerClient } from './client';
import { Shield, Code, Lock } from '@phosphor-icons/react/dist/ssr';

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

            {/* Content Section */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                    <div className="space-y-16">
                        <div className="grid md:grid-cols-3 gap-8 text-center">
                            <div className="p-6 space-y-4 panel">
                                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                                    <Shield className="w-6 h-6 text-primary-600"  weight="duotone"/>
                                </div>
                                <h3 className="font-semibold text-ink">Verify Integrity</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Instantly check if a token has been tampered with by verifying its signature against a secret.
                                </p>
                            </div>
                            <div className="p-6 space-y-4 panel">
                                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                                    <Code className="w-6 h-6 text-primary-600"  weight="duotone"/>
                                </div>
                                <h3 className="font-semibold text-ink">Deep Inspection</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Decode headers and payload sections to see raw claims and metadata in a structured format.
                                </p>
                            </div>
                            <div className="p-6 space-y-4 panel">
                                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                                    <Lock className="w-6 h-6 text-primary-600"  weight="duotone"/>
                                </div>
                                <h3 className="font-semibold text-ink">Secure Signing</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Create new tokens for testing using standard algorithms like HS256 with zero server tracking.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-8 max-w-4xl mx-auto">
                            <div className="space-y-4">
                                <h2 className="text-3xl font-semibold text-ink tracking-tight">Understanding JWT Verification</h2>
                                <p className="text-gray-600 leading-relaxed">
                                    The signature part of a JWT (the third part of the string) is what makes it secure. It is created by hashing the header and payload with a secret key. If even a single character in the payload is changed, the signature will no longer match, allowing the receiver to reject the token.
                                </p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-xl font-semibold text-ink">Verification Steps</h3>
                                    <ul className="space-y-3 text-gray-600 text-sm">
                                        <li className="flex gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            <span><strong>Decode:</strong> Extract header and claims to read data.</span>
                                        </li>
                                        <li className="flex gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            <span><strong>Verify:</strong> Re-hash the data with the secret key.</span>
                                        </li>
                                        <li className="flex gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            <span><strong>Compare:</strong> Ensure the generated hash matches the signature.</span>
                                        </li>
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-xl font-semibold text-ink">Algorithms Supported</h3>
                                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden text-sm">
                                        <div className="divide-y divide-gray-100 font-mono">
                                            <div className="p-3 text-gray-700 font-semibold">HS256 (HMAC + SHA-256)</div>
                                            <div className="p-3 text-gray-700 font-semibold">HS384 (HMAC + SHA-384)</div>
                                            <div className="p-3 text-gray-700 font-semibold">HS512 (HMAC + SHA-512)</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
