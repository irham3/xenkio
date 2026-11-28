import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import CrontabGeneratorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'crontab-generator';

export const metadata: Metadata = {
    title: 'Crontab Generator & Parser',
    description: 'Build cron expressions visually or parse existing ones into human-readable format.',
    keywords: [
        'crontab generator',
        'cron expression generator',
        'cron parser',
        'crontab parser',
        'cron schedule builder',
        'cron to human readable',
        'crontab maker',
        'cron expression builder',
    ],
};

export default function CrontabGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Crontab Generator & Parser',
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Any',
        'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD',
        },
        'description': tool.description,
        'featureList': [
            'Visual cron expression builder',
            'Cron expression parser to human-readable',
            'Quick presets for common schedules',
            'Next execution time preview',
            'Standard 5-field cron format',
            'Real-time validation',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                {/* Feature UI (Client Component) */}
                <CrontabGeneratorClient />
            </div>
            <ToolGuide
                title="What does the Crontab Generator do?"
                summary="Crontab Generator builds five-field cron expressions from minute, hour, day of month, month and day of week controls, and parses expressions you paste. For either one it shows a plain English description and the next five run times in your local time zone or in UTC, so you can check a schedule before using it."
                steps={[
                    'Choose Generator to build a schedule, or Parser to check an existing one.',
                    'Set each field or pick one of the Quick Presets.',
                    'Read the description and the Next Executions list.',
                    'Press Copy to take the expression.',
                ]}
                questions={[
                    {
                        question: 'What cron syntax does the parser accept?',
                        answer: 'It reads five fields with asterisks, numbers, ranges, comma lists and step values, plus month and weekday names such as jan or mon. Both 0 and 7 mean Sunday. Shortcuts like @daily, @hourly and @reboot work too. Six-field expressions with seconds are rejected.',
                    },
                    {
                        question: 'What happens when day of month and day of week are both set?',
                        answer: 'The job runs when either field matches, following Vixie cron behavior. For example, 0 0 1 * 1 runs at midnight on the first of each month and also on every Monday.',
                    },
                    {
                        question: 'Does the tool install the cron job?',
                        answer: 'No. It only writes and explains the expression. Add the copied line and your command to the crontab on your server, and confirm which time zone that machine uses before relying on the run times.',
                    },
                ]}
            />
        </>
    );
}
