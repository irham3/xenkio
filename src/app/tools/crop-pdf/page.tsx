import { Metadata } from 'next';
import CropPdfTool from '@/features/crop-pdf/components/crop-pdf-tool';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Crop PDF Online Free - Trim PDF Pages',
    description:
        'Crop PDF pages online for free. Visually trim margins, hide headers and footers, or resize page area. All pages or per-page cropping. No upload required.',
    keywords: [
        'crop pdf',
        'trim pdf',
        'pdf cropper',
        'remove pdf margins',
        'resize pdf pages',
        'cut pdf margins',
        'free pdf crop tool',
    ],
};

export default function CropPdfPage() {
    return (
        <ToolPage
            slug="crop-pdf"
            name="Crop PDF"
            category="UtilitiesApplication"
            features={[
                'Visual PDF crop editor',
                'Crop all pages or individually',
                'Hide margins and headers',
                'Instant download',
                '100% local processing',
            ]}
            tool={<CropPdfTool />}
        >
            <ToolGuide
                title="How does Crop PDF trim pages?"
                summary="Crop PDF opens one PDF, lets you drag a crop box per page or one for all pages, and downloads a new file with those page boundaries. It runs in your browser."
                questions={[
                    {
                        question: 'Does cropping delete the hidden content?',
                        answer: 'No. Content outside the box stays in the file and can be recovered. Do not use cropping to remove passwords, account numbers or other sensitive text.',
                    },
                    {
                        question: 'Can I crop a password protected PDF?',
                        answer: 'Not directly. Encrypted files are rejected, so remove the password protection first and load the unlocked copy.',
                    },
                ]}
            />
        </ToolPage>
    );
}
