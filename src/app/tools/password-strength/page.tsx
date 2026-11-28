
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import PasswordStrengthClient from './client';

export const metadata: Metadata = {
    title: 'Password Strength Checker',
    description: 'Analyze your password security instantly. Check entropy, crack time estimation, and get actionable tips to improve your password strength.',
    openGraph: {
        title: 'Password Strength Checker | Xenkio',
        description: 'Test your password security with our advanced strength analyzer.',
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

export default function PasswordStrengthPage() {
    const tool = TOOLS.find(t => t.slug === 'password-strength');

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Password Strength Checker",
        "applicationCategory": "SecurityApplication",
        "operatingSystem": "Any",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": tool.description,
        "featureList": [
            "Entropy calculation",
            "Crack time estimation",
            "Security tips",
            "Instant analysis"
        ]
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <PasswordStrengthClient />
        </div>
    );
}
