import { Metadata } from 'next';
import { ProtectUnlockClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Protect & Unlock PDF',
    description:
        'Secure your PDF with passwords or remove restrictions instantly. Free online tool to protect and unlock PDF documents. Fast, private, and secure.',
    keywords: [
        'protect pdf',
        'unlock pdf',
        'encrypt pdf',
        'decrypt pdf',
        'pdf security',
        'password protect pdf',
        'remove pdf password',
    ],
};

export default function ProtectUnlockPage() {
    return (
        <ToolPage
            slug="protect-unlock-pdf"
            name="Protect & Unlock PDF"
            category="UtilitiesApplication"
            features={['Encrypt PDF', 'Remove PDF Password', 'Secure client-side processing']}
            tool={<ProtectUnlockClient />}
        >
            <ToolGuide
                title={'What does Protect & Unlock PDF do?'}
                summary={
                    'Protect & Unlock PDF encrypts PDFs with AES-128 and your chosen password, or saves unprotected copies of encrypted PDFs that share a password you know, in your browser. Add as many files as you like.'
                }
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
        </ToolPage>
    );
}
