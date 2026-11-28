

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
                summary="Favicon Generator takes one PNG, JPG, WebP or SVG logo and produces a ZIP with 16 and 32 pixel PNG icons, a multi-size favicon.ico, an apple-touch-icon, Android Chrome icons, a site.webmanifest file and an HTML snippet. Corner rounding, padding and background color are adjustable, and the images are drawn in your browser."
                steps={[
                    'Drop your logo onto the upload area.',
                    'Set the border radius, padding and background, and switch icon groups on or off.',
                    'Press Generate Favicons and check the previews.',
                    'Press Download Pack (.ZIP).',
                ]}
                questions={[
                    {
                        question: 'Which icon sizes are included?',
                        answer: 'The pack holds favicon-16x16.png, favicon-32x32.png, a 180 pixel apple-touch-icon.png, 192 and 512 pixel Android Chrome icons, and favicon.ico containing 16, 32 and 48 pixel images. The Apple, Android and ICO groups are optional.',
                    },
                    {
                        question: 'How do I add the favicon to my website?',
                        answer: 'Unzip the files into the root of your site, then paste the link tags from head-snippet.html into the page head. Edit the app name and theme colors in site.webmanifest, because the generated file contains placeholder values.',
                    },
                    {
                        question: 'Should my logo be square?',
                        answer: 'It does not have to be. A wide or tall image is centered on a square canvas without stretching. With a transparent background, the Apple touch icon gets a white fill so it does not turn black on iOS.',
                    },
                ]}
            />
        </>
    );
}
