import { Metadata } from 'next';
import { PDFCompressorClient } from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { SizeLinks } from '@/features/size-pages/components/size-links';

export const metadata: Metadata = {
    title: 'PDF Compressor - Reduce File Size Online',
    description:
        'Compress PDF files online for free. Reduce the size of your PDF documents while maintaining quality. Secure browser-based processing with instant download.',
    keywords: ['compress pdf', 'reduce pdf size', 'online pdf compressor', 'shrink pdf', 'pdf optimizer'],
};

export default function PDFCompressorPage() {
    return (
        <ToolPage
            slug="pdf-compressor"
            name={'PDF Compressor'}
            category="UtilitiesApplication"
            features={[
                'Three compression levels plus image quality and size controls',
                'Optional target size ("Get under" some MB)',
                'Text and vector graphics stay selectable',
                'Browser-based processing for privacy',
                'Metadata removal option',
                'Progress tracking',
                'Instant download',
            ]}
            tool={<PDFCompressorClient />}
        >
            <GuideSection title="How PDF compression works">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        JPEG images inside the document are re-encoded at the quality and resolution of the level you
                        pick, or at the quality and longest side you set under Advanced.
                    </li>
                    <li>
                        With a target size, the tool makes up to six passes to find the best quality that fits. If it
                        cannot get under the target, it says so and gives you the smallest result.
                    </li>
                    <li>Text and vector graphics are left untouched unless you flatten pages.</li>
                    <li>A result is offered only when it is smaller than the original.</li>
                    <li>
                        Photo-heavy PDFs shrink the most, while text-only files are often already close to their
                        smallest size.
                    </li>
                </ul>
            </GuideSection>
            <GuideSection title="Have an exact limit to meet?">
                <p>These pages start with the size already set and show what fits in it.</p>
                <SizeLinks tool="pdf-compressor" />
            </GuideSection>
        </ToolPage>
    );
}
