import { Metadata } from 'next';
import { SpeedTest } from '@/features/speed-test/components/speed-test';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Internet Speed Test — Check Download, Upload & Ping',
    description:
        'Measure download speed, upload speed, ping, and jitter from your browser against Cloudflare speed test servers. No sign-up required.',
    keywords: [
        'internet speed test',
        'speed test',
        'download speed test',
        'upload speed test',
        'ping test',
        'jitter test',
        'broadband speed test',
        'wifi speed test',
        'connection speed checker',
        'network speed test',
        'bandwidth test',
        'internet speed checker',
    ],
};

export default function SpeedTestPage() {
    return (
        <ToolPage
            slug="speed-test"
            name="Internet Speed Test"
            category="UtilitiesApplication"
            features={[
                'Real-time download speed measurement',
                'Real-time upload speed measurement',
                'Ping (latency) measurement',
                'Jitter measurement',
                'Speed quality ratings',
                'No installation or sign-up required',
            ]}
            tool={<SpeedTest />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
                    <div className="grid lg:grid-cols-2 gap-12 text-sm leading-relaxed text-gray-600">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Reading the results</h2>
                            <dl className="space-y-2">
                                {[
                                    { term: 'Ping', desc: 'Round-trip time to the test server.' },
                                    { term: 'Jitter', desc: 'How much ping varies; lower is more stable.' },
                                ].map(({ term, desc }) => (
                                    <div key={term} className="flex items-baseline gap-2">
                                        <dt className="w-16 shrink-0 font-semibold text-ink">{term}</dt>
                                        <dd>{desc}</dd>
                                    </div>
                                ))}
                            </dl>
                            <p>
                                Wi-Fi interference, other network activity, time of day and server distance change the
                                results.
                            </p>
                        </div>

                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">How much you need</h2>
                            <p>HD video needs about 5 Mbps and 4K needs 25 Mbps or more.</p>
                            <p>HD video calls need around 3 Mbps in each direction.</p>
                            <p>Online games depend on ping under 50 ms and low jitter more than raw speed.</p>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
