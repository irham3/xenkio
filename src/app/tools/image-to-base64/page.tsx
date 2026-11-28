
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

            {/* Feature Highlights */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="grid gap-8 md:grid-cols-3">
                        <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-base font-semibold text-ink">All Formats</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                Supports PNG, JPG, WebP, SVG, GIF, BMP, and ICO. No matter the format, we&apos;ve got you covered.
                            </p>
                        </div>
                        <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-base font-semibold text-ink">Privacy First</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                Your images are processed locally in your browser. They are never uploaded to our servers.
                            </p>
                        </div>
                        <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-base font-semibold text-ink">Code Snippets</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                Get ready-to-use HTML img tags and CSS background-image properties instantly.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* SEO Content Section */}
            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                    <div className="max-w-3xl space-y-12">
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">
                                Why Use Base64 for Images?
                            </h2>
                            <p className="text-gray-600 leading-relaxed">
                                Base64 encoding allows you to embed image data directly into your HTML or CSS files.
                                This eliminates the need for browsers to make additional HTTP requests to fetch image files,
                                which can improve page load performance for small icons, logos, and UI elements.
                                It&apos;s also incredibly useful for email templates where external images might be blocked.
                            </p>
                            <div className="grid sm:grid-cols-2 gap-6 pt-4">
                                <div className="panel p-6 space-y-2">
                                    <h3 className="font-semibold text-ink text-sm">Performance Tip</h3>
                                    <p className="text-sm text-gray-600">Only use Base64 for small images (under 10KB). Large files can significantly increase your CSS/HTML file size and slow down parsing.</p>
                                </div>
                                <div className="panel p-6 space-y-2">
                                    <h3 className="font-semibold text-ink text-sm">CSS Optimization</h3>
                                    <p className="text-sm text-gray-600">Embed icons directly in your stylesheet to prevent &quot;flash of unstyled content&quot; (FOUC) for critical UI elements.</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="space-y-6">
                                <h2 className="text-xl font-semibold tracking-tight text-ink">
                                    How the Conversion Works
                                </h2>
                                <div className="space-y-6">
                                    <div className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center shrink-0 font-semibold text-sm">1</div>
                                        <div>
                                            <h3 className="font-semibold text-ink mb-1">Upload Your Image</h3>
                                            <p className="text-sm text-gray-600">Drag your image file into the converter or click to browse your computer.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center shrink-0 font-semibold text-sm">2</div>
                                        <div>
                                            <h3 className="font-semibold text-ink mb-1">Automatic Encoding</h3>
                                            <p className="text-sm text-gray-600">Our tool instantly converts the binary data of your image into a Base64 string.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center shrink-0 font-semibold text-sm">3</div>
                                        <div>
                                            <h3 className="font-semibold text-ink mb-1">Copy Your Snippet</h3>
                                            <p className="text-sm text-gray-600">Choose between raw base64, Data URL, HTML tag, or CSS property and copy it to your clipboard.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
