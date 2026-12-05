import { Metadata } from 'next';
import { CssTriangleTool } from '@/features/css-triangle/components/css-triangle-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CSS Triangle Generator',
    description:
        'Create CSS triangles and arrows without images. Choose direction, size, and color with live preview and instant CSS code export.',
    keywords: [
        'css triangle',
        'css triangle generator',
        'css arrow',
        'border triangle',
        'css shapes',
        'triangle maker',
        'css border trick',
    ],
};

export default function CssTrianglePage() {
    return (
        <ToolPage
            slug="css-triangle"
            name="CSS Triangle Generator"
            category="UtilitiesApplication"
            description="Create CSS triangles and arrows without images. Choose direction, size, and color with live preview."
            features={[
                '8 triangle directions',
                'Custom width and height',
                'Color picker with presets',
                'Live preview',
                'CSS code export',
            ]}
            tool={<CssTriangleTool />}
        />
    );
}
