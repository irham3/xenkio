import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { PdfReaderClient } from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'pdf-reader';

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
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'PDF Reader with Hand Gesture Navigation',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'PDF rendering in browser',
            'Hand gesture page navigation',
            'TensorFlow.js AI hand detection',
            'Keyboard and button navigation',
            'Zoom controls',
            'Optional camera preview',
            '100% client-side processing',
        ],
    };

  return (
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <PdfReaderClient />
      </div>
      <ToolGuide
          title={'What is the PDF Reader with hand gestures?'}
          summary={'PDF Reader with Hand Gesture Navigation opens a PDF in your browser and turns pages with buttons, keys or camera hand swipes. The document and camera frames stay on your device.'}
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
    </>
  );
}
