import { Metadata } from 'next';
import { WritingAssist } from '@/features/writing-assist/components/writing-assist';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

const DESCRIPTION =
    'Rewrite a message in a professional, casual or polite tone, fix spelling and grammar, or summarise it. The AI runs offline in your browser, no upload.';

export const metadata: Metadata = {
    title: 'AI Writing Assist: Rewrite, Fix and Summarise Text',
    description: DESCRIPTION,
    keywords: [
        'ai writing assistant',
        'rewrite text',
        'paraphrase tool',
        'change tone of text',
        'grammar checker',
        'summarize text',
        'offline ai writer',
        'parafrase kalimat',
        'perbaiki tata bahasa',
    ],
};

export default function WritingAssistPage() {
    return (
        <ToolPage
            slug="writing-assist"
            name="AI Writing Assist"
            category="UtilitiesApplication"
            description={DESCRIPTION}
            features={[
                'Seven actions: professional, casual, polite, social post, fix spelling and grammar, summarise and key points',
                'Keeps the language of your text: English, Indonesian and others the model knows',
                'Two downloadable models, Qwen3 4B and the smaller Qwen3 0.6B, or Chrome’s built-in Gemini Nano',
                'The same models as AI Meeting Notes, so one download serves both',
                'Before and after side by side, copy the result or keep working on it',
                'Your text never leaves your device',
            ]}
            tool={<WritingAssist />}
        >
            <ToolGuide
                title="How does AI Writing Assist work?"
                summary="AI Writing Assist rewrites a piece of text the way you choose. You paste a message, pick an action such as Professional or Fix spelling and grammar, and a language model running in your browser writes the new version word by word. The model is downloaded once and saved for offline use; your text is never sent anywhere."
                questions={[
                    {
                        question: 'Which model should I choose?',
                        answer: 'Best (Qwen3 4B, about 2.9 GB) is the default where it runs: it writes natural English and Indonesian, keeps the facts and takes a few seconds per message. It needs a recent graphics card with 16-bit support and plenty of memory. Light (Qwen3 0.6B, about 580 MB) fits almost any computer with WebGPU, and fixing spelling works well with it, but its rewrites often lose or change details, so check every line. In Chrome with built-in AI, Gemini Nano needs no download from this site and works best with English.',
                    },
                    {
                        question: 'Can I trust the result?',
                        answer: 'Read it before you send it. The model is told to keep every fact, name, number and date and to add nothing, but small language models can still change a detail or drop a sentence. Fix spelling and grammar changes the least, so it is the safest action for text that must stay exact.',
                    },
                    {
                        question: 'How long a text can it handle?',
                        answer: 'Up to 3,000 characters, about a page. A rewrite takes from a few seconds to a minute or two, depending on the model, the length and the graphics card. For a longer document, work on it a few paragraphs at a time.',
                    },
                    {
                        question: 'What does it need?',
                        answer: 'A browser with WebGPU, such as a recent Chrome or Edge, for the downloadable models. The first run loads the model into memory, which takes a little while; later runs in the same visit start at once.',
                    },
                    {
                        question: 'What are the licences?',
                        answer: 'Qwen3 0.6B and 4B are under the Apache 2.0 licence. Gemini Nano belongs to Google and is covered by its Generative AI Prohibited Uses Policy, which forbids using it for spam, fraud, harassment or impersonation. Do not use any of them to deceive people: where it matters, say that a text was rewritten with AI.',
                    },
                ]}
            />
        </ToolPage>
    );
}
