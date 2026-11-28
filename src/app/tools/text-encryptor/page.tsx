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
                summary="Text Encryptor locks a message so only someone with the right passphrase or private key can read it. It produces AES-256-GCM text or armored OpenPGP messages, and can generate ECC or RSA key pairs. Encryption and decryption run in your browser, and the text and keys are not uploaded."
                steps={[
                    "Choose Symmetric Encryption for a shared passphrase, or Asymmetric (RSA/PGP) for key pairs.",
                    "Pick Encrypt, Decrypt or Generate Keys.",
                    "Paste the message, then enter the passphrase or the matching PGP key.",
                    "Press the action button and copy the result.",
                ]}
                questions={[
                    {
                        question: "How is the AES key made from my passphrase?",
                        answer: "PBKDF2 with SHA-256 runs 600,000 iterations over the passphrase and a random 16 byte salt to produce a 256 bit key. Each message also gets a random 12 byte IV. The output starts with xk1. and contains the salt, IV and authenticated ciphertext.",
                    },
                    {
                        question: "Can GnuPG open the messages?",
                        answer: "Choose the OpenPGP password message format, or encrypt with a public key, to get a standard armored PGP block. The default AES-256-GCM format is specific to this tool and has to be decrypted here or with software that implements the same layout.",
                    },
                    {
                        question: "What key types can I generate?",
                        answer: "ECC on Curve25519 or RSA with 4096 bits. A name and email are required, and a passphrase protecting the private key is optional but sensible. The page does not store the generated keys, so copy both before leaving.",
                    },
                ]}
            />
        </>
    );
}
