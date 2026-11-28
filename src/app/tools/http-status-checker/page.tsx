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
                    <div className="grid md:grid-cols-2 gap-12">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold text-ink">
                                What is an HTTP status code checker?
                            </h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    An{' '}
                                    <strong className="text-ink">
                                        HTTP status code checker
                                    </strong>{' '}
                                    sends a request to a URL and reports the HTTP response code
                                    returned by the server - for example <code>200 OK</code>,{' '}
                                    <code>301 Moved Permanently</code>, or{' '}
                                    <code>404 Not Found</code>.
                                </p>
                                <p>
                                    It also reveals the{' '}
                                    <strong className="text-ink">Content-Type</strong>,{' '}
                                    <strong className="text-ink">response time</strong>, and
                                    the <strong className="text-ink">final URL</strong> after
                                    any redirects.
                                </p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold text-ink">
                                Why check HTTP status codes?
                            </h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="text-ink">For developers</strong>,
                                    verifying status codes is essential for debugging APIs, checking
                                    if pages are accessible, and confirming that redirects work
                                    correctly.
                                </p>
                                <p>
                                    For <strong className="text-ink">SEO</strong>, monitoring
                                    status codes helps ensure search engines can index your pages
                                    and that broken links (404s) or misconfigured redirects are
                                    quickly identified and fixed.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-12 pt-8 border-t border-gray-200">
                        <h2 className="text-xl font-semibold text-ink mb-6">
                            Common HTTP status codes
                        </h2>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[
                                {
                                    code: '200 OK',
                                    desc: 'The request succeeded. The resource was found and returned.',
                                    color: 'text-success-700',
                                    bg: 'bg-success-50',
                                    border: 'border-success-100',
                                },
                                {
                                    code: '301 Moved Permanently',
                                    desc: 'The URL has been permanently moved to a new location.',
                                    color: 'text-amber-700',
                                    bg: 'bg-amber-50',
                                    border: 'border-amber-200',
                                },
                                {
                                    code: '302 Found',
                                    desc: 'Temporary redirect - the resource is at a different URI.',
                                    color: 'text-amber-700',
                                    bg: 'bg-amber-50',
                                    border: 'border-amber-200',
                                },
                                {
                                    code: '404 Not Found',
                                    desc: 'The server cannot find the requested resource.',
                                    color: 'text-red-700',
                                    bg: 'bg-red-50',
                                    border: 'border-red-200',
                                },
                                {
                                    code: '403 Forbidden',
                                    desc: 'The client does not have permission to access the resource.',
                                    color: 'text-red-700',
                                    bg: 'bg-red-50',
                                    border: 'border-red-200',
                                },
                                {
                                    code: '500 Internal Server Error',
                                    desc: 'The server encountered an unexpected error.',
                                    color: 'text-ink',
                                    bg: 'bg-washi-deep',
                                    border: 'border-gray-300',
                                },
                            ].map((item) => (
                                <div
                                    key={item.code}
                                    className={`p-4 rounded-xl border ${item.bg} ${item.border}`}
                                >
                                    <h3
                                        className={`font-semibold mb-1 font-mono text-sm ${item.color}`}
                                    >
                                        {item.code}
                                    </h3>
                                    <p className="text-sm text-gray-600">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
