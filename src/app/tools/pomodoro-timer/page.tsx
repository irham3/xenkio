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
                summary={'Pomodoro Timer counts down focus sessions and breaks, by default 25 minutes of focus, 5 minute short breaks and a 15 minute long break after every fourth session. You can change each length, hear a chime, enable desktop notifications and see how many sessions you finished today.'}
                steps={[
                    'Pick the Pomodoro, Short Break or Long Break tab.',
                    'Press the start button or the Space key.',
                    'Open Configure Timer to change minutes, auto-start and notifications.',
                    'Press R or the reset button to restart the current session.',
                ]}
                questions={[
                    {
                        question: 'Can I use different focus and break lengths?',
                        answer: 'Yes. Focus, short break and long break can each be set from 1 to 180 minutes, and the long break can arrive after every 1 to 12 focus sessions. A change made during a running or paused session applies from the next one.',
                    },
                    {
                        question: 'Does the timer survive a page reload?',
                        answer: 'Your settings and the current session are saved in the browser, and the countdown is based on the clock time at which the session ends. After a reload it picks up at the correct remaining time. The completed-session count starts again each new day.',
                    },
                    {
                        question: 'Will breaks start automatically?',
                        answer: 'Only if you enable them. Auto-start Breaks and Auto-start Pomodoros are separate switches and both are off by default, so the next session waits for you to press start. The alarm sound is on by default and desktop notifications are off.',
                    },
                ]}
            />
        </main>
    );
}
