import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { EventTimekeeperClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'event-timekeeper';

export const metadata: Metadata = {
    title: 'Event Timekeeper',
    description: 'Professional event schedule manager with real-time countdown, presenter focus mode, drag-and-drop reordering, and Excel/CSV import. Keep your events on track.',
};

export default function EventTimekeeperPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Event Timekeeper",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Event schedule management",
            "Real-time countdown timer",
            "Presenter focus mode",
            "Drag-and-drop reordering",
            "Excel and CSV import",
            "Visual time alerts",
            "Auto-advance sessions",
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
                <EventTimekeeperClient />
            </div>
            <ToolGuide
                title="How does the Event Timekeeper run a schedule?"
                summary="Event Timekeeper takes sessions typed, pasted or imported from files, counts down each one and updates planned and actual times."
                questions={[
                    {
                        question: 'What happens when a speaker runs over time?',
                        answer: 'Overtime is counted and later actual times shift. Auto-advance starts the next session when time runs out, except after the last. Warnings default to 5 and 1 minutes.',
                    },
                    {
                        question: 'Is the schedule saved, and what can I import?',
                        answer: 'Schedule and run state are saved in your browser. CSV, TSV, TXT, XLSX, XLS and JSON imports up to 5 MB work; only the first workbook sheet is read.',
                    },
                ]}
            />
        </>
    );
}
