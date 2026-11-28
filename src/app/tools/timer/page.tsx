import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { TimerClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'timer';

export const metadata: Metadata = {
    title: 'Event Timer & Countdown',
    description: 'A countdown timer for a fixed duration or a target date and time, with presets, an alarm sound, fullscreen display, and progress that survives a reload.',
};

export default function TimerPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Event Timer & Countdown",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Countdown timer",
            "Countdown to a date and time",
            "Alarm sound",
            "Fullscreen display",
            "Visual progress",
            "Presets"
        ]
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                {/* Feature UI (Client Component) */}
                <TimerClient />
            </div>
            <ToolGuide
                title="What does the online Timer do?"
                summary="Timer counts down a duration up to 99:59:59 or to a chosen date and time, with an optional alarm. A running countdown is kept in your browser across reloads."
                questions={[
                    {
                        question: "Will the alarm ring if I switch tabs?",
                        answer: "Keep the tab open to hear it. After a reload, click or press a key once so the browser allows sound again.",
                    },
                    {
                        question: "Can I pause or keep the screen awake?",
                        answer: "Only duration mode can pause. A screen wake lock is requested where supported, but the browser can refuse it, for example in battery saver mode.",
                    },
                ]}
            />
        </>
    );
}


