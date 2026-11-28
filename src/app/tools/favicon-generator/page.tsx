

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import { FaviconGeneratorClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'favicon-generator';

export const metadata: Metadata = {
    title: 'Favicon Generator',
    description: 'Free online favicon generator. Turn a PNG, JPG, WebP or SVG logo into favicon.ico, Apple touch and Android Chrome icons. Set radius, padding and background.',
};

export default function FaviconGeneratorPage() {
    const tool = TOOLS.find(t => t.href.includes(slug));

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Favicon Generator",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Convert PNG, JPG, WebP or SVG to ICO",
            "Generate Apple Touch Icons",
            "Generate Android Chrome Icons",
            "Custom border radius and padding",
            "Download full set as ZIP",
            "Secure client-side generation"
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
                <FaviconGeneratorClient />
            </div>
            <ToolGuide
                title="What files does the Favicon Generator create?"
                summary="Favicon Generator takes a PNG, JPG, WebP or SVG logo and draws, in your browser, a ZIP of PNG and ICO icons, a site.webmanifest and an HTML snippet."
                questions={[
                    {
                        question: 'Which icon sizes are included?',
                        answer: '16 and 32 pixel PNGs, a 180 pixel Apple icon, 192 and 512 pixel Android icons, and favicon.ico with 16, 32 and 48. Apple, Android and ICO are optional.',
                    },
                    {
                        question: 'How do I add the favicon to my website?',
                        answer: 'Unzip into your site root and paste the head-snippet.html tags into the page head. Replace the placeholder app name and theme colors in site.webmanifest.',
                    },
                ]}
            />
        </>
    );
}
