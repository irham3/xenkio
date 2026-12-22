import { Metadata } from 'next';
import { WordCounterTool } from '@/features/word-counter/components/word-counter-tool';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Word Counter: Words and Characters',
    description:
        'Count words, characters, sentences, and paragraphs instantly. Get reading time estimates and keyword density analysis. Free online word counter tool.',
    keywords: [
        'word counter',
        'character counter',
        'sentence counter',
        'reading time',
        'keyword density',
        'text analysis',
    ],
};

export default function WordCounterPage() {
    return (
        <ToolPage
            slug="word-counter"
            name="Word Counter"
            category="UtilitiesApplication"
            description="Count words, characters, sentences, and paragraphs instantly. Get reading time estimates and keyword density analysis."
            features={[
                'Word counting',
                'Character counting',
                'Sentence counting',
                'Reading time estimation',
                'Keyword density analysis',
            ]}
            tool={<WordCounterTool />}
        >
            {/* SEO Content */}
            <GuideSection title="How text is counted">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Characters</strong> are counted as you see them, so
                        an emoji or accented letter counts once.
                    </li>
                    <li>Chinese, Japanese and Thai text is split into words with dictionary segmentation.</li>
                    <li>Punctuation standing alone is not counted as a word.</li>
                </ul>
            </GuideSection>
            <GuideSection title="Keyword density">
                <ul className="list-disc space-y-2 pl-5">
                    <li>The list shows the ten most frequent words.</li>
                    <li>Letter case is ignored and tokens made only of numbers are left out.</li>
                    <li>Common words such as “the” are included.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
