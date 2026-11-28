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
          summary={'PDF Reader with Hand Gesture Navigation opens a PDF in your browser and lets you turn pages with buttons, keyboard keys or a hand swipe in front of your camera. It offers zoom and full screen. The document and camera frames stay on your device.'}
          steps={[
              'Drop a PDF onto the page or click to browse.',
              'Move through pages with the arrow buttons, the page number field or your keyboard.',
              'Press Gesture and allow camera access to turn pages by hand.',
              'Swipe right for the next page and left for the previous one.',
          ]}
          questions={[
              {
                  question: 'Do I need a camera to use this reader?',
                  answer: 'No. The camera is only used after you turn Gesture on. Without it you can use the on-screen arrows, type a page number, or press the left and right arrow keys or Page Up and Page Down. Zoom ranges from 50% to 300%.',
              },
              {
                  question: 'What do I need for gesture control to work?',
                  answer: 'You need a camera, WebGL support and a network connection to download the hand tracking model when gestures are switched on. The on-screen guide suggests good lighting, an open palm and a distance of 30 to 60 cm from the camera.',
              },
              {
                  question: 'Can it open password-protected PDFs?',
                  answer: 'No. A PDF that requires a password to open shows an error asking you to remove the password first. Damaged files and files that are not PDFs are also rejected with a message.',
              },
          ]}
      />
    </>
  );
}
