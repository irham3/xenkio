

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
                summary="Markdown Editor renders a live GitHub Flavored Markdown preview of your text and downloads document.md or a styled document.html. Rendering happens in your browser, where the draft is saved automatically."
                questions={[
                    {
                        question: 'Can I use raw HTML inside Markdown?',
                        answer: 'Some of it. An allowlist keeps tags such as details, kbd, tables and images, but removes scripts, iframes, styles and event handlers from preview, copy and download.',
                    },
                    {
                        question: 'Does a single line break start a new line?',
                        answer: 'Yes, in this preview. Sites that follow stricter Markdown rules may join those lines into one paragraph.',
                    },
                ]}
            />
        </>
    );
}
