import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { TimerClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'timer';

export const metadata: Metadata = {
    title: 'Event Timer & Countdown - Professional Time Management Tool',
    description: 'A countdown timer for a fixed duration or a target date and time, with presets, an alarm sound, fullscreen display, and progress that survives a reload.',
    openGraph: {
        title: 'Event Timer & Countdown | Xenkio',
        description: 'Professional time management tool with countdown and deadline tracking.',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    }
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
        <div className="container mx-auto px-4 py-12 max-w-6xl">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Tool Header */}
            <div className="text-center mb-12">
                <h1 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">{tool.title}</h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">{tool.description}</p>
            </div>

            {/* Feature UI (Client Component) */}
            <TimerClient />
        </div>
    );
}


