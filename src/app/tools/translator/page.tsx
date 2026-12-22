import { Metadata } from 'next';
import { Translator } from '@/features/translator/components/translator';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Offline Translator for Text, Subtitles and Word Files',
    description:
        'Translate Indonesian, English and other languages in your browser. Text, SRT and VTT subtitles with their timing, and Word files. Nothing is uploaded.',
    keywords: ['offline translator', 'translate srt', 'translate docx', 'penerjemah indonesia inggris offline'],
    alternates: { canonical: '/tools/translator' },
};

export default function TranslatorPage() {
    return (
        <ToolPage
            slug="translator"
            name="Offline Translator"
            category="UtilitiesApplication"
            description="Translate text, subtitles and documents with a model that runs on your device."
            features={['Indonesian and English', 'Subtitle timing kept', 'Word and text files', 'No upload']}
            tool={<Translator />}
        >
            <GuideSection title="What to expect">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        These are small models. They get the general meaning and make mistakes with names, idioms and
                        casual speech. Have someone check anything that matters.
                    </li>
                    <li>
                        A Word file is translated as plain text: its layout, pictures, headers and footnotes are not
                        kept.
                    </li>
                    <li>Subtitles keep their times. A sentence split over two captions is translated in halves.</li>
                    <li>
                        The large M2M100 model was about six times slower in our test and read a few Indonesian
                        sentences better. It may not fit in a private window.
                    </li>
                    <li>A model is downloaded once, then works offline.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
