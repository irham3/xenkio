import { Metadata } from 'next';
import { YamlValidatorTool } from '@/features/yaml-validator/components/yaml-validator-tool';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Formatting changes</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>Formatting does not keep comments, and merge keys are expanded.</li>
                                <li>Anchors and aliases stay in formatted YAML, and dates stay as written.</li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Converting to JSON</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>A file with several documents becomes a JSON array.</li>
                                <li>
                                    Values JSON cannot hold, such as infinity, NaN or circular aliases, are reported as
                                    errors.
                                </li>
                                <li>Integers beyond 9007199254740991 lose precision unless quoted.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
