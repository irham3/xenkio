import { Metadata } from 'next';
import { ToolPage } from '@/components/tools/tool-page';
import { ToolGuide } from '@/components/tools/tool-guide';
import { NormalizePdfClient } from './client';

export const metadata: Metadata = {
    title: 'Normalize PDF Page Size Online Free',
    description:
        'Standardize all PDF pages to a uniform size (A4, Letter, Legal, F4, A3, A5) with Portrait or Landscape orientation. Perfect for scanned documents with uneven page dimensions.',
    keywords: [
        'normalize pdf',
        'standardize pdf size',
        'resize pdf pages',
        'uniform pdf pages',
        'fix uneven scanned pdf',
        'a4 pdf converter',
        'make all pdf pages same size',
        'free pdf tools',
    ],
};

export default function NormalizePdfPage() {
    return (
        <ToolPage
            slug="normalize-pdf"
            name="Normalize PDF Size"
            category="UtilitiesApplication"
            features={[
                'Standardize all PDF pages to A4, A3, A5, US Letter, US Legal, or F4',
                'Portrait and Landscape orientation support',
                'Live preview for Fit, Fill, Center, and Stretch scaling modes',
                'Batch process multi-page documents in one click',
                'Client-side processing — files never uploaded',
            ]}
            tool={<NormalizePdfClient />}
        >
            <ToolGuide
                title="What does Normalize PDF Size do?"
                summary="Normalize PDF Size converts every page of a PDF document to a single uniform paper size and orientation. It is especially useful when combining scanned receipts, phone-camera PDFs, and exported slides that each have different dimensions."
                questions={[
                    {
                        question: 'Which scaling mode should I choose?',
                        answer: 'Use Fit to scale every page inside the target paper size without cropping anything. Choose Fill to cover the entire page edge-to-edge, Center to keep the original physical dimensions centered, or Stretch to match the target aspect ratio exactly.',
                    },
                    {
                        question: 'Are my PDF files uploaded to a server?',
                        answer: 'No. All page inspection, live preview rendering, and PDF normalization run locally in your browser. Your documents never leave your device.',
                    },
                    {
                        question: 'What paper sizes are supported?',
                        answer: 'You can standardize pages to A4, A3, A5, US Letter, US Legal, or F4 / Folio in either Portrait or Landscape orientation.',
                    },
                ]}
            />
        </ToolPage>
    );
}
