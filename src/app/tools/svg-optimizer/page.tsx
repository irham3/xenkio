import { Metadata } from 'next';
import { SvgOptimizer } from '@/features/svg-optimizer/components/svg-optimizer';
import { GuideSection } from '@/components/tools/tool-guide';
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
            <GuideSection title="Check the result">
                <p>Optimization runs on SVGO, and each plugin can be switched on or off.</p>
                <p>Compare the before and after preview, because some plugins can change how a file renders.</p>
                <p>Removing IDs or the viewBox can break CSS, scripts or scaling that depend on them.</p>
            </GuideSection>
        </ToolPage>
    );
}
