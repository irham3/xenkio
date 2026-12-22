import { Metadata } from 'next';
import { HtmlEntityEncoder } from '@/features/html-entity-encoder/components/html-entity-encoder';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'HTML Entity Encoder & Decoder | Free Online Tool',
    description:
        'Encode and decode HTML entities instantly. Convert special characters to HTML entities and back. Free online tool with no signup required.',
    keywords: [
        'html entity encoder',
        'html entity decoder',
        'encode html',
        'decode html entities',
        'html special characters',
        'html entities converter',
        'html escape tool',
    ],
};

export default function HtmlEntityEncoderPage() {
    return (
        <ToolPage
            slug="html-entity-encoder"
            name="HTML Entity Encoder"
            category="UtilitiesApplication"
            description="Encode and decode HTML entities instantly. Free online tool that converts special characters to HTML entities."
            features={[
                'Encode HTML entities',
                'Decode HTML entities',
                'Handle named entities',
                'Handle numeric entities',
            ]}
            tool={<HtmlEntityEncoder />}
        >
            {/* SEO Content */}
            <GuideSection title="What encoding protects">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Encoding &lt;, &gt;, &amp; and quotes stops text from being read as markup.</li>
                    <li>It covers HTML text and quoted attribute values only.</li>
                    <li>Text placed in scripts, styles or URLs needs different escaping to prevent XSS.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
