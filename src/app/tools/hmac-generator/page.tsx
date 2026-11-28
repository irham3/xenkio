
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { HmacGeneratorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'HMAC Generator',
    description: 'Generate HMAC signatures (MD5, SHA256, SHA512) instantly. Secure, client-side tool for developers to debug API webhooks and verify data integrity.',
    keywords: ['hmac generator', 'hmac sha256', 'hmac md5', 'hmac online', 'jwt signature', 'api security tool'],
};

export default function HmacGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === 'hmac-generator');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "HMAC Generator",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Support for MD5, SHA-1, SHA-2, SHA3-256 and RIPEMD-160",
            "Text, hex or Base64 secret keys",
            "Signature verification",
            "Hex and Base64 output",
            "Client-side processing (Secure)",
            "Instant results"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <HmacGeneratorClient />
            </div>
            <ToolGuide
                title="What does the HMAC Generator compute?"
                summary="HMAC Generator signs a message with a text, hex or Base64 key using MD5, SHA-1, SHA-224, SHA-256, SHA-384, SHA-512, SHA3-256 or RIPEMD-160, outputting Hex, Base64 or Base64URL in your browser."
                questions={[
                    {
                        question: 'Why does my webhook signature not match?',
                        answer: 'Use the raw request body byte for byte, then check algorithm, key encoding and output format. A sha256= prefix on the pasted signature is ignored.',
                    },
                    {
                        question: 'Which algorithm should I choose?',
                        answer: 'Whatever the receiving service specifies; for new designs, SHA-256 or stronger. MD5 and SHA-1 are for older systems and should be avoided in new work.',
                    },
                ]}
            />
        </>
    );
}
