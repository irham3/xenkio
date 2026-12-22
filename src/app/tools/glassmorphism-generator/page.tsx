import { Metadata } from 'next';
import { GlassmorphismGenerator } from '@/features/glassmorphism-generator/components/glassmorphism-generator';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Glassmorphism Generator',
    description:
        'Create beautiful glassmorphism effects with live preview. Adjust blur, opacity, saturation, border, and export CSS code instantly.',
    keywords: [
        'glassmorphism generator',
        'glass ui',
        'css glassmorphism',
        'frosted glass css',
        'backdrop filter',
        'glass effect generator',
        'css tool',
    ],
};

export default function GlassmorphismGeneratorPage() {
    return (
        <ToolPage
            slug="glassmorphism-generator"
            name="Glassmorphism Generator"
            category="UtilitiesApplication"
            description="Create beautiful glassmorphism effects with live preview. Adjust blur, opacity, saturation, and border radius with instant CSS code export."
            features={[
                'Adjustable blur and opacity',
                'Backdrop filter saturation control',
                'Border opacity and radius controls',
                'Multiple background presets',
                'Glass effect presets',
                'Live preview',
                'CSS code export',
            ]}
            tool={<GlassmorphismGenerator />}
        >
            {/* SEO Content */}
            <GuideSection title="Using the CSS">
                <ul className="list-disc space-y-2 pl-5">
                    <li>The effect only shows when something sits behind the element, such as an image or gradient.</li>
                    <li>Check text contrast over the busiest part of the background and raise opacity if needed.</li>
                    <li>The output includes -webkit-backdrop-filter for Safari versions that need the prefix.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
