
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
                summary="HMAC Generator signs a message with a secret key and shows the resulting code as you type. It supports MD5, SHA-1, SHA-224, SHA-256, SHA-384, SHA-512, SHA3-256 and RIPEMD-160, reads keys as text, hex or Base64, and writes output in Hex, Base64 or Base64URL. It runs in your browser."
                steps={[
                    'Pick the hash algorithm; SHA-256 is selected by default.',
                    'Enter the secret key and set how it is encoded.',
                    'Paste the message exactly as it will be signed.',
                    'Copy the signature, or paste an expected one to compare.',
                ]}
                questions={[
                    {
                        question: 'Why does my webhook signature not match?',
                        answer: 'Check that the message is the raw request body, byte for byte, since changed spacing or line endings alter the result. Then confirm the algorithm, key encoding and output format. A prefix such as sha256= on the pasted signature is ignored during comparison.',
                    },
                    {
                        question: 'What is the difference between HMAC and a plain hash?',
                        answer: 'A plain hash depends only on the data, so anyone can recompute it. HMAC, defined in RFC 2104, mixes a secret key into the calculation. Only holders of the key can produce a matching code, which lets a receiver check origin and integrity.',
                    },
                    {
                        question: 'Which algorithm should I choose?',
                        answer: 'Use whatever the receiving service specifies. For a new design, SHA-256 or stronger is the usual choice. MD5 and SHA-1 are included for older systems that still require them and should be avoided in new work.',
                    },
                ]}
            />
        </>
    );
}
