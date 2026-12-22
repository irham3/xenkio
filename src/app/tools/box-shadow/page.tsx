import { Metadata } from 'next';
import { BoxShadowGenerator } from '@/features/box-shadow/components/box-shadow-generator';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Box Shadow Generator',
    description:
        'Create beautiful CSS box shadows with a visual editor. Multiple layers, inset shadows, color and opacity controls, presets, and instant CSS code export.',
    keywords: [
        'box shadow generator',
        'css box shadow',
        'shadow generator',
        'css shadow',
        'box shadow maker',
        'css tool',
        'shadow editor',
    ],
};

export default function BoxShadowPage() {
    return (
        <ToolPage
            slug="box-shadow"
            name="Box Shadow Generator"
            category="UtilitiesApplication"
            description="Create beautiful CSS box shadows with a visual editor. Multiple layers, inset shadows, color and opacity controls, and presets."
            features={[
                'Multiple shadow layers',
                'Inset shadow support',
                'Color and opacity controls',
                'Shadow presets',
                'Live preview',
                'CSS code export',
            ]}
            tool={<BoxShadowGenerator />}
        >
            <GuideSection title="Shadow values">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Offsets</strong> move the shadow right and down when
                        positive, left and up when negative.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Spread</strong> grows the shadow when positive and
                        shrinks it when negative.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
