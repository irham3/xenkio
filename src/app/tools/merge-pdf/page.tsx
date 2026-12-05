import { Metadata } from 'next';
import { MergePdfClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Merge PDF Online Free',
    description:
        'Combine multiple PDF files into one document. Drag to reorder, rotate each file, and keep or standardize page sizes. Free and runs in your browser.',
    keywords: [
        'merge pdf',
        'combine pdf',
        'pdf merger',
        'join pdf',
        'merge pdf online',
        'pdf combiner',
        'free pdf merger',
    ],
};

export default function MergePdfPage() {
    return (
        <ToolPage
            slug="merge-pdf"
            name="Merge PDF"
            category="UtilitiesApplication"
            features={[
                'Combine multiple PDFs',
                'Drag and drop reordering',
                'Secure client-side processing',
                'Fast and free',
            ]}
            tool={<MergePdfClient />}
        >
            <ToolGuide
                title={'What does the Merge PDF tool do?'}
                summary={
                    'Merge PDF joins two or more PDF files into one in the order you arrange, with per-file rotation and optional A4, Letter or Legal page size, in your browser.'
                }
                questions={[
                    {
                        question: 'Can I merge a password-protected PDF?',
                        answer: 'No. Encrypted files, including ones that only restrict editing or printing, are rejected. Remove restrictions first, for example with Protect & Unlock PDF if you know the password.',
                    },
                    {
                        question: 'Are bookmarks and form fields preserved?',
                        answer: 'Bookmarks are not carried over. Links to other pages of the same file are re-pointed. Form fields keep values but may no longer be editable.',
                    },
                ]}
            />
        </ToolPage>
    );
}
