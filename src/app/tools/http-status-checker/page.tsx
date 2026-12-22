import { Metadata } from 'next';
import { HttpStatusCheckerTool } from '@/features/http-status-checker/components/http-status-checker-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'HTTP Status Code Checker',
    description:
        'Check a public URL’s HTTP status, redirect chain and headers with Xenkio’s own checker, or directly from your browser for CORS-enabled sites.',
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
};

export default function HttpStatusCheckerPage() {
    return (
        <ToolPage
            slug="http-status-checker"
            name="HTTP Status Code Checker"
            category="DeveloperApplication"
            features={[
                'Check HTTP status codes of public URLs',
                'View response Content-Type',
                'Measure response time',
                'Follow redirect chains hop by hop, with status and timing',
                'Supports HTTP and HTTPS',
            ]}
            tool={<HttpStatusCheckerTool />}
        >
            {/* SEO Content */}
            <GuideSection title="Common status codes">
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
            </GuideSection>
            <GuideSection title="Why results can differ">
                <p>
                    The Xenkio checker requests the site from a Cloudflare server without your cookies, so the response
                    can differ from what your browser receives.
                </p>
            </GuideSection>
        </ToolPage>
    );
}
