import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { notFound } from 'next/navigation';
import TeleprompterClient from './client';

const slug = 'teleprompter';

export const metadata: Metadata = {
    title: 'Free Online Teleprompter',
    description:
        'Free online teleprompter with two modes: auto-scroll mode for presentations & recording, or reading mode with page navigation for tablets, mobile, and laptops.',
    keywords: [
        'online teleprompter',
        'free teleprompter',
        'teleprompter mobile',
        'teleprompter tablet',
        'script reading',
        'auto scroll text',
        'reading mode',
    ],
};

export default function TeleprompterPage() {
    const tool = TOOLS.find((t) => t.slug === slug);
    if (!tool) notFound();

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Teleprompter Online',
        applicationCategory: 'UtilitiesApplication',
        description:
            'Online teleprompter with auto-scroll and reading modes. Adjustable font size, perfect for presentations and recording.',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        featureList: [
            'Teleprompter mode with auto-scroll',
            'Reading mode with page navigation',
            'Adjustable font size',
            'Mirror mode for glass teleprompters',
            'Full-screen support',
            'Color presets',
            'Keyboard and swipe navigation',
        ],
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <TeleprompterClient />
            <ToolGuide
                title="What does the online Teleprompter do?"
                summary="Teleprompter displays a script you type or paste in large text for reading aloud. Teleprompter mode scrolls it automatically at one of ten speeds, with optional mirroring for beam splitter glass. Reading mode shows one segment at a time. You control font size, line spacing, font, weight and colors."
                steps={[
                    "Paste your text into the Script box.",
                    "Pick Teleprompter mode or Reading mode and adjust the display settings.",
                    "Press Start teleprompter or Start reading mode.",
                    "Use Space to play, pause or advance, and F for fullscreen.",
                ]}
                questions={[
                    {
                        question: "Which keyboard shortcuts does it have?",
                        answer: "In teleprompter mode, Space plays or pauses, the up and down arrows change speed, plus and minus change font size, R restarts and F toggles fullscreen. Reading mode moves with arrows, Space, Page Up or Page Down, which presentation clickers send, and also accepts swipes.",
                    },
                    {
                        question: "How long will my script take to read?",
                        answer: "The setup screen estimates speaking time from the word count at 130 words per minute. The teleprompter also shows the scrolling time left, which depends on the chosen speed. Speed 1 moves 14.4 pixels per second and speed 10 moves 144.",
                    },
                    {
                        question: "Is my script saved?",
                        answer: "The script and display settings are stored in your browser's local storage, so they return after a reload on the same device. They are not sent to a server. Clearing site data removes them.",
                    },
                ]}
            />
        </>
    );
}
