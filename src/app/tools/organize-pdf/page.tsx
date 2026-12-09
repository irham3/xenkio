import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { OrganizePdfClient } from './client';

export const metadata: Metadata = {
    title: 'Organize PDF Pages Online Free: Reorder, Rotate, Delete',
    description:
        'Reorder, rotate, delete and extract PDF pages from one or more files. Bookmarks and links keep working. Runs offline in your browser.',
    keywords: [
        'organize pdf',
        'rearrange pdf pages',
        'reorder pdf pages',
        'rotate pdf pages',
        'delete pdf pages',
        'remove blank pages from pdf',
        'duplicate pdf page',
        'reverse pdf page order',
        'extract pdf pages',
        'pdf page organizer',
    ],
};

export default function OrganizePdfPage() {
    return (
        <ToolPage
            slug="organize-pdf"
            name="Organize PDF"
            category="UtilitiesApplication"
            features={[
                'Drag pages into a new order, with full keyboard support',
                'Rotate, delete, duplicate and insert blank pages',
                'Combine pages from several PDFs on one board',
                'Bookmarks and internal links follow their pages',
                'Turn sideways and upside-down text pages upright in one step',
                'Select odd, even or blank pages in one click',
                'Undo and redo every change',
                'Extract selected pages to a new PDF',
                'Runs in your browser; files are not uploaded',
            ]}
            tool={<OrganizePdfClient />}
        >
            <ToolGuide
                title="What does Organize PDF do?"
                summary="Organize PDF shows every page of one or more PDFs as a thumbnail you can drag into a new order. You can rotate, delete or duplicate pages, add blank ones, select odd, even or blank pages, and download the result as one PDF. Bookmarks and links between pages move with their pages; a link to a page you removed is removed too. Pages are copied as they are, so text stays selectable and quality does not drop. Everything happens on your device."
                questions={[
                    {
                        question: 'Can I combine pages from different PDFs?',
                        answer: 'Yes. Add as many PDFs as you like. Their pages land on the same board, each marked with a letter (A, B, C...) for the file it came from, and you can mix them in any order.',
                    },
                    {
                        question: 'How does it find blank pages?',
                        answer: 'Each page is drawn small and the share of pixels darker than the paper is measured. Pages with almost no ink, under 0.1% of the page, are selected so you can check them and delete them. Grey or yellowed scans of empty pages count as blank too.',
                    },
                    {
                        question: 'Does rotating or reordering reduce quality?',
                        answer: 'No. Pages are copied from the original file and only their order and rotation change. Nothing is turned into an image.',
                    },
                    {
                        question: 'Can I open a password-protected PDF?',
                        answer: 'No. Encrypted files, including ones that only restrict editing or printing, are refused. Remove the password first, for example with Protect & Unlock PDF if you know it.',
                    },
                ]}
            />
        </ToolPage>
    );
}
