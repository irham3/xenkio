import Link from 'next/link';
import type { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ImageConverterClient } from '@/app/tools/image-converter/client';
import { FORMAT_PAGES, getFormatPage, type FormatPageData } from '../format-pages';

const SIBLING_COUNT = 2;

/** `<` is escaped so a value containing "</script>" cannot end the tag early. */
const serialize = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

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
    const faq = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: page.faqs.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
    };
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(software) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(faq) }} />
        </>
    );
}

/** Entry page for one format pair: the Image Converter with its output preset, plus text about that pair. */
export function FormatPage({ slug }: { slug: string }) {
    const page = getFormatPage(slug);
    const siblings = FORMAT_PAGES.filter((entry) => entry.slug !== slug).slice(0, SIBLING_COUNT);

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
                        {siblings.map((entry) => (
                            <span key={entry.slug}>
                                {' '}
                                or{' '}
                                <Link
                                    href={`/tools/${entry.slug}`}
                                    className="font-medium text-ink underline underline-offset-4"
                                >
                                    {entry.from} to {entry.to}
                                </Link>
                            </span>
                        ))}
                        .
                    </p>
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
