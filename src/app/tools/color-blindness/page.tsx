import { Metadata } from 'next';
import ColorBlindnessClient from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Color Blindness Simulator',
    description:
        'Simulate how your designs look to people with color blindness. Test for protanopia, deuteranopia, tritanopia and more. Free accessibility testing tool.',
    keywords: [
        'color blindness simulator',
        'color vision deficiency',
        'protanopia',
        'deuteranopia',
        'tritanopia',
        'accessibility testing',
        'a11y',
    ],
};

export default function ColorBlindnessPage() {
    return (
        <ToolPage
            slug="color-blindness"
            name="Color Blindness Simulator"
            category="UtilitiesApplication"
            description="Simulate how your designs look to people with different types of color blindness."
            features={[
                'Simulate 8 types of color blindness',
                'Upload JPG, PNG, WebP images',
                'Side-by-side comparison',
                'Download simulated images',
            ]}
            tool={<ColorBlindnessClient />}
        />
    );
}
