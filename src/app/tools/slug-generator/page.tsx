import { Metadata } from 'next';
import { SlugGeneratorTool } from '@/features/slug-generator/components/slug-generator-tool';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Slug Generator | Create URL-Friendly Slugs Online',
    description:
        'Generate clean, URL-friendly slugs from any text. Supports custom separators, max length, and multiple formats. Free online slug generator tool.',
    keywords: [
        'slug generator',
        'url slug',
        'url friendly',
        'seo slug',
        'permalink generator',
        'slug converter',
        'text to slug',
    ],
};

export default function SlugGeneratorPage() {
    return (
        <ToolPage
            slug="slug-generator"
            name="Slug Generator"
            category="UtilitiesApplication"
            description="Generate clean, URL-friendly slugs from any text."
            features={[
                'Hyphen separator',
                'Underscore separator',
                'Dot separator',
                'Lowercase conversion',
                'Max length control',
                'Accent removal',
            ]}
            tool={<SlugGeneratorTool />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 text-sm leading-relaxed text-gray-600 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Characters</h2>
                            <p>Latin accents and letters such as ß, ø and ł are converted to ASCII.</p>
                            <p>
                                Letters from other scripts, such as Cyrillic, Arabic or Chinese, are kept as they are.
                            </p>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Separators</h2>
                            <ul className="space-y-2">
                                <li>
                                    <strong className="font-semibold text-ink">Hyphens (-)</strong> are the usual choice
                                    and the one recommended for SEO.
                                </li>
                                <li>
                                    <strong className="font-semibold text-ink">Underscores (_)</strong> suit file names
                                    and some APIs, but Google treats them differently.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
