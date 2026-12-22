import { Metadata } from 'next';
import JsonFormatterClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'JSON Formatter & Validator',
    description:
        'Format, beautify, and validate JSON data instantly. Free online tool with syntax validation, custom indentation, and key sorting. 100% client-side.',
    keywords: [
        'json formatter',
        'json beautifier',
        'json validator',
        'format json online',
        'beautify json',
        'json minifier',
        'json prettifier',
        'validate json',
    ],
};

export default function JsonFormatterPage() {
    return (
        <ToolPage
            slug="json-formatter"
            name="JSON Formatter"
            category="DeveloperApplication"
            description="Format, beautify, and validate JSON data instantly. Free online tool with customizable indentation."
            features={['Beautify JSON', 'Minify JSON', 'Validate JSON', 'Sort JSON keys', 'Custom indentation']}
            tool={<JsonFormatterClient />}
        >
            {/* Educational Content */}
            <GuideSection title="Parsing rules and limits">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Syntax errors are reported with line and column as you type.</li>
                    <li>Big integers and long decimals are kept digit for digit.</li>
                    <li>Sorting compares character codes, so uppercase keys come before lowercase ones.</li>
                    <li>Syntax highlighting is turned off above 50,000 characters.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
