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
                summary="Event Timekeeper holds a list of sessions with speaker, duration and notes, then counts down each one while updating the planned and actual times. It adds a focus view for presenters, optional auto-advance and a chime, and it imports schedules from pasted rows or CSV, Excel and JSON files."
                steps={[
                    'Add sessions, or use Import File or Paste, and set the Event Start Time.',
                    'Drag sessions into order and adjust their minutes.',
                    'Press START, then pause or move to the next session as the event runs.',
                    'Open Presenter Focus Mode for a large countdown.',
                ]}
                questions={[
                    {
                        question: 'What keyboard shortcuts are there?',
                        answer: 'Space pauses or resumes a running schedule, N moves to the next session, P returns to the previous one, F toggles focus mode and Escape leaves it. Shortcuts are ignored while you are typing in a field.',
                    },
                    {
                        question: 'What happens when a speaker runs over time?',
                        answer: 'The timer counts overtime and later actual times shift to show the delay. With auto-advance switched on, the next session starts when time runs out, except after the last one. Warning and critical thresholds default to 5 and 1 minutes.',
                    },
                    {
                        question: 'Is the schedule saved, and what can I import?',
                        answer: 'The schedule and run state are saved in your browser. Imports accept CSV, TSV, TXT, XLSX, XLS and JSON files up to 5 MB, and only the first sheet of a workbook is read. Export saves a CSV file.',
                    },
                ]}
            />
        </>
    );
}
