import { Metadata } from 'next';
import { FlexboxGenerator } from '@/features/flexbox-generator/components/flexbox-generator';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CSS Flexbox Generator',
    description:
        'Create CSS flexbox layouts visually with a live preview. Configure flex direction, wrapping, alignment, gap, and item properties. Copy CSS code instantly.',
    keywords: [
        'flexbox generator',
        'css flexbox',
        'flexbox layout',
        'css layout tool',
        'flexbox builder',
        'css tool',
        'flex container',
    ],
};

export default function FlexboxGeneratorPage() {
    return (
        <ToolPage
            slug="flexbox-generator"
            name="CSS Flexbox Generator"
            category="UtilitiesApplication"
            description="Create CSS flexbox layouts visually with a live preview editor. Configure container and item properties with instant CSS code export."
            features={[
                'Flex direction control',
                'Flex wrap options',
                'Justify content alignment',
                'Align items control',
                'Gap spacing',
                'Individual item properties',
                'Layout presets',
                'Live preview',
                'CSS code export',
            ]}
            tool={<FlexboxGenerator />}
        >
            {/* SEO Content */}
            <GuideSection title="Flexbox axes">
                <dl className="space-y-2">
                    {[
                        ['flex-direction', 'sets the main axis; reverse values flip the item order.'],
                        ['justify-content', 'distributes items along the main axis.'],
                        ['align-items', 'aligns items on the cross axis.'],
                        ['align-content', 'spaces wrapped lines, so it has no effect with nowrap.'],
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
