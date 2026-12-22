import { Metadata } from 'next';
import { KeyframeAnimationGenerator } from '@/features/keyframe-animation-generator/components/keyframe-animation-generator';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CSS Keyframe Animation Generator',
    description:
        'Create CSS keyframe animations visually. Define keyframes, set easing, duration, delay, and direction — then copy the @keyframes CSS code instantly.',
    keywords: [
        'css keyframe animation generator',
        'css animation maker',
        'keyframe generator',
        '@keyframes generator',
        'css animation tool',
        'animation css generator',
        'web animation tool',
        'css transition generator',
        'css animation editor',
        'keyframe animation builder',
    ],
};

export default function KeyframeAnimationGeneratorPage() {
    return (
        <ToolPage
            slug="keyframe-animation-generator"
            name="CSS Keyframe Animation Generator"
            category="UtilitiesApplication"
            description="Create CSS keyframe animations visually with live preview. Define keyframes, set animation properties, and export ready-to-use @keyframes CSS code."
            features={[
                'Visual keyframe editor',
                'Live animation preview',
                '8 preset animations',
                'Easing function selector',
                'Duration and delay controls',
                'Direction and fill mode settings',
                'Instant CSS code export',
            ]}
            tool={<KeyframeAnimationGenerator />}
        >
            {/* SEO Content */}
            <GuideSection title="Writing smooth keyframes">
                <p>
                    <code>from</code> equals 0% and <code>to</code> equals 100%. Animate <code>transform</code> and{' '}
                    <code>opacity</code> where you can, because animating layout properties costs more to render.
                </p>
            </GuideSection>
            <GuideSection title="Using the output">
                <p>
                    The CSS contains an <code>@keyframes</code> rule and an <code>.animated-element</code> class. Add
                    that class to your element, or copy its <code>animation</code> line into your own selector.
                </p>
            </GuideSection>
        </ToolPage>
    );
}
