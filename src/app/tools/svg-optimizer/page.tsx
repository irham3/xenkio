import { Metadata } from 'next';
import { SvgOptimizer } from '@/features/svg-optimizer/components/svg-optimizer';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'SVG Optimizer | Free Online SVGO Tool',
    description:
        'Optimize SVG files in your browser with SVGO. Remove comments, metadata and redundant data to cut file size, with no upload.',
    keywords: [
        'svg optimizer',
        'svgo online',
        'compress svg',
        'optimize svg',
        'svg minifier',
        'reduce svg size',
        'svg compressor',
        'free svg optimizer',
    ],
};

export default function SvgOptimizerPage() {
    return (
        <ToolPage
            slug="svg-optimizer"
            name="SVG Optimizer"
            category="UtilitiesApplication"
            description="Optimize and compress SVG files using SVGO. Remove metadata, comments, and redundant data."
            features={[
                'SVGO-powered optimization',
                'Multipass optimization',
                'Configurable plugins',
                'Before/after preview',
                'Client-side only',
            ]}
            tool={<SvgOptimizer />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8 py-12">
                    <div className="space-y-3 border-t border-gray-200 pt-12 text-sm leading-relaxed text-gray-600 [&>*]:max-w-2xl">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Check the result</h2>
                        <p>Optimization runs on SVGO, and each plugin can be switched on or off.</p>
                        <p>Compare the before and after preview, because some plugins can change how a file renders.</p>
                        <p>Removing IDs or the viewBox can break CSS, scripts or scaling that depend on them.</p>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
