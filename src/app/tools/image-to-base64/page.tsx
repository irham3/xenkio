
import { Metadata } from 'next';
import ImageToBase64Client from './client';

export const metadata: Metadata = {
    title: 'Image to Base64 Converter | Free Online Tool',
    description: 'Convert images to Base64 encoded strings instantly. Support for PNG, JPG, WebP, SVG, and more. Generate HTML and CSS snippets for easy embedding.',
    keywords: ['image to base64', 'convert image to base64', 'online image to base64', 'base64 image converter', 'png to base64', 'jpg to base64'],
    openGraph: {
        title: 'Image to Base64 Converter | Free Online Tool',
        description: 'Convert images to Base64 instantly. Perfect for web developers and designers.',
        type: 'website',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'Xenkio | Free Browser-Based Tools',
          type: 'image/jpeg',
        },
      ],

    },
};

export default function ImageToBase64Page() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Image to Base64 Converter",
        "applicationCategory": "MultimediaApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Convert images to Base64 encoded strings instantly. Free online tool with support for various image formats.",
        "featureList": [
            "Convert PNG to Base64",
            "Convert JPG to Base64",
            "Convert SVG to Base64",
            "Generate HTML img snippets",
            "Generate CSS background-image code"
        ]
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <ImageToBase64Client />
            </section>

            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="max-w-2xl space-y-3">
                        <h2 className="text-xl font-semibold tracking-tight text-ink">When to inline an image</h2>
                        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                            <li>A data URL saves one HTTP request, which suits small icons and logos.</li>
                            <li>Base64 text is about a third larger than the original file.</li>
                            <li>Keep large images as separate files so they can be cached and do not bloat HTML or CSS.</li>
                        </ul>
                    </div>
                </div>
            </section>
        </div>
    );
}
