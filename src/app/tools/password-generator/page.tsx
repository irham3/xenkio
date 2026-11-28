

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import PasswordGeneratorClient from './client';
import { notFound } from 'next/navigation';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'password-generator';

export const metadata: Metadata = {
  title: 'Strong Password Generator',
  description: 'Generate customizable, cryptographically secure passwords instantly. Features include adjustable length, symbols, numbers, and ambiguous character exclusion.',
  keywords: ['password generator', 'random password generator', 'secure password', 'password strength checker', 'strong password', 'google password generator', 'password security'],
};

export default function PasswordGeneratorPage() {
  const tool = TOOLS.find(t => t.slug === slug);

  if (!tool) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Password Generator",
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": tool.description,
    "featureList": [
      "Adjustable length",
      "Include/exclude characters",
      "Cryptographically secure random generation",
      "Memorable word passphrases",
      "One-click copy"
    ]
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        {/* Feature UI (Client Component) */}
        <PasswordGeneratorClient />
      </div>
      <ToolGuide
          title={'What does the Strong Password Generator create?'}
          summary={'Strong Password Generator creates random passwords of 6 to 128 characters, or passphrases of 3 to 10 English words, using the browser Web Crypto API on your device.'}
          questions={[
              {
                  question: 'How is the password entropy calculated?',
                  answer: 'Random passwords use length times log2 of the character pool: all four sets give 91 characters, about 104 bits at length 16. Passphrases get about 10.6 bits per word from 1,577 words.',
              },
              {
                  question: 'Which characters count as ambiguous?',
                  answer: 'Exclude Ambiguous Characters removes I, l, 1, O, o, 0 and the vertical bar. Every enabled character set still contributes at least one character.',
              },
          ]}
      />
    </>
  );
}
