import { Metadata } from 'next';
import { PdfReader } from '@/features/pdf-reader/components/pdf-reader';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'PDF Reader with Hand Gesture Navigation',
    description:
        'Read PDF documents in your browser with AI-powered hand gesture page navigation. Swipe your hand in front of your camera to flip pages.',
    keywords: [
        'pdf reader',
        'pdf viewer online',
        'gesture control pdf',
        'hand gesture navigation',
        'tensorflow js pdf',
        'ai pdf reader',
        'swipe pdf pages',
        'online pdf reader',
        'free pdf viewer',
        'hands-free pdf reader',
    ],
};

export default function PdfReaderPage() {
    return (
        <ToolPage
            slug="pdf-reader"
            name="PDF Reader with Hand Gesture Navigation"
            category="UtilitiesApplication"
            features={[
                'PDF rendering in browser',
                'Hand gesture page navigation',
                'TensorFlow.js AI hand detection',
                'Keyboard and button navigation',
                'Zoom controls',
                'Optional camera preview',
                '100% client-side processing',
            ]}
            tool={<PdfReader />}
        >
            <ToolGuide
                title={'What is the PDF Reader with hand gestures?'}
                summary={
                    'PDF Reader with Hand Gesture Navigation opens a PDF in your browser and turns pages with buttons, keys or camera hand swipes. The document and camera frames stay on your device.'
                }
                questions={[
                    {
                        question: 'What do I need for gesture control?',
                        answer: 'A camera, WebGL support and a network connection to download the hand tracking model. The camera is only used after you turn Gesture on.',
                    },
                    {
                        question: 'Can it open password-protected PDFs?',
                        answer: 'No. Remove the password needed to open it first. Damaged files and files that are not PDFs are also rejected.',
                    },
                ]}
            />
        </ToolPage>
    );
}
