import { Metadata } from 'next';
import MyIpAddressClient from './client';

export const metadata: Metadata = {
    title: 'My IP Address — What Is My IP?',
    description: 'Find your public IPv4 and IPv6 address, approximate location, ISP and timezone using third-party IP lookup services. Free, no sign-up.',
    keywords: [
        'what is my ip',
        'my ip address',
        'public ip address',
        'ip lookup',
        'ip geolocation',
        'find my ip',
        'ip address checker',
        'my ip location',
        'ip address tool',
        'isp lookup',
    ],
    openGraph: {
        title: 'My IP Address — What Is My IP? | Xenkio',
        description: 'Find your public IP address, approximate location, ISP, and timezone. Free, no sign-up.',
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
        title: 'My IP Address — What Is My IP?',
        description: 'Instantly find your public IP address, ISP, geolocation, and timezone online.',
        images: ['/og-image.jpg'],
    },
};

export default function MyIpAddressPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'My IP Address',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Find your public IP address, approximate location (city, region, country), ISP and timezone through third-party IP lookup services.',
        featureList: [
            'Public IPv4 and IPv6 address detection',
            'Geolocation (city, region, country)',
            'ISP and ASN lookup',
            'Hostname, when the lookup service provides one',
            'Timezone detection',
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
                <MyIpAddressClient />
            </section>

            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">Public and private addresses</h2>
                        <p className="max-w-2xl text-sm leading-relaxed text-gray-600">
                            Websites see your public IP, assigned by your internet provider. Addresses such as{' '}
                            <code>192.168.1.1</code> are private and only work inside your local network. Behind a VPN
                            or proxy, lookups show that service&apos;s address instead of your own.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
