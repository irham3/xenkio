import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/shared/json-ld';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ImageConverterClient } from '@/app/tools/image-converter/client';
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
        <div>
            <FormatJsonLd page={page} />
            <header className="border-b border-gray-200 bg-surface">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                    <h1 className="text-balance text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        {page.heading}
                    </h1>
                    <p className="mt-2 max-w-2xl text-pretty text-gray-700">
                        Free, and your files stay on your device.
                    </p>
                </div>
            </header>
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <ImageConverterClient initialFormat={page.format} />
            </section>
            <section className="border-t border-gray-200">
                <div className="mx-auto flex w-full max-w-[74rem] flex-col gap-4 px-4 py-12 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">
                        Converting {page.from} to {page.to}
                    </h2>
                    {page.intro.map((paragraph) => (
                        <p key={paragraph} className="max-w-[65ch] text-sm leading-relaxed text-gray-600">
                            {paragraph}
                        </p>
                    ))}
                    <p className="text-sm text-gray-600">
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
                </div>
            </section>
            <ToolGuide
                title={`Questions about ${page.from} to ${page.to}`}
                summary={page.description}
                questions={page.faqs}
            />
        </div>
    );
}
