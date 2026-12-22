import { Metadata } from 'next';
import { UserAgentChecker } from '@/features/user-agent-checker/components/user-agent-checker';
import { GuideSection } from '@/components/tools/tool-guide';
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
            <GuideSection title="What a user agent is">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        It is a text string your browser sends with each request, naming the browser, system and
                        rendering engine.
                    </li>
                    <li>Many tokens, such as Mozilla and AppleWebKit, are there only for compatibility.</li>
                </ul>
            </GuideSection>
            <GuideSection title="Do not trust it fully">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Anyone can change or fake the string, so never use it for security decisions.</li>
                    <li>Some browsers freeze or shorten version and device details.</li>
                    <li>Prefer feature detection when you need to know what a browser supports.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
