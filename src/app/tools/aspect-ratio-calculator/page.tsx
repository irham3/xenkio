import { Metadata } from 'next';
import { AspectRatioCalculator } from '@/features/aspect-ratio-calculator/components/aspect-ratio-calculator';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Aspect Ratio Calculator for Images and Video',
    description:
        'Calculate aspect ratios, simplify dimensions, and resize images or videos while preserving proportions. Includes common presets and CSS aspect-ratio output.',
    keywords: [
        'aspect ratio calculator',
        'image ratio calculator',
        'video aspect ratio',
        'resize image ratio',
        'calculate missing width height',
        'css aspect ratio',
        '16:9 calculator',
        '9:16 calculator',
    ],
};

export default function AspectRatioCalculatorPage() {
    return (
        <ToolPage
            slug="aspect-ratio-calculator"
            name="Aspect Ratio Calculator"
            category="UtilitiesApplication"
            features={[
                'Simplify width and height into the smallest ratio',
                'Calculate missing width or height while preserving aspect ratio',
                'Common image, video, and social media presets',
                'CSS aspect-ratio and padding fallback output',
                'Copy dimensions and ratio values instantly',
            ]}
            tool={<AspectRatioCalculator />}
        >
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How the ratio works</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    The ratio is width and height divided by their largest common divisor, so 1920 x
                                    1080 becomes 16:9.
                                </li>
                                <li>
                                    New height is the new width divided by the ratio, and new width is the new height
                                    multiplied by it.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
