import { Metadata } from 'next';
import { PomodoroClient } from './client';

export const metadata: Metadata = {
    title: 'Pomodoro Timer',
    description: 'Boost productivity with our advanced Pomodoro Timer. Customizable intervals, long-break cycles, auto-start, sound alerts and optional desktop notifications.',
    keywords: ['pomodoro timer', 'productivity timer', 'focus timer', 'tomato timer'],
    openGraph: {
        title: 'Pomodoro Timer - Boost Productivity',
        description: 'Focus better with our customizable Pomodoro Timer.',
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
};

export default function PomodoroPage() {
    return (
        <main>
            <PomodoroClient />
        </main>
    );
}
