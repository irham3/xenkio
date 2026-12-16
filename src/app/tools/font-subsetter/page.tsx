import { Metadata } from 'next';
import { FontSubsetter } from '@/features/font-subsetter/components/font-subsetter';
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
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">Good to know</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>Copyright, trademark and licence text inside the font is always kept.</li>
                        <li>TrueType outlines stay TrueType and CFF outlines stay CFF; they are not redrawn.</li>
                        <li>WOFF2 files and font collections (.ttc) cannot be opened.</li>
                        <li>The extra metadata block of a WOFF file is not carried over.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
