import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { TokenCounterTool } from '@/features/token-counter/components/token-counter-tool';

export const metadata: Metadata = {
    title: 'LLM Token Counter',
    description:
        'Count tokens for OpenAI, Qwen, DeepSeek, Phi and Mistral tokenizers in your browser and see where each token starts. Your text is not uploaded.',
    keywords: ['token counter', 'llm token counter', 'tiktoken', 'count tokens', 'gpt token counter'],
};

export default function TokenCounterPage() {
    return (
        <ToolPage
            slug="token-counter"
            name="Token Counter"
            category="DeveloperApplication"
            features={['Token, character and word counts', 'Highlighted tokens', 'Six tokenizers that run locally']}
            tool={<TokenCounterTool />}
        >
            <ToolGuide
                title="How are the tokens counted?"
                summary="The tokenizer you pick runs in this tab and splits your text the way that model family does. Your text is not sent anywhere."
                questions={[
                    {
                        question: 'Will an API bill the same number?',
                        answer: 'It will usually bill a little more. Chat requests add tokens around each message, and tools, images and system prompts add their own. This counts the text alone.',
                    },
                    {
                        question: 'Why are Llama and Gemma missing?',
                        answer: 'Their tokenizer files come under their makers’ own terms of use, so they are not offered here.',
                    },
                ]}
            />
        </ToolPage>
    );
}
