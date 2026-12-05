import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { TimeCalculator } from '@/features/time-calculator/components/time-calculator';
import { ToolJsonLd } from '@/components/tools/tool-page';


export const metadata: Metadata = {
    title: 'Time Calculator: Add and Subtract Time',
    description:
        'Calculate the exact difference between two times in hours, minutes, and seconds. Add or subtract any duration from a given time.',
    keywords: [
        'time calculator',
        'time difference calculator',
        'hours minutes seconds calculator',
        'add time calculator',
        'subtract time calculator',
        'time duration calculator',
        'time arithmetic calculator',
        'HH MM SS calculator',
    ],
};

export default function TimeCalculatorPage() {
    return (
        <>
            <div>
                <ToolJsonLd
                    slug="time-calculator"
                    name="Time Calculator"
                    category="UtilitiesApplication"
                    features={[
                        'Time difference in hours, minutes, and seconds',
                        'Add or subtract hours, minutes, seconds',
                        'Total seconds, minutes, hours between times',
                        'Next-day and previous-day tracking',
                        'Overnight difference when the end is before the start',
                        'Instant results, no server needed',
                    ]}
                />

                {/* Tool Section */}
                <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                    <TimeCalculator />
                </section>
            </div>
            <ToolGuide
                title="What does the Time Calculator do?"
                summary="Time Calculator takes times in hours, minutes and seconds and returns the duration between two of them, or adds or subtracts an amount and shows any day change."
                questions={[
                    {
                        question: "How does it handle crossing midnight?",
                        answer: "An end earlier than the start shows a negative result plus an overnight duration assuming next day: 22:00 to 06:00 gives 08:00:00.",
                    },
                    {
                        question: "Does it account for dates or time zones?",
                        answer: "No. It is plain clock arithmetic, ignoring dates, time zones and daylight saving. Added or subtracted amounts range from 0 to 1,000,000,000.",
                    },
                ]}
            />
        </>
    );
}
