import { useState, useMemo } from 'react';
import { calculatePasswordStrength, PasswordStrength } from '../lib/password-utils';
import { generatePassword } from '../../password-generator/lib/password-utils';

export function usePasswordStrength() {
    const [password, setPassword] = useState('');
    const [isVisible, setIsVisible] = useState(false);

    const strength = useMemo<PasswordStrength>(() => {
        return calculatePasswordStrength(password);
    }, [password]);

    const toggleVisibility = () => setIsVisible(!isVisible);

    const generateStrongPassword = () => {
        setPassword(
            generatePassword({
                type: 'random',
                length: 20,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true,
                excludeAmbiguous: false,
                wordCount: 0,
                separator: '',
                capitalize: false,
            }),
        );
    };

    return {
        password,
        setPassword,
        isVisible,
        toggleVisibility,
        strength,
        generatePassword: generateStrongPassword,
    };
}
