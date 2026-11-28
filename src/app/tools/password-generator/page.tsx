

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
          summary={'Strong Password Generator creates random passwords of 6 to 128 characters, or passphrases of 3 to 10 English words, from the options you set. It draws randomness from the browser Web Crypto API on your device and shows the estimated entropy of those settings in bits.'}
          steps={[
              'Choose Random or Memorable.',
              'Set Length and character types, or Word Count and Separator for a passphrase.',
              'Press Regenerate until you have one you want.',
              'Press Copy and save it in a password manager.',
          ]}
          questions={[
              {
                  question: 'How is the password entropy calculated?',
                  answer: 'For random passwords it is length times log2 of the character pool; with all four sets that pool is 91, so 16 characters give about 104 bits. Passphrases use word count times log2 of the 1,577-word list, about 10.6 bits per word.',
              },
              {
                  question: 'Which characters count as ambiguous?',
                  answer: 'Turning on Exclude Ambiguous Characters removes capital I, lowercase l, the digit 1, capital O, lowercase o, zero and the vertical bar. Every character set you leave enabled still contributes at least one character to the finished password.',
              },
              {
                  question: 'Is my password history saved?',
                  answer: 'The Recent panel holds the last 10 passwords generated with the first load or the Regenerate button, only in the memory of the open page. Nothing is written to browser storage or sent to a server, so reloading or closing the tab clears the list.',
              },
          ]}
      />
    </>
  );
}
