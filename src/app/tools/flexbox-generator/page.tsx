import { Metadata } from 'next';
import { FlexboxGenerator } from '@/features/flexbox-generator/components/flexbox-generator';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
                    <div className="max-w-2xl space-y-3">
                        <h2 className="text-xl font-semibold text-ink">Flexbox axes</h2>
                        <dl className="space-y-2 text-sm leading-relaxed text-gray-600">
                            {[
                                ['flex-direction', 'sets the main axis; reverse values flip the item order.'],
                                ['justify-content', 'distributes items along the main axis.'],
                                ['align-items', 'aligns items on the cross axis.'],
                                ['align-content', 'spaces wrapped lines, so it has no effect with nowrap.'],
                            ].map(([term, desc]) => (
                                <div key={term}>
                                    <dt className="inline font-semibold text-ink">{term}</dt>{' '}
                                    <dd className="inline">{desc}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
