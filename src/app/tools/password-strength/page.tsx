
import { Metadata } from 'next';
import PasswordStrengthClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Password Strength Checker',
    description: 'Analyze your password security instantly. Check entropy, crack time estimation, and get actionable tips to improve your password strength.',
};

export default function PasswordStrengthPage() {
    return (
        <ToolPage
            slug="password-strength"
            name="Password Strength Checker"
            category="SecurityApplication"
            features={[
                "Entropy calculation",
                "Crack time estimation",
                "Security tips",
                "Instant analysis"
            ]}
            tool={<PasswordStrengthClient />}
        >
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
        </ToolPage>
    );
}
