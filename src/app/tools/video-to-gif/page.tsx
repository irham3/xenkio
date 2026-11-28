import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { VideoToGifClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'video-to-gif';

export const metadata: Metadata = {
    title: 'Video to GIF Converter',
    description: 'Convert video files (MP4, WebM, MOV) to animated GIFs directly in your browser. Trim clips, adjust FPS and resolution. No upload, no watermark, 100% private.',
    keywords: [
        'video to gif',
        'video to gif converter',
        'mp4 to gif',
        'convert video to gif',
        'gif maker',
        'online gif converter',
        'free gif maker',
        'video gif maker online',
        'konversi video ke gif',
        'ubah video jadi gif',
    ],
    openGraph: {
        title: 'Video to GIF Converter | Xenkio Tools',
        description: 'Convert any video to animated GIF. Trim, adjust quality, and download instantly. 100% client-side.',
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
    twitter: {
        card: 'summary_large_image',
        title: 'Video to GIF Converter | Free Online Tool',
        description: 'Convert MP4, WebM, MOV to GIF in your browser. No upload needed.',
      images: ['/og-image.jpg'],

    },
};

export default function VideoToGifPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Video to GIF Converter',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Convert MP4, WebM, MOV, AVI, MKV to GIF',
            'Trim video clips with start time and duration',
            'Adjustable frame rate (5-30 fps)',
            'Adjustable width (160-1280px)',
            'Quality presets (Low, Medium, High, Ultra)',
            'Two-pass palette generation for high quality',
            'No server upload | 100% client-side',
            'Instant download, no watermarks',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is safe
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <VideoToGifClient />
            </section>

            {/* SEO Content */}
            <section>
              <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>Input files can be up to 500 MB in MP4, WebM, MOV, AVI or MKV.</li>
                      <li>A clip runs from 0.5 to 30 seconds, at 5 to 30 fps and 160 to 1280 px wide.</li>
                      <li>Your browser must be able to read the video, so convert unreadable files to MP4 (H.264) or WebM first.</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Smaller GIFs</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                      <li>GIFs use at most 256 colors, built here from a palette for your clip.</li>
                      <li>They are often larger than the source video.</li>
                      <li>Shorten the clip or lower the width or frame rate to reduce file size.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>
        </div>
    );
}
