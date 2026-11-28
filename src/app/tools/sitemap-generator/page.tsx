import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import SitemapGeneratorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'sitemap-generator';

export const metadata: Metadata = {
    title: 'Sitemap Generator - Create XML Sitemap Instantly',
    description: 'Generate valid XML sitemaps for search engines in seconds. Add URLs, set priority and change frequency, then copy or download sitemap.xml locally.',
    keywords: [
        'sitemap generator',
        'xml sitemap generator',
        'create sitemap.xml',
        'seo sitemap tool',
        'website sitemap builder',
        'google sitemap generator',
        'sitemap.xml creator',
    ],
};

export default function SitemapGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Sitemap Generator',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'XML sitemap generation',
            'Bulk URL path import',
            'URL encoding, duplicate removal and sitemap limit checks',
            'Priority and change frequency controls',
            'Optional last modified dates',
            'Quick presets for common site structures',
            'Instant copy and download as sitemap.xml',
            'Real-time preview',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <SitemapGeneratorClient />
            </div>
            <ToolGuide
                title={'What does the Sitemap Generator do?'}
                summary={'Sitemap Generator turns a base URL and a list of paths into an XML sitemap that follows the sitemaps.org 0.9 format, with optional last modified dates, change frequency and priority. It does not crawl your site; you supply the URLs, and the file is built in your browser.'}
                steps={[
                    'Enter your Base URL under Website settings.',
                    'Paste paths into Bulk path import and press Import, or add them one at a time with Add URL.',
                    'Set Last modified, Change freq and Priority where useful.',
                    'Press Download sitemap.xml and upload it to your site.',
                ]}
                questions={[
                    {
                        question: 'How many URLs can one sitemap contain?',
                        answer: 'The sitemap protocol allows 50,000 URLs and 50 MB uncompressed per file. The generator warns when you pass either limit but does not split the output, so divide a large list into several sitemaps and reference them from a sitemap index.',
                    },
                    {
                        question: 'Does Google use priority and change frequency?',
                        answer: 'Google says it ignores the priority and changefreq values, and uses lastmod when it is consistently accurate. The generator writes weekly and 0.8 for new entries by default. Set a Last modified date only when you know when the page really changed.',
                    },
                    {
                        question: 'What happens to duplicate or invalid entries?',
                        answer: 'Duplicate URLs and entries that do not form a valid http or https address are left out, with a warning showing how many. Special characters are percent-encoded and XML-escaped, fragments after # are removed, and relative paths require a base URL.',
                    },
                ]}
            />
        </>
    );
}
