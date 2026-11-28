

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
                summary={'Protect & Unlock PDF either encrypts a PDF with AES-128 and a password you choose, or saves an unprotected copy of an encrypted PDF whose password you know. It takes one file at a time, returns a new PDF to download, and processes it in your browser.'}
                steps={[
                    'Choose Protect or Unlock at the top.',
                    'Click Select PDF file or drop the document onto the page.',
                    'Enter the password; for protection, open Advanced options to set permissions.',
                    'Press Protect PDF or Unlock PDF and download the result.',
                ]}
                questions={[
                    {
                        question: 'Can it unlock a PDF if I forgot the password?',
                        answer: 'No. It does not guess or recover passwords. A file that needs a password to open can only be unlocked with that password. If a PDF opens without one but restricts printing or copying, leave the field empty to save an unrestricted copy.',
                    },
                    {
                        question: 'What are the password rules when protecting a file?',
                        answer: 'Passwords can be up to 32 characters of unaccented letters, numbers, spaces and common symbols. The owner password is optional, and a random one is generated if you leave it empty. A lost open password cannot be recovered by this tool.',
                    },
                    {
                        question: 'Which permissions can I control?',
                        answer: 'You can allow or block printing, copying, modifying and annotating. By default only printing is allowed. These permission flags depend on the PDF viewer honouring them, so rely on the open password when the content itself must stay private.',
                    },
                ]}
            />
        </>
    );
}
