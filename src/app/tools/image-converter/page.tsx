import { Metadata } from 'next';
import { ImageConverterClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { FormatLinks } from '@/features/image-converter/components/format-links';

export const metadata: Metadata = {
    title: 'Image Converter',
    description:
        'Free online image converter for JPG, PNG, WebP, AVIF, JPEG XL and more. Convert in batches in your browser, with no upload.',
};

export default function ImageConverterPage() {
    return (
        <ToolPage
            slug="image-converter"
            name="Image Converter"
            category="UtilitiesApplication"
            features={[
                'Convert JPG/PNG/WebP/AVIF/JPEG XL/BMP/ICO',
                'Batch processing',
                'Custom quality settings',
                'Secure client-side conversion',
            ]}
            tool={<ImageConverterClient />}
        >
            <ToolGuide
                title="Which formats does the Image Converter support?"
                summary="Image Converter reads JPG, PNG, WebP, GIF, BMP, ICO, SVG, TIFF, AVIF, JPEG XL and HEIC images and writes JPG, PNG, WebP, AVIF, JPEG XL, BMP, ICO, SVG, GIF or TIFF in your browser."
                questions={[
                    {
                        question: 'Why do AVIF and JPEG XL ask for a download?',
                        answer: 'Their encoders are not part of the browser, so this page downloads them once when you pick the format (about 4.7 MB for AVIF, 2.3 MB for JPEG XL). Opening an AVIF or JPEG XL file needs them only if your browser cannot read it.',
                    },
                    {
                        question: 'What happens to transparency and animation?',
                        answer: 'JPG, BMP and GIF fill transparency with white. ICO fits within 256 by 256 pixels. Animations become one still frame; HEIC and TIFF use the first image or page.',
                    },
                    {
                        question: 'Is the SVG output a true vector drawing?',
                        answer: 'It is traced into colored paths, best for logos and flat art. More colors usually mean larger files.',
                    },
                ]}
            />
            <nav aria-labelledby="format-pairs" className="mx-auto w-full max-w-[74rem] px-4 pb-12 sm:px-8">
                <h2 id="format-pairs" className="mb-3 text-xl font-semibold text-ink">
                    Converters for one format pair
                </h2>
                <FormatLinks />
            </nav>
        </ToolPage>
    );
}
