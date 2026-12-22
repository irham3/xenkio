import { Metadata } from 'next';
import { YamlValidatorTool } from '@/features/yaml-validator/components/yaml-validator-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'YAML Validator and Formatter',
    description:
        'Validate, format, and convert YAML instantly. Detect syntax errors with line/column info, convert YAML to JSON or JSON to YAML. 100% client-side and free.',
    keywords: [
        'yaml validator',
        'yaml checker',
        'yaml formatter',
        'yaml linter',
        'yaml to json',
        'json to yaml',
        'validate yaml online',
        'yaml syntax checker',
        'yaml beautifier',
        'yaml parser',
    ],
};

export default function YamlValidatorPage() {
    return (
        <ToolPage
            slug="yaml-validator"
            name="YAML Validator"
            category="DeveloperApplication"
            description="Validate, format, and convert YAML data instantly. Detect syntax errors with precise line and column information."
            features={[
                'Real-time YAML validation',
                'Format & beautify YAML',
                'Convert YAML to JSON',
                'Convert JSON to YAML',
                'Precise error location (line & column)',
                'Multi-document YAML support',
            ]}
            tool={<YamlValidatorTool />}
        >
            {/* SEO Content */}
            <GuideSection title="Formatting changes">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Formatting does not keep comments, and merge keys are expanded.</li>
                    <li>Anchors and aliases stay in formatted YAML, and dates stay as written.</li>
                </ul>
            </GuideSection>
            <GuideSection title="Converting to JSON">
                <ul className="list-disc space-y-2 pl-5">
                    <li>A file with several documents becomes a JSON array.</li>
                    <li>Values JSON cannot hold, such as infinity, NaN or circular aliases, are reported as errors.</li>
                    <li>Integers beyond 9007199254740991 lose precision unless quoted.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
