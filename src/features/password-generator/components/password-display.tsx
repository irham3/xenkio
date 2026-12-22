'use client';

import { motion } from 'motion/react';
import { CopyButton } from '@/components/shared';
import type { PasswordStrength } from '../types';
import { StrengthStamps } from './strength-stamps';

interface PasswordDisplayProps {
    password: string;
    strength: PasswordStrength;
    onGenerate: () => void;
}

/** The new password on a slip of paper, ready to tear off. */
export function PasswordDisplay({ password, strength, onGenerate }: PasswordDisplayProps) {
    return (
        <div className="space-y-4">
            <div className="theme-fixed -rotate-[0.6deg] border-y-2 border-dashed border-[#8a8472] bg-[#fffdf6] px-5 py-8 text-center text-[#0a1a2a] shadow-[5px_6px_0_#0a1a2a22]">
                <motion.p
                    key={password}
                    initial={{ opacity: 0.4, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    title="Password"
                    className={`min-h-[1.25em] font-mono font-semibold break-all whitespace-pre-wrap ${
                        password.length > 32 ? 'text-xl md:text-2xl' : 'text-3xl md:text-5xl'
                    }`}
                >
                    {password}
                </motion.p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    <StrengthStamps strength={strength} />
                    <p className="font-semibold first-letter:uppercase" aria-live="polite">
                        {strength.level} password ({strength.bits} bits)
                    </p>
                </div>
                {strength.feedback.length > 0 && <p className="mt-1">{strength.feedback[0]}</p>}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
                <CopyButton value={password} label="Copy password" variant="default" className="btn-primary" />
                <button type="button" onClick={onGenerate} className="btn-secondary">
                    Regenerate
                </button>
            </div>
        </div>
    );
}
