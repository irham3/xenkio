import { Metadata } from 'next';
import { ChatPdf } from '@/features/chat-pdf/components/chat-pdf';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Chat with a PDF: Answers with Page Numbers, No Upload',
    description:
        'Ask questions about a PDF in your browser. Every answer quotes the pages it came from, and the file never leaves your device.',
    keywords: ['chat with pdf', 'ask pdf', 'pdf question answering offline', 'tanya pdf'],
    alternates: { canonical: '/tools/chat-with-pdf' },
};

export default function ChatPdfPage() {
    return (
        <ToolPage
            slug="chat-with-pdf"
            name="Chat with PDF"
            category="UtilitiesApplication"
            description="Ask a question about a PDF and get an answer with the pages it came from."
            features={['Quotes its sources', 'Clickable page numbers', 'Says when it finds nothing', 'No upload']}
            tool={<ChatPdf />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What to expect</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            The page numbers and quotes come from the search, not from the model, so read them: they
                            show what the answer was based on.
                        </li>
                        <li>Small models can misread a passage or miss an answer that is spread over several pages.</li>
                        <li>Tables, charts and pictures are not read.</li>
                        <li>Each question is answered on its own; earlier ones are not remembered.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
