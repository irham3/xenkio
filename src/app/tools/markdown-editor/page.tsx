

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { MarkdownEditorClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'markdown-editor';

export const metadata: Metadata = {
    title: 'Markdown Editor Online Free - Live Preview & Export',
    description: 'Edit and preview Markdown with live rendering. GitHub Flavored Markdown support, export to HTML or MD. Free online markdown editor with split view.',
    keywords: ['markdown editor', 'markdown preview', 'markdown to html', 'gfm', 'github flavored markdown', 'online markdown', 'markdown converter', 'free markdown editor'],
};

export default function MarkdownEditorPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Markdown Editor",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Live markdown preview",
            "GitHub Flavored Markdown support",
            "Export to HTML and Markdown",
            "Split view editing",
            "Word and character count",
            "Sanitised HTML preview and export",
            "Draft autosaved in your browser"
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
                <MarkdownEditorClient />
            </div>
            <ToolGuide
                title="What does the Markdown Editor export?"
                summary="Markdown Editor takes the Markdown you type or paste, renders a live GitHub Flavored Markdown preview, and lets you download either the source as document.md or a styled document.html. Rendering happens in your browser, and the draft is saved there automatically between visits."
                steps={[
                    'Write or paste Markdown in the editor.',
                    'Use the toolbar for headings, lists, tasks, links, tables and code blocks.',
                    'Switch between Editor, Split and Preview views, or go fullscreen.',
                    'Press Download .md or Download HTML.',
                ]}
                questions={[
                    {
                        question: 'Does a single line break start a new line?',
                        answer: 'Yes. The preview treats a single newline as a line break, in addition to supporting GitHub Flavored Markdown tables, task lists and strikethrough. Other sites that follow stricter Markdown rules may join those lines into one paragraph.',
                    },
                    {
                        question: 'Can I use raw HTML inside Markdown?',
                        answer: 'Some of it. Output passes through an allowlist, so tags such as details, kbd, sub, sup, tables and images survive, while scripts, iframes, styles and event handler attributes are removed. The same cleaned HTML is used for the preview, copy and download.',
                    },
                    {
                        question: 'Which keyboard shortcuts are there?',
                        answer: 'Ctrl or Command with B makes text bold, I makes it italic and K inserts a link. Z undoes and Y redoes. Tab indents, Shift+Tab outdents, and pressing Enter inside a list continues it on the next line.',
                    },
                ]}
            />
        </>
    );
}
