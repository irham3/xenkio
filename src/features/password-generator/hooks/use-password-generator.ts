import { useState, useCallback, useEffect } from 'react';
import { PasswordConfig, PasswordStrength, PasswordHistoryItem } from '../types';
import { generatePassword, calculateStrength } from '../lib/password-utils';

const DEFAULT_CONFIG: PasswordConfig = {
    type: 'random',
    length: 16,
    includeUppercase: true,
    includeLowercase: true,
    includeNumbers: true,
    includeSymbols: true,
    excludeAmbiguous: false,
    // Memorable defaults
    wordCount: 4,
    separator: '-',
    capitalize: true,
};

export function usePasswordGenerator() {
    const [config, setConfig] = useState<PasswordConfig>(DEFAULT_CONFIG);

    // Empty until mounted, to prevent a hydration mismatch
    const [password, setPassword] = useState('');
    const [strength, setStrength] = useState<PasswordStrength>({ score: 0, level: 'weak', bits: 0, feedback: [] });
    const [history, setHistory] = useState<PasswordHistoryItem[]>([]);

    const generateWithConfig = useCallback((targetConfig: PasswordConfig, remember: boolean) => {
        const newPassword = generatePassword(targetConfig);
        const newStrength = calculateStrength(targetConfig);
        setPassword(newPassword);
        setStrength(newStrength);
        if (!remember) return;

        const item: PasswordHistoryItem = {
            id: crypto.randomUUID(),
            password: newPassword,
            generatedAt: Date.now(),
            strength: newStrength,
        };
        // Keep last 10 passwords
        setHistory((prev) => [item, ...prev].slice(0, 10));
    }, []);

    // Generate the first password on the client only. The timeout avoids a synchronous
    // state update inside the effect.
    useEffect(() => {
        const timer = setTimeout(() => generateWithConfig(DEFAULT_CONFIG, true), 0);
        return () => clearTimeout(timer);
    }, [generateWithConfig]);

    const generate = useCallback(() => {
        generateWithConfig(config, true);
    }, [config, generateWithConfig]);

    // Settings changes (including slider drags) refresh the password without filling the history.
    const updateConfig = (updates: Partial<PasswordConfig>) => {
        const newConfig = { ...config, ...updates };
        setConfig(newConfig);
        generateWithConfig(newConfig, false);
    };

    return {
        config,
        updateConfig,
        password,
        strength,
        history,
        generate,
    };
}
