import { Metadata } from 'next';
import { TimestampConverter } from '@/features/unix-timestamp/components/timestamp-converter';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Unix Timestamp Converter',
    description:
        'Convert Unix timestamps to human-readable dates and vice versa. Supports seconds and milliseconds, multiple timezones, and various date formats.',
    keywords: [
        'unix timestamp',
        'epoch converter',
        'timestamp to date',
        'date to timestamp',
        'unix time converter',
        'epoch time',
        'javascript timestamp',
        'unix epoch online',
        'time converter',
        'datetime converter',
    ],
};

export default function UnixTimestampPage() {
    return (
        <ToolPage
            slug="unix-timestamp"
            name="Unix Timestamp Converter"
            category="UtilitiesApplication"
            description="Convert Unix timestamps to human-readable dates and vice versa. Supports multiple timezones."
            features={['Timestamp to Date', 'Date to Timestamp', 'Seconds & Milliseconds', 'Multiple timezones']}
            tool={<TimestampConverter />}
        >
            {/* SEO Content */}
            <GuideSection title="Unix time">
                <ul className="list-disc space-y-2 pl-5">
                    <li>A Unix timestamp counts seconds since 1 January 1970, 00:00:00 UTC, ignoring leap seconds.</li>
                    <li>The value itself carries no timezone.</li>
                    <li>
                        Systems that store it as a signed 32-bit integer overflow after 19 January 2038, 03:14:07 UTC.
                    </li>
                </ul>
            </GuideSection>
            <GuideSection title="Seconds or milliseconds">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Current timestamps have 10 digits in seconds and 13 digits in milliseconds.</li>
                    <li>
                        JavaScript <code>Date.now()</code> and Java return milliseconds, while most Unix tools use
                        seconds.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
