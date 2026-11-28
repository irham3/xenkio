import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import TextEncryptorClient from './client';
import { notFound } from 'next/navigation';

const slug = 'text-encryptor';

export const metadata: Metadata = {
    title: 'Text Encryptor - AES-256-GCM and OpenPGP Encryption',
    description: 'Encrypt and decrypt text with AES-256-GCM or OpenPGP, using a passphrase or a key pair. Everything runs in your browser and nothing is uploaded.',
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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                {/* Feature Component */}
                <TextEncryptorClient />
            </div>
            <ToolGuide
                title="What does the Text Encryptor do?"
                summary="Text Encryptor turns a message into AES-256-GCM text or armored OpenPGP using a passphrase or public key, and decrypts it. It runs in your browser; text and keys are not uploaded."
                questions={[
                    {
                        question: "Can GnuPG open the messages?",
                        answer: "Only OpenPGP password or public key messages. The default AES-256-GCM format is specific to this tool and needs it or software implementing the same layout.",
                    },
                    {
                        question: "What key types can I generate?",
                        answer: "ECC Curve25519 or RSA 4096. Name and email are required; a private key passphrase is optional. Keys are not stored, so copy both before leaving.",
                    },
                ]}
            />
        </>
    );
}
