import { Metadata } from 'next';
import { EventTimekeeperClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Event Timekeeper',
    description:
        'Professional event schedule manager with real-time countdown, presenter focus mode, drag-and-drop reordering, and Excel/CSV import. Keep your events on track.',
};

export default function EventTimekeeperPage() {
    return (
        <ToolPage
            slug="event-timekeeper"
            name="Event Timekeeper"
            category="UtilitiesApplication"
            features={[
                'Event schedule management',
                'Real-time countdown timer',
                'Presenter focus mode',
                'Drag-and-drop reordering',
                'Excel and CSV import',
                'Visual time alerts',
                'Auto-advance sessions',
            ]}
            tool={<EventTimekeeperClient />}
        >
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
        </ToolPage>
    );
}
