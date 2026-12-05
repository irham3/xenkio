import { Metadata } from 'next';
import { HtmlViewerContent } from '@/features/html-viewer/components/html-viewer-content';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="html-viewer"
            name="HTML Viewer & Live Code Editor"
            category="DeveloperApplication"
            features={[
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
            ]}
            tool={<HtmlViewerContent />}
        >
            <ToolGuide
                title="What does the HTML Viewer do?"
                summary="HTML Viewer renders HTML, CSS and JavaScript as a live preview and downloads page.html. Opening a file, up to 2 MB, replaces the selected editor's contents."
                questions={[
                    {
                        question: 'Is my code uploaded or saved anywhere?',
                        answer: "The editor saves code in this browser's localStorage without uploading it. Scripts, images or stylesheets linked from other sites are still requested from those servers in preview.",
                    },
                    {
                        question: 'Can the previewed JavaScript access this website?',
                        answer: "No. The sandboxed iframe lacks same-origin access, so it cannot read this site's storage or cookies. localStorage will not work in the preview.",
                    },
                ]}
            />
        </ToolPage>
    );
}
