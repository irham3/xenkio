

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { ProtectUnlockClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'protect-unlock-pdf';

export const metadata: Metadata = {
    title: 'Protect & Unlock PDF',
    description: 'Secure your PDF with passwords or remove restrictions instantly. Free online tool to protect and unlock PDF documents. Fast, private, and secure.',
    keywords: ['protect pdf', 'unlock pdf', 'encrypt pdf', 'decrypt pdf', 'pdf security', 'password protect pdf', 'remove pdf password'],
};

export default function ProtectUnlockPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Protect & Unlock PDF",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Encrypt PDF",
            "Remove PDF Password",
            "Secure client-side processing"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <ProtectUnlockClient />
            </div>
            <ToolGuide
                title={'What does Protect & Unlock PDF do?'}
                summary={'Protect & Unlock PDF encrypts one PDF with AES-128 and your chosen password, or saves an unprotected copy of an encrypted PDF whose password you know, in your browser.'}
                questions={[
                    {
                        question: 'Can it unlock a PDF if I forgot the password?',
                        answer: 'No, it does not guess or recover passwords. If a PDF opens without one but restricts printing or copying, leave the field empty to unlock it.',
                    },
                    {
                        question: 'What are the password and permission limits?',
                        answer: 'Passwords allow up to 32 unaccented letters, numbers, spaces and common symbols. Permission flags depend on the PDF viewer, so use an open password for private content.',
                    },
                ]}
            />
        </>
    );
}
