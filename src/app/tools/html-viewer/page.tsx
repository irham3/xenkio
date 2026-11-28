import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import HtmlViewerClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                <HtmlViewerClient />
            </div>
            <ToolGuide
                title="What does the HTML Viewer do?"
                summary="HTML Viewer takes HTML, CSS and JavaScript that you type, paste or open from a file and renders it as a live page next to the editor. You can work in one full document or in separate files, and download the combined result as page.html."
                steps={[
                    'Choose Single File for a whole document, or Multi File for separate HTML, CSS and JavaScript tabs.',
                    'Type or paste your code, or use Open to load a local file into the current editor.',
                    'Leave the preview on Auto, or switch to Manual and press Refresh when you want it to run.',
                    'Press Download to save everything as page.html.',
                ]}
                questions={[
                    {
                        question: 'Is my code uploaded or saved anywhere?',
                        answer: "The editor does not upload your code. It saves your files and settings in this browser's localStorage so they return after a reload. Scripts, images or stylesheets that your code links from other sites are still requested from those servers when the preview runs.",
                    },
                    {
                        question: 'Can the previewed JavaScript access this website?',
                        answer: "No. The preview is a sandboxed iframe that allows scripts, dialogs and forms but not same-origin access, so code inside it cannot read this site's storage or cookies. This also means APIs that need an origin, such as localStorage, will not work in the preview.",
                    },
                    {
                        question: 'How large a file can I open?',
                        answer: 'Open accepts .html, .htm, .css, .js, .svg and .txt files up to 2 MB. The file contents replace whatever is in the editor you currently have selected, so switch to the right tab before loading it.',
                    },
                ]}
            />
        </>
    );
}
