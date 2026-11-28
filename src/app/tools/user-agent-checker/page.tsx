import { Metadata } from 'next';
import UserAgentCheckerClient from './client';

export const metadata: Metadata = {
    title: 'User Agent Checker: What Is My User Agent?',
    description: 'Instantly detect and parse your browser user agent string. Find browser name, version, OS, device type, rendering engine, and CPU architecture. Free online tool.',
    keywords: [
        'user agent checker',
        'what is my user agent',
        'browser user agent',
        'user agent parser',
        'detect browser',
        'browser detection',
        'user agent string',
        'browser version checker',
        'os detection',
        'device type checker',
    ],
    openGraph: {
        title: 'User Agent Checker: What Is My User Agent?',
        description: 'Instantly detect and parse your browser user agent. Free, private, no sign-up.',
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
    twitter: {
        card: 'summary_large_image',
        title: 'User Agent Checker: What Is My User Agent?',
        description: 'Detect browser, OS, device type, and engine from any user agent string.',
        images: ['/og-image.jpg'],
    },
};

export default function UserAgentCheckerPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'User Agent Checker',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Detect and parse browser user agent strings. Identify browser name, version, operating system, device type, rendering engine, and CPU architecture.',
        featureList: [
            'Auto-detect current browser user agent',
            'Browser name and version detection',
            'Operating system identification',
            'Device type (Desktop, Mobile, Tablet, Bot)',
            'Rendering engine detection',
            'CPU architecture detection',
            'Custom UA string parser',
            'One-click copy',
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
                <UserAgentCheckerClient />
            </section>

            {/* SEO Content */}
            <section>
              <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">What a user agent is</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>It is a text string your browser sends with each request, naming the browser, system and rendering engine.</li>
                      <li>Many tokens, such as Mozilla and AppleWebKit, are there only for compatibility.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Do not trust it fully</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Anyone can change or fake the string, so never use it for security decisions.</li>
                      <li>Some browsers freeze or shorten version and device details.</li>
                      <li>Prefer feature detection when you need to know what a browser supports.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
