import { Metadata } from 'next';
import { BorderRadiusGeneratorTool } from '@/features/border-radius-generator/components/border-radius-generator-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CSS Border Radius Generator',
    description:
        'Generate custom CSS border-radius values with a visual editor. Control individual corners, choose units, use presets, and copy CSS code instantly.',
    keywords: [
        'border radius generator',
        'css border radius',
        'rounded corners',
        'border radius tool',
        'css generator',
        'border radius preview',
    ],
};

export default function BorderRadiusPage() {
    return (
        <ToolPage
            slug="border-radius"
            name="CSS Border Radius Generator"
            category="UtilitiesApplication"
            description="Generate custom CSS border-radius values with a visual editor. Control individual corners, use preset shapes, and copy CSS code instantly."
            features={[
                'Individual corner control',
                'Elliptical corners with separate horizontal and vertical radii',
                'Linked/unlinked mode',
                'Multiple unit support (px, %, rem, em)',
                'Preset shapes',
                'Live preview',
                'CSS code export',
            ]}
            tool={<BorderRadiusGeneratorTool />}
        >
            <GuideSection title="Radius syntax">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Elliptical corners</strong> use the slash syntax, for
                        example 30% 70% / 40% 60%.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">Percentages</strong> scale with the element size, rem
                        and em scale with font size, and px stays fixed.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
