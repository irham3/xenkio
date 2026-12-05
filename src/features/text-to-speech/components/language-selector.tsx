'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SUPPORTED_LANGUAGES } from '../constants';

interface LanguageSelectorProps {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}

export function LanguageSelector({ value, onChange, disabled }: LanguageSelectorProps) {
    return (
        <div className="w-full">
            <label id="tts-language-label" className="mb-1.5 block text-sm font-medium text-ink">
                Language
            </label>
            <Select value={value} onValueChange={onChange} disabled={disabled}>
                <SelectTrigger
                    className="h-11 rounded-xl border-gray-300 bg-surface text-ink"
                    aria-labelledby="tts-language-label"
                >
                    <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent className="z-[100] min-w-[200px] border bg-surface text-ink shadow-medium">
                    {SUPPORTED_LANGUAGES.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
