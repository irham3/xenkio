import { Metadata } from 'next';
import { CrontabGenerator } from '@/features/crontab-generator/components/crontab-generator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="crontab-generator"
            name="Crontab Generator & Parser"
            category="DeveloperApplication"
            features={[
                'Visual cron expression builder',
                'Cron expression parser to human-readable',
                'Quick presets for common schedules',
                'Next execution time preview',
                'Standard 5-field cron format',
                'Real-time validation',
            ]}
            tool={<CrontabGenerator />}
        >
            <ToolGuide
                title="What does the Crontab Generator do?"
                summary="Crontab Generator builds or parses five-field cron expressions and shows a plain English description and the next five run times in local time or UTC. Confirm your server's time zone."
                questions={[
                    {
                        question: 'What cron syntax does the parser accept?',
                        answer: 'Asterisks, numbers, ranges, lists, steps and month or weekday names; 0 and 7 mean Sunday. @daily, @hourly and @reboot work. Six-field expressions with seconds are rejected.',
                    },
                    {
                        question: 'What if day of month and weekday are both set?',
                        answer: 'The job runs when either matches, as in Vixie cron. For example, 0 0 1 * 1 runs at midnight on the first of each month and every Monday.',
                    },
                ]}
            />
        </ToolPage>
    );
}
