import { Metadata } from 'next';
import UrlEncoder from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'URL Encoder / Decoder | Free Online Tool',
    description:
        'Easily encode or decode URLs. Convert text to URL-safe format or decode encoded strings securely in your browser.',
    keywords: ['url encoder', 'url decoder', 'percent encoding', 'url escape', 'decode uri', 'web tools'],
};

export default function UrlEncoderPage() {
    return (
        <ToolPage
            slug="url-encoder"
            name="URL Encoder / Decoder"
            category="DeveloperApplication"
            description="Free online tool to encode and decode URLs (Percent-encoding). Converts special characters to URL-safe strings."
            features={[
                'URL Encoding (Percent-encoding)',
                'URL Decoding',
                'Secure client-side processing',
                'One-click conversion',
            ]}
            tool={<UrlEncoder />}
        >
            {/* SEO Content */}
            <GuideSection title="How percent-encoding works">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Reserved and non-ASCII characters become % followed by two hex digits per UTF-8 byte (RFC 3986).
                    </li>
                    <li>A space becomes %20, while HTML form data writes it as +.</li>
                </ul>
            </GuideSection>
            <GuideSection title="What stays unencoded">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Letters, digits and <code>- _ . ! ~ * &apos; ( )</code> are left as they are.
                    </li>
                    <li>
                        To keep <code>&amp;</code> or <code>=</code> inside one parameter value from breaking a query
                        string, encode that value with full URL mode off.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
