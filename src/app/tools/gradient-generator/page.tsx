import { Metadata } from 'next';
import { GradientGeneratorTool } from '@/features/gradient-generator/components/gradient-generator-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CSS Gradient Generator',
    description:
        'Create beautiful CSS gradients with a visual editor. Linear, radial, and conic gradients with color stops, presets, and instant CSS code export.',
    keywords: [
        'gradient generator',
        'css gradient',
        'linear gradient',
        'radial gradient',
        'conic gradient',
        'gradient maker',
        'css background',
    ],
};

export default function GradientGeneratorPage() {
    return (
        <ToolPage
            slug="gradient-generator"
            name="CSS Gradient Generator"
            category="UtilitiesApplication"
            description="Create beautiful CSS gradients with a visual editor. Linear, radial, and conic gradients with color stops and presets."
            features={[
                'Linear gradients',
                'Radial gradients',
                'Conic gradients',
                'Draggable color stops editor',
                'Preset gradients',
                'CSS code export',
            ]}
            tool={<GradientGeneratorTool />}
        >
            {/* SEO Content */}
            <GuideSection title="CSS gradient types">
                <dl className="space-y-2">
                    {[
                        ['Linear', 'changes color along a straight line at the chosen angle.'],
                        ['Radial', 'spreads color outward from a center point as a circle or ellipse.'],
                        ['Conic', 'sweeps color around a center point, which suits color wheels and pie shapes.'],
                    ].map(([term, desc]) => (
                        <div key={term}>
                            <dt className="inline font-semibold text-ink">{term}</dt> <dd className="inline">{desc}</dd>
                        </div>
                    ))}
                </dl>
            </GuideSection>
        </ToolPage>
    );
}
