import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/shared/json-ld';
import { RelatedTools } from '@/components/tools/related-tools';
import { ToolFrame } from '@/components/tools/tool-frame';
import { GuideSection, ToolGuide } from '@/components/tools/tool-guide';
import { ToolSurface } from '@/components/tools/tool-surface';
import { ImageConverterClient } from '@/app/tools/image-converter/client';
import { getTool } from '@/data/tools';
import { getFormatPage, type FormatPageData } from '../format-pages';
import { FormatLinks } from './format-links';

export function formatPageMetadata(slug: string): Metadata {
    const { title, description } = getFormatPage(slug);
    return { title, description };
}

function FormatJsonLd({ page }: { page: FormatPageData }) {
    const software = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: `${page.from} to ${page.to} converter`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: page.description,
    };
    // The FAQPage data comes from ToolGuide below, which renders the same questions.
    return <JsonLd data={software} />;
}

/** Entry page for one format pair: the Image Converter with its output preset, plus text about that pair. */
export function FormatPage({ slug }: { slug: string }) {
    const page = getFormatPage(slug);

    return (
        <ToolFrame
            slug="image-converter"
            categoryId={getTool('image-converter').categoryId}
            title={page.heading}
            description="Free, and your files stay on your device"
            path={`/tools/${slug}`}
        >
            <div className="pb-16">
                <FormatJsonLd page={page} />
                <ToolSurface>
                    <ImageConverterClient initialFormat={page.format} pair={{ from: page.from, to: page.to }} />
                </ToolSurface>
                <GuideSection title={`Converting ${page.from} to ${page.to}`}>
                    {page.intro.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                    <p>
                        Need another format?{' '}
                        <Link
                            href="/tools/image-converter"
                            className="font-medium text-ink underline underline-offset-4"
                        >
                            Open the full Image Converter
                        </Link>
                        , or pick a pair:
                    </p>
                    <FormatLinks current={slug} />
                </GuideSection>
                <ToolGuide
                    title={`Questions about ${page.from} to ${page.to}`}
                    summary={page.description}
                    questions={page.faqs}
                />
                <RelatedTools slug="image-converter" />
            </div>
        </ToolFrame>
    );
}
