import { Metadata } from 'next';
import { MarkdownEditorClient } from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Markdown Editor Online Free - Live Preview & Export',
    description:
        'Edit and preview Markdown with live rendering. GitHub Flavored Markdown support, export to HTML or MD. Free online markdown editor with split view.',
    keywords: [
        'markdown editor',
        'markdown preview',
        'markdown to html',
        'gfm',
        'github flavored markdown',
        'online markdown',
        'markdown converter',
        'free markdown editor',
    ],
};

export default function MarkdownEditorPage() {
    return (
        <ToolPage
            slug="markdown-editor"
            name="Markdown Editor"
            category="UtilitiesApplication"
            features={[
                'Live markdown preview',
                'GitHub Flavored Markdown support',
                'Export to HTML and Markdown',
                'Split view editing',
                'Word and character count',
                'Sanitised HTML preview and export',
                'Draft autosaved in your browser',
            ]}
            tool={<MarkdownEditorClient />}
        >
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
        </ToolPage>
    );
}
