import { Metadata } from 'next';
import { MathOcr } from '@/features/math-ocr/components/math-ocr';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Math OCR | Image of a Formula to LaTeX',
    description:
        'Turn a picture of a printed equation into LaTeX or MathML in your browser. Crop, read, check the preview and copy. The picture is not uploaded.',
    keywords: ['image to latex', 'math ocr', 'equation to latex', 'formula recognition'],
    alternates: { canonical: '/tools/math-ocr' },
};

export default function MathOcrPage() {
    return (
        <ToolPage
            slug="math-ocr"
            name="Math OCR"
            category="UtilitiesApplication"
            description="Turn a picture of a printed formula into LaTeX."
            features={['Crop to one formula', 'Rendered preview', 'Copy LaTeX or MathML']}
            tool={<MathOcr />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What it reads well</h2>
                    <p className="max-w-[65ch]">
                        One printed formula at a time, cropped close. Handwriting, whole paragraphs and faint or steeply
                        angled photos often come out wrong, so compare the preview with your picture before using it.
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
