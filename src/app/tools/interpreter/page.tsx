import { Metadata } from 'next';
import { Interpreter } from '@/features/interpreter/components/interpreter';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Talk with someone in another language: speak, and the AI in your browser writes it down, translates it and reads it aloud. Works offline, no upload.';

export const metadata: Metadata = {
    title: 'AI Interpreter: Offline Conversation Translator',
    description: DESCRIPTION,
    keywords: [
        'interpreter',
        'live translate',
        'conversation translator',
        'speech to speech translation',
        'offline voice translator',
        'penerjemah suara offline',
        'juru bahasa',
    ],
};

export default function InterpreterPage() {
    return (
        <ToolPage
            slug="interpreter"
            name="AI Interpreter"
            category="UtilitiesApplication"
            description={DESCRIPTION}
            features={[
                'Ten languages: Indonesian, English, Spanish, French, German, Chinese, Arabic, Russian, Dutch and Japanese',
                'One button for each side of the conversation, with the turns shown as a chat',
                'Speech recognition by Whisper, in three sizes, shared with Speech to Text and AI Meeting Notes',
                'Translation by Opus-MT for common pairs and M2M100 for the rest, shared with the Translator',
                'Reads each translation aloud with the offline voices of your device',
                'Copy the whole conversation as text',
                'Audio and text never leave your device',
            ]}
            tool={<Interpreter />}
        >
            <ToolGuide
                title="How does AI Interpreter work?"
                summary="AI Interpreter lets two people talk across languages on one device. Each person presses the button for their language and speaks. Whisper, a speech recognition model running in your browser, writes down what was said; a translation model turns it into the other language; and your device reads the translation aloud. All three steps run on your device, so the conversation is never uploaded and it keeps working offline once the models are saved."
                questions={[
                    {
                        question: 'Which speech model should I choose?',
                        answer: 'Accurate is the default and handles clear speech well in most languages. Fast is quicker but misses more words. Most accurate is best for Indonesian and for voices further from the microphone, and needs a recent graphics card. The first turn loads the model, which takes a little while; later turns start at once.',
                    },
                    {
                        question: 'How good is the translation?',
                        answer: 'Good enough to follow a conversation, not for contracts or medical advice. Pairs with English, such as Indonesian and English, use a small Opus-MT model trained for that pair. Other pairs, such as Indonesian and Japanese, use M2M100, a larger model that covers every pair but makes more mistakes. Short, clear sentences translate best.',
                    },
                    {
                        question: 'Why is there no voice for a language?',
                        answer: 'The translation is read aloud by the offline voices your operating system provides. Online voices, such as some of Chrome’s, are not used because they would send the text to a server, and not every device has an offline voice for every language. On most phones and computers you can add one in the system’s speech or accessibility settings. The translation is always shown as text as well.',
                    },
                    {
                        question: 'Is the conversation private?',
                        answer: 'The recording, the text and the translation stay in this browser tab and are gone when you close it, unless you copy them. Ask the other person before you record them, and in places where recording conversations needs consent, get it first.',
                    },
                    {
                        question: 'What are the licences?',
                        answer: 'Whisper (OpenAI) and M2M100 (Meta) are under the MIT licence. The Opus-MT models from the University of Helsinki are under Apache 2.0, or CC BY 4.0 for a few pairs, which asks for credit. The tool names each model in use, with its author, licence and a link to its source.',
                    },
                ]}
            />
        </ToolPage>
    );
}
