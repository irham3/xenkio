import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import HttpStatusCheckerClient from './client';

const slug = 'http-status-checker';

export const metadata: Metadata = {
    title: 'HTTP Status Code Checker',
    description:
        'Check the HTTP status code, redirect chain and response headers of a public URL through a third-party checker, or directly from your browser for CORS-enabled sites.',
    keywords: [
        'http status code checker',
        'check url status',
        'http response checker',
        'url status checker',
        'website status checker',
        'check http headers',
        'url response code',
        'check redirect',
        '404 checker',
        'website health check',
    ],
    openGraph: {
        title: 'HTTP Status Code Checker | Xenkio Tools',
        description:
            'Check the HTTP status code, redirects and response headers of a public URL. Detect 200 OK, 301 redirects, 404 errors, and more.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Xenkio | Free Browser-Based Tools',
                type: 'image/jpeg',
            },
        ],
    },
};

export default function HttpStatusCheckerPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'HTTP Status Code Checker',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Check HTTP status codes of public URLs',
            'View response Content-Type',
            'Measure response time',
            'Show redirect chains through a third-party checker',
            'Supports HTTP and HTTPS',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <HttpStatusCheckerClient />
            </section>

            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
                    <div className="grid gap-8 text-sm leading-relaxed text-gray-600 md:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Common status codes</h2>
                            <dl className="space-y-1">
                                {[
                                    ['200 OK', 'the request succeeded'],
                                    ['301 Moved Permanently', 'permanent redirect'],
                                    ['302 Found', 'temporary redirect'],
                                    ['403 Forbidden', 'access is not allowed'],
                                    ['404 Not Found', 'nothing exists at this URL'],
                                    ['500 Internal Server Error', 'the server hit an unexpected error'],
                                ].map(([code, desc]) => (
                                    <div key={code}>
                                        <dt className="inline font-mono font-semibold text-ink">{code}</dt>{' '}
                                        <dd className="inline">{desc}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Why results can differ</h2>
                            <p>
                                The public checker requests the site from third-party servers, so the response can differ
                                from what your browser receives.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
