import { Metadata } from 'next';
import MorseCodeClient from './client';

export const metadata: Metadata = {
  title: 'Morse Code Encoder & Decoder | Free Online Tool',
  description: 'Convert text to Morse code or decode Morse code back to text instantly. Free online Morse code translator with real-time conversion.',
  keywords: ['morse code', 'morse code encoder', 'morse code decoder', 'morse code translator', 'morse code converter', 'text to morse', 'morse to text'],
  openGraph: {
    title: 'Morse Code Encoder & Decoder | Free Online Tool',
    description: 'Convert text to Morse code and decode Morse code back to text instantly. Free online tool with real-time conversion.',
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Xenkio | Free Browser-Based Tools',
        type: 'image/jpeg',
      },
    ],
  },
};

export default function MorseCodePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Morse Code Encoder & Decoder",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Convert text to Morse code or decode Morse code back to text instantly. Free online Morse code translator.",
    "featureList": [
      "Encode text to Morse code",
      "Decode Morse code to text",
      "Real-time conversion",
      "Support for letters, numbers, and punctuation",
      "Audio playback of Morse code"
    ]
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Tool Section */}
      <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <MorseCodeClient />
      </section>

      {/* SEO Content */}
      <section>
        <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">What is Morse Code?</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Morse code</strong> is a character encoding system that represents letters and numbers as sequences of dots (.) and dashes (-). It was developed in the 1830s by Samuel Morse for use with the telegraph.
                </p>
                <p>
                  Each letter is separated by a space, and words are separated by a slash (/). Morse code is still used today in amateur radio, aviation, and emergency signaling such as the famous SOS signal (... --- ...).
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">How to Use</h2>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  <strong className="font-semibold text-ink">Encode</strong> | Enter any text in the input field and get the Morse code representation instantly. Supports letters, numbers, and common punctuation; accents are dropped and unsupported characters are listed. Press Play to hear the code at 20 words per minute.
                </p>
                <p>
                  <strong className="font-semibold text-ink">Decode</strong> | Paste Morse code using dots (.) and dashes (-), spaces between letters, and slashes (/) between words to convert it back to text.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
