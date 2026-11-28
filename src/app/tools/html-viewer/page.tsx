import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import HtmlViewerClient from './client';

const slug = 'html-viewer';

export const metadata: Metadata = {
    title: 'HTML Viewer & Live Code Editor',
    description:
        'Paste HTML, CSS, and JavaScript code and see the live rendered result instantly.',
    keywords: [
        'html viewer',
        'html preview',
        'live code editor',
        'html css js playground',
        'online html editor',
        'html renderer',
        'web code editor',
        'html live preview',
        'codepen alternative',
        'jsfiddle alternative',
        'browser code editor',
    ],
    openGraph: {
        title: 'HTML Viewer & Live Code Editor | Xenkio',
        description:
            'Paste HTML, CSS, and JavaScript and see the result instantly. Manage separate files or write everything in one document — runs entirely in your browser.',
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

export default function HtmlViewerPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'HTML Viewer & Live Code Editor',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Live HTML/CSS/JS preview in iframe',
            'Single-file mode (full HTML document)',
            'Multi-file mode (separate HTML, CSS, JS files)',
            'Add, rename, and delete files',
            'Horizontal and vertical split layout',
            'Auto-refresh and manual refresh modes',
            'Tab key support for code indentation',
            'State persistence with localStorage',
            'Open local files and download the page as HTML',
            'Sandboxed preview that cannot access this site',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <HtmlViewerClient />
        </div>
    );
}
