import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import TextEncryptorClient from './client';
import { notFound } from 'next/navigation';

const slug = 'text-encryptor';

export const metadata: Metadata = {
    title: 'Text Encryptor - AES-256-GCM and OpenPGP Encryption',
    description: 'Encrypt and decrypt text with AES-256-GCM or OpenPGP, using a passphrase or a key pair. Everything runs in your browser and nothing is uploaded.',
    openGraph: {
        title: 'Text Encryptor | Xenkio',
        description: 'Passphrase and public key text encryption that runs in your browser.',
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

export default async function TextEncryptorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Text Encryptor",
        "applicationCategory": "SecurityApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": metadata.description,
        "featureList": [
            "AES-256-GCM encryption with PBKDF2 key derivation",
            "OpenPGP password and public key encryption",
            "ECC and RSA key pair generation",
            "Decryption of messages from earlier versions",
            "Client-side processing"
        ]
    };

    return (
        <div className="container mx-auto px-4 py-12 max-w-6xl">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Tool Header */}
            <div className="text-center mb-12">
                <h1 className="text-4xl font-extrabold text-gray-900 mb-4">{tool.title}</h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">{metadata.description}</p>
            </div>

            {/* Feature Component */}
            <TextEncryptorClient />
        </div>
    );
}
