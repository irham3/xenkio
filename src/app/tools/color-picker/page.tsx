import { Metadata } from 'next';
import { ColorPicker } from '@/features/color-picker/components/color-picker';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Color Picker | HEX, RGB, HSL Converter Online Tool',
    description:
        'Pick colors and convert between HEX, RGB, and HSL formats instantly. Free online color picker with preset colors, recent history, and easy copy functionality.',
    keywords: [
        'color picker',
        'hex converter',
        'rgb converter',
        'hsl converter',
        'color tool',
        'color palette',
        'web colors',
    ],
};

export default function ColorPickerPage() {
    return (
        <ToolPage
            slug="color-picker"
            name="Color Picker"
            category="UtilitiesApplication"
            description="Pick colors and convert between HEX, RGB, and HSL formats instantly."
            features={[
                'Pick colors from the screen or an image',
                'Convert formats',
                'HEX, RGB, HSL, OKLCH, HSV and CMYK',
                'History log',
            ]}
            tool={<ColorPicker />}
        />
    );
}
