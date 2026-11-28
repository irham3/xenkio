
import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import PasswordStrengthClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Password Strength Checker',
    description: 'Analyze your password security instantly. Check entropy, crack time estimation, and get actionable tips to improve your password strength.',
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
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <PasswordStrengthClient />
            </div>
            <ToolGuide
                title={'How does the Password Strength Checker work?'}
                summary={'Password Strength Checker rates a typed password from 0 to 4, scoring anything under 8 characters at most 1. It runs in your browser, so the password is not sent anywhere.'}
                questions={[
                    {
                        question: 'How is the time to crack estimated?',
                        answer: 'It assumes an offline attacker making one trillion guesses per second who succeeds halfway through the search space. Rate-limited online logins are far slower; a targeted attacker may be faster.',
                    },
                    {
                        question: 'Does it check for leaked passwords?',
                        answer: 'No. It uses only a short built-in common password list and an English word list, not breach databases. A high-scoring password can still be compromised.',
                    },
                ]}
            />
        </>
    );
}
