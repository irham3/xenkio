import { Metadata } from 'next';
import { MyIpAddress } from '@/features/my-ip-address/components/my-ip-address';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'My IP Address — What Is My IP?',
    description:
        'Find your public IPv4 and IPv6 address, approximate location, ISP and timezone using third-party IP lookup services. Free, no sign-up.',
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
};

export default function MyIpAddressPage() {
    return (
        <ToolPage
            slug="my-ip-address"
            name="My IP Address"
            category="UtilitiesApplication"
            description="Find your public IP address, approximate location (city, region, country), ISP and timezone through third-party IP lookup services."
            features={[
                'Public IPv4 and IPv6 address detection',
                'Geolocation (city, region, country)',
                'ISP and ASN lookup',
                'Hostname, when the lookup service provides one',
                'Timezone detection',
                'One-click copy',
            ]}
            tool={<MyIpAddress />}
        >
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
        </ToolPage>
    );
}
