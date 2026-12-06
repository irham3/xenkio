import { Metadata } from 'next';
import { PDFCompressorClient } from './client';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'PDF Compressor - Reduce File Size Online',
    description:
        'Compress PDF files online for free. Reduce the size of your PDF documents while maintaining quality. Secure browser-based processing with instant download.',
    keywords: ['compress pdf', 'reduce pdf size', 'online pdf compressor', 'shrink pdf', 'pdf optimizer'],
};

export default function PDFCompressorPage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ToolJsonLd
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
            />
            <PDFCompressorClient />

            <section className="mt-12 space-y-4 border-t border-gray-200 pt-12">
                <h2 className="text-xl font-semibold tracking-tight text-ink">How PDF compression works</h2>
                <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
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
            </section>
        </div>
    );
}
