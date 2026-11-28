

import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import PasswordGeneratorClient from './client';
import { notFound } from 'next/navigation';

const slug = 'password-generator';

export const metadata: Metadata = {
  title: 'Strong Password Generator',
  description: 'Generate customizable, cryptographically secure passwords instantly. Features include adjustable length, symbols, numbers, and ambiguous character exclusion.',
  keywords: ['password generator', 'random password generator', 'secure password', 'password strength checker', 'strong password', 'google password generator', 'password security'],
  openGraph: {
    title: 'Strong Password Generator | Xenkio',
    description: 'Create customizable, secure passwords instantly with our advanced generator tool.',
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

  }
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
      "Strong encryption",
      "One-click copy"
    ]
  };

  return (
    <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Feature UI (Client Component) */}
      <PasswordGeneratorClient />
    </div>
  );
}
