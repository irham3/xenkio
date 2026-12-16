import { Metadata } from 'next';
import { ImageToSvg } from '@/features/image-to-svg/components/image-to-svg';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Image to SVG | Vectorize PNG and JPG in Your Browser',
    description:
        'Trace logos, drawings and photos into SVG vector files, in colour or black and white. The picture stays on your device.',
    keywords: ['image to svg', 'png to svg', 'jpg to svg', 'vectorize image', 'vector tracing'],
    alternates: { canonical: '/tools/image-to-svg' },
};

export default function ImageToSvgPage() {
    return (
        <ToolPage
            slug="image-to-svg"
            name="Image to SVG"
            category="DesignApplication"
            description="Trace a picture into an SVG vector file, in colour or black and white."
            features={[
                'Colour and black-and-white tracing',
                'Detail, smoothing and colour controls',
                'Source and result side by side',
                'No upload',
            ]}
            tool={<ImageToSvg />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What traces well</h2>
                    <p className="max-w-[65ch]">
                        Logos, icons, line drawings and flat illustrations give small, clean files. A photograph becomes
                        a posterised drawing with thousands of shapes, often larger than the original JPG. Pictures over
                        2048 pixels on their longer side are scaled down first.
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
