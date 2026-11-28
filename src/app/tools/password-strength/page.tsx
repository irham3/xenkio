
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
                summary={'Password Strength Checker takes a password you type and estimates how guessable it is, showing a rating, a score from 0 to 4, entropy in bits, time to crack, length and suggestions. The analysis runs in your browser, so the password is not sent anywhere.'}
                steps={[
                    'Type a password into the Password to check field, or press Generate new strong password.',
                    'Read the Strength rating, Time to crack and Entropy figures.',
                    'Follow the warning and suggestions, then retype until the score improves.',
                ]}
                questions={[
                    {
                        question: 'How is the time to crack estimated?',
                        answer: 'The checker assumes an offline attacker making one trillion guesses per second who finds the password halfway through the search space. That matches a fast or weak hash. Online logins with rate limits are far slower, while a targeted attacker with personal details may be faster.',
                    },
                    {
                        question: 'Why does a long password with symbols score low?',
                        answer: 'Entropy is reduced for predictable parts: common passwords, dictionary words, repeated blocks, sequences such as abc or qwerty, and years. Disguising a common word with look-alikes, such as @ for a, adds very little. Anything under 8 characters cannot score above 1 of 4.',
                    },
                    {
                        question: 'Does it check whether my password has been leaked?',
                        answer: 'No. It compares against a short built-in list of very common passwords and an English word list, and does not query any breach database. A password can score well here and still be compromised if you have used it on a site that was breached.',
                    },
                ]}
            />
        </>
    );
}
