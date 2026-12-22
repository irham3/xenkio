import { Metadata } from 'next';
import { FontSubsetter } from '@/features/font-subsetter/components/font-subsetter';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Font Subsetter and Converter | TTF, OTF to WOFF2',
    description:
        'Make web fonts smaller in your browser: keep only the characters you need and save TTF, OTF or WOFF fonts as WOFF2. The file stays on your device.',
    keywords: ['font subsetter', 'ttf to woff2', 'otf to woff2', 'woff converter', 'subset web font'],
    alternates: { canonical: '/tools/font-subsetter' },
};

export default function FontSubsetterPage() {
    return (
        <ToolPage
            slug="font-subsetter"
            name="Font Subsetter and Converter"
            category="DesignApplication"
            description="Keep only the characters you need and save fonts as WOFF2, WOFF or TTF."
            features={[
                'Latin, Latin Extended or your own characters',
                'WOFF2, WOFF and TTF or OTF output',
                'Glyph preview and size comparison',
                'Shows the font’s licence and embedding rights',
            ]}
            tool={<FontSubsetter />}
        >
            <GuideSection title="Good to know">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Copyright, trademark and licence text inside the font is always kept.</li>
                    <li>TrueType outlines stay TrueType and CFF outlines stay CFF; they are not redrawn.</li>
                    <li>WOFF2 files and font collections (.ttc) cannot be opened.</li>
                    <li>The extra metadata block of a WOFF file is not carried over.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
