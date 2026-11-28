


import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { notFound } from 'next/navigation';
import UUIDGeneratorClient from './client';

const slug = 'uuid-generator';

export const metadata: Metadata = {
    title: 'UUID/GUID Generator: v4, v7 and More',
    description: 'Generate secure and RFC-compliant UUIDs (v1, v3, v4, v5, v6, v7). Supports bulk generation, custom formatting, and deterministic IDs.',
    keywords: [
        'uuid generator',
        'guid generator',
        'uuid v7 generator',
        'uuid v6 generator',
        'uuid v4',
        'rfc 4122',
        'bulk uuid online',
        'uuid tool'
    ],
};

export default function UUIDGeneratorPage() {
    const tool = TOOLS.find(t => t.slug === slug || t.id === '21');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "UUID Generator",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "UUID v1, v3, v4, v5, v6 and v7",
            "Bulk generation (up to 50)",
            "Uppercase formatting",
            "Raw (no-hyphen) format",
            "History tracking"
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
                <UUIDGeneratorClient />
            </div>
            <ToolGuide
                title="What does the UUID Generator create?"
                summary="UUID Generator creates identifiers in versions 1, 3, 4, 5, 6 and 7 inside your browser. Random and time based versions can be produced in batches of up to 50, while versions 3 and 5 derive one repeatable value from a namespace and name. Output can be uppercase or without hyphens."
                steps={[
                    "Pick a UUID version.",
                    "Set the Quantity, or enter a namespace and source name for v3 or v5.",
                    "Toggle Uppercase and Hyphens to match your format.",
                    "Press Generate, then copy one value or use Copy All.",
                ]}
                questions={[
                    {
                        question: "Which UUID version should I use?",
                        answer: "Version 4 is random and suits general identifiers. Version 7 starts with a millisecond timestamp, so values sort by creation time and tend to index well in databases. Version 6 reorders version 1 for sorting. Versions 3 and 5 are for repeatable name based IDs.",
                    },
                    {
                        question: "Why do v3 and v5 return the same UUID every time?",
                        answer: "They hash the namespace together with the name, using MD5 for version 3 and SHA-1 for version 5. Identical inputs therefore give identical output. The available namespaces are DNS, URL, OID and X.500.",
                    },
                    {
                        question: "Is there a record of the UUIDs I generated?",
                        answer: "The History panel keeps the latest 50 values in your browser's local storage with their version and time. The list stays on this device and is not uploaded, and the clear button removes it.",
                    },
                ]}
            />
        </>
    );
}
