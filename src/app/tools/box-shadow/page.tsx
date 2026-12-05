import { Metadata } from 'next';
import { BoxShadowGenerator } from '@/features/box-shadow/components/box-shadow-generator';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-gray-200 px-4 py-12 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Shadow values</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    <strong className="font-semibold text-ink">Offsets</strong> move the shadow right
                                    and down when positive, left and up when negative.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Spread</strong> grows the shadow when
                                    positive and shrinks it when negative.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
