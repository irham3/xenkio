'use client';

import { toast } from 'sonner';
import { Worksheet } from '@/components/tools/worksheet';
import { usePasswordStrength } from '@/features/password-strength/hooks/use-password-strength';
import { Verdict } from '@/features/password-strength/components/verdict';

const GOOD = [
    'At least 12-16 characters long',
    'Mix of uppercase, lowercase, numbers, and symbols',
    'Unpredictable and random (high entropy)',
    'Not a common word or phrase',
];

const BAD = [
    'Personal info (birthdays, names)',
    'Sequential characters (12345, abcde)',
    'Common substitutions (@dmin, p@ssword)',
    'Short passwords (< 8 chars)',
];

export default function PasswordStrengthClient() {
    const { password, setPassword, isVisible, toggleVisibility, strength, generatePassword } = usePasswordStrength();

    const handleCopy = async () => {
        if (!password) return;
        try {
            await navigator.clipboard.writeText(password);
            toast.success('Password copied to clipboard');
        } catch {
            toast.error('Failed to copy');
        }
    };

    const requirements = [
        { label: '8 or more characters', met: strength.metrics.length >= 8 },
        { label: 'Lowercase', met: strength.metrics.hasLower },
        { label: 'Uppercase', met: strength.metrics.hasUpper },
        { label: 'Numbers', met: strength.metrics.hasNumber },
        { label: 'Symbols', met: strength.metrics.hasSymbol },
    ];

    return (
        <Worksheet aside={<Verdict strength={strength} />}>
            <div className="space-y-6">
                <div className="theme-fixed -rotate-[0.6deg] border-y-2 border-dashed border-[#8a8472] bg-[#fffdf6] px-4 py-6 shadow-[5px_6px_0_#0a1a2a22]">
                    <label htmlFor="strength-password" className="font-medium text-[#0a1a2a]">
                        Password to check
                    </label>
                    <input
                        id="strength-password"
                        type={isVisible ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Type a password"
                        autoComplete="off"
                        spellCheck={false}
                        className="mt-1 w-full border-b-2 border-[#0a1a2a] bg-transparent py-2 font-mono text-2xl text-[#0a1a2a] placeholder:text-[#5b6472]"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-x-5">
                    <button type="button" onClick={toggleVisibility} className="link-action">
                        {isVisible ? 'Hide password' : 'Show password'}
                    </button>
                    <button type="button" onClick={generatePassword} className="link-action">
                        Generate new strong password
                    </button>
                    <button type="button" onClick={handleCopy} disabled={!password} className="link-action">
                        Copy
                    </button>
                </div>

                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                    {requirements.map((requirement) => (
                        <li key={requirement.label} className="flex items-center gap-2 text-ink">
                            <span
                                aria-hidden="true"
                                className="flex size-6 items-center justify-center border-2 border-current font-semibold"
                            >
                                {requirement.met ? '✓' : ''}
                            </span>
                            <span className={requirement.met ? 'font-semibold' : 'text-gray-600'}>
                                {requirement.label}
                            </span>
                            <span className="sr-only">{requirement.met ? 'met' : 'not met'}</span>
                        </li>
                    ))}
                </ul>

                <div className="grid gap-6 sm:grid-cols-2">
                    {[
                        { title: 'What makes a strong password', items: GOOD },
                        { title: 'What to avoid', items: BAD },
                    ].map((list) => (
                        <section key={list.title}>
                            <h2 className="font-semibold text-ink">{list.title}</h2>
                            <ul className="list-disc space-y-1 pl-5 text-gray-600">
                                {list.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>
        </Worksheet>
    );
}
