import { Metadata } from 'next';
import { PomodoroClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Pomodoro Timer',
    description: 'Boost productivity with our advanced Pomodoro Timer. Customizable intervals, long-break cycles, auto-start, sound alerts and optional desktop notifications.',
    keywords: ['pomodoro timer', 'productivity timer', 'focus timer', 'tomato timer'],
};

export default function PomodoroPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Pomodoro Timer',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: 'Focus and break timer with adjustable lengths, auto-start, sound and desktop notifications.',
        featureList: [
            'Focus, short break and long break sessions',
            'Adjustable lengths from 1 to 180 minutes',
            'Optional auto-start for breaks and focus sessions',
            'Chime and desktop notifications',
            'Daily count of completed focus sessions',
            'Space and R keyboard shortcuts',
        ],
    };

    return (
        <main>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <PomodoroClient />
            <ToolGuide
                title={'How does the Pomodoro Timer work?'}
                summary={'Pomodoro Timer counts down 25-minute focus sessions, 5-minute short breaks and, after every fourth session, a 15-minute long break by default, and counts sessions finished today.'}
                questions={[
                    {
                        question: 'Can I use different focus and break lengths?',
                        answer: 'Yes. Each length can be 1 to 180 minutes, with a long break every 1 to 12 focus sessions. Changes during a running or paused session apply from the next.',
                    },
                    {
                        question: 'Does the timer survive a page reload?',
                        answer: 'Yes. Settings and the current session are saved in the browser, and the countdown resumes at the correct remaining time. The completed count restarts each day.',
                    },
                ]}
            />
        </main>
    );
}
