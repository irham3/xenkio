import { Metadata } from 'next';
import ComparePdfClient from './client';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Compare PDF Online Free',
    description:
        'Compare two PDF files side-by-side with pixel-perfect accuracy. Visual ghosting overlay, red-glow pixel diff, and multi-page navigation.',
    keywords: [
        'compare pdf',
        'pdf comparison',
        'diff pdf',
        'pdf changes',
        'compare pdf online',
        'pdf diff tool',
        'visual pdf compare',
        'pdf version compare',
        'contract compare',
        'document compare',
    ],
};

export default function ComparePdfPage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ToolJsonLd
                slug="compare-pdf"
                name="Compare PDF"
                category="UtilitiesApplication"
                description="Compare two PDF files with visual ghosting overlay and pixel-level diff. Identify layout shifts, small-print changes, and edits instantly."
                features={[
                    'Visual Ghosting overlay with adjustable opacity',
                    'Pixel-by-pixel red-glow diff view',
                    'Side-by-side comparison',
                    'Multi-page support',
                    'Client-side processing — files never uploaded',
                ]}
            />
            <ComparePdfClient />
        </div>
    );
}
