import { Metadata } from 'next';
import { UserAgentChecker } from '@/features/user-agent-checker/components/user-agent-checker';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'User Agent Checker: What Is My User Agent?',
    description:
        'Read your browser’s user agent string and see the browser name and version, operating system, device type, rendering engine and CPU type.',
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
};

export default function UserAgentCheckerPage() {
    return (
        <ToolPage
            slug="user-agent-checker"
            name="User Agent Checker"
            category="UtilitiesApplication"
            description="Detect and parse browser user agent strings. Identify browser name, version, operating system, device type, rendering engine, and CPU architecture."
            features={[
                'Auto-detect current browser user agent',
                'Browser name and version detection',
                'Operating system identification',
                'Device type (Desktop, Mobile, Tablet, Bot)',
                'Rendering engine detection',
                'CPU architecture detection',
                'Custom UA string parser',
                'One-click copy',
            ]}
            tool={<UserAgentChecker />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">What a user agent is</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    It is a text string your browser sends with each request, naming the browser, system
                                    and rendering engine.
                                </li>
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
        </ToolPage>
    );
}
